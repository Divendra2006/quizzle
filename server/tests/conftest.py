import asyncio
import os
import socket
import uuid

import asyncpg
import pytest

os.environ.setdefault("SUPABASE_URL", "https://test.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "test-anon-key")
os.environ.setdefault("SUPABASE_JWT_SECRET", "test-jwt-secret")
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test")
os.environ.setdefault("VALKEY_URL", "redis://localhost:6379/0")

from app.config import get_settings  # noqa: E402


@pytest.fixture(autouse=True)
def _clear_settings_cache():
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


async def _db_available() -> bool:
    try:
        conn = await asyncpg.connect(get_settings().database_url, timeout=2)
    except Exception:
        return False
    await conn.close()
    return True


async def _valkey_available() -> bool:
    from redis.asyncio import Redis

    client = Redis.from_url(get_settings().valkey_url)
    try:
        await client.ping()
    except Exception:
        return False
    finally:
        await client.aclose()
    return True


@pytest.fixture
async def pool():
    """A real asyncpg pool against DATABASE_URL. Skips the test if unreachable —
    match/realtime lifecycle tests rely on real transactions, locking, and
    constraints (unique answers, row-level locks) that don't make sense to mock.
    """
    if not await _db_available():
        pytest.skip("no reachable DATABASE_URL configured for integration tests")

    from app.db import _init_connection

    pool = await asyncpg.create_pool(
        get_settings().database_url, min_size=1, max_size=4, init=_init_connection
    )
    yield pool
    await pool.close()


@pytest.fixture
async def two_users(pool: asyncpg.Pool):
    ids = [str(uuid.uuid4()), str(uuid.uuid4())]
    for uid in ids:
        await pool.execute(
            "insert into profiles (id, username, rating, matches_played) values ($1, $2, 1200, 0)",
            uid,
            f"user_{uid[:8]}",
        )
    yield ids
    await pool.execute("delete from matches where player_a = any($1) or player_b = any($1)", ids)
    await pool.execute("delete from profiles where id = any($1)", ids)


@pytest.fixture(scope="session")
def bound_socket():
    """Pre-bind a port so it's known before uvicorn starts — avoids both a
    flaky fixed port and the chicken-and-egg of discovering a kernel-assigned
    one after the fact."""
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind(("127.0.0.1", 0))
    s.listen(128)
    yield s
    s.close()


@pytest.fixture(scope="session")
async def realtime_server_url(bound_socket):
    """Runs the real app (Socket.IO + FastAPI) under uvicorn, in-process, on the
    session's own event loop. There is no in-process Socket.IO test client —
    engineio.AsyncClient hardcodes aiohttp as its transport — so this is the
    only way to integration-test the realtime layer.

    Skips (rather than erroring) when DB/Valkey aren't reachable, same as the
    `pool` fixture — but the check has to happen here, before uvicorn starts,
    since lifespan startup hard-fails on asyncpg.create_pool / the Valkey ping.
    """
    if not await _db_available() or not await _valkey_available():
        pytest.skip("no reachable DATABASE_URL/VALKEY_URL configured for realtime tests")

    import uvicorn

    from app.main import app as asgi_app

    config = uvicorn.Config(asgi_app, log_level="warning", lifespan="on")
    server = uvicorn.Server(config)
    # server.serve() wraps _serve() in capture_signals(), which installs
    # SIGINT/SIGTERM handlers — hostile to running inside pytest. Call the
    # unwrapped method directly.
    task = asyncio.create_task(server._serve(sockets=[bound_socket]))

    while not server.started:
        if task.done():
            task.result()  # surfaces lifespan/startup failures instead of hanging
        await asyncio.sleep(0.01)

    host, port = bound_socket.getsockname()
    yield f"http://{host}:{port}"

    server.should_exit = True
    await asyncio.wait_for(task, timeout=10)
