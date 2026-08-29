import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.auth.routes import router as auth_router
from app.config import get_settings
from app.db import close_pool, init_pool
from app.health.routes import router as health_router
from app.quiz.routes import router as quiz_router
from app.realtime import (
    handlers,  # noqa: F401 — registers connect/subscribe/... on sio
    runtime,
)
from app.realtime.server import sio
from app.valkey import close_valkey, init_valkey

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    await init_pool(app)
    await init_valkey(app)

    # Fail fast rather than silently: AsyncRedisManager still delivers events to
    # locally-connected clients even when Valkey is unreachable, it just gives up
    # on cross-instance fanout after a couple of retries and logs. That would make
    # realtime look like it works in a single-instance dev/test run while actually
    # being broken the moment there's more than one API instance behind a
    # load balancer.
    try:
        await app.state.valkey.ping()
    except Exception as exc:
        raise RuntimeError(
            "cannot reach Valkey — required for realtime fanout, not just caching"
        ) from exc

    runtime.bind(app)
    try:
        yield
    finally:
        runtime.unbind()
        await close_valkey(app)
        await close_pool(app)


def create_app() -> FastAPI:
    app = FastAPI(title="KuizoSphere API", lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[get_settings().client_origin],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(quiz_router)

    return app


# socketio.ASGIApp forwards ASGI 'lifespan' scope events straight to
# other_asgi_app as long as on_startup/on_shutdown are left unset — set either
# and it silently swallows the lifespan instead, and app.state.db_pool never
# gets created. Everything else (non-/socket.io/ paths) also falls through to
# the wrapped FastAPI app unchanged.
app = socketio.ASGIApp(sio, other_asgi_app=create_app())
