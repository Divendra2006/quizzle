"""
Integration tests for the Socket.IO realtime layer. There is no in-process
Socket.IO test client (engineio.AsyncClient hardcodes aiohttp as its
transport), so these run a real uvicorn server on a real port — see the
`realtime_server_url` fixture in conftest.py — and drive it with real
socketio.AsyncClient connections. Skipped automatically if DATABASE_URL or
VALKEY_URL isn't reachable.

async_handlers=True means events from one client are NOT processed in
order, so every write here uses `client.call(...)` (which waits for the ack)
rather than a bare `emit(...)`.
"""

import asyncio
from datetime import UTC, datetime, timedelta

import jwt
import pytest
import socketio

from app.quiz import service
from app.quiz.models import CreateMatchRequest

JWT_SECRET = "test-jwt-secret"


def _token(user_id: str) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": user_id,
        "email": f"{user_id}@example.com",
        "aud": "authenticated",
        "iat": now,
        "exp": now + timedelta(hours=1),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


class EventRecorder:
    """Collects every event a client receives, in arrival order, into a queue —
    events arrive asynchronously, so tests must wait on this rather than
    sleep-and-assert."""

    def __init__(self):
        self.queue: asyncio.Queue = asyncio.Queue()

    def attach(self, client: socketio.AsyncClient) -> None:
        for name in (
            "match_started",
            "progress",
            "match_completed",
            "opponent_disconnected",
            "opponent_reconnected",
        ):
            client.on(name, self._handler(name))

    def _handler(self, name: str):
        def _on(data=None):
            self.queue.put_nowait((name, data))

        return _on

    async def expect(self, name: str, timeout: float = 5.0):
        loop = asyncio.get_running_loop()
        deadline = loop.time() + timeout
        while True:
            remaining = max(0.01, deadline - loop.time())
            event, data = await asyncio.wait_for(self.queue.get(), timeout=remaining)
            if event == name:
                return data

    async def assert_no_more(self, timeout: float = 0.3) -> None:
        with pytest.raises(asyncio.TimeoutError):
            await asyncio.wait_for(self.queue.get(), timeout=timeout)


@pytest.fixture
async def connect_client(realtime_server_url):
    clients: list[socketio.AsyncClient] = []

    async def _connect(user_id: str) -> tuple[socketio.AsyncClient, EventRecorder]:
        client = socketio.AsyncClient(reconnection=False)
        recorder = EventRecorder()
        recorder.attach(client)
        await client.connect(
            realtime_server_url,
            auth={"token": _token(user_id)},
            transports=["websocket"],
            wait_timeout=5,
        )
        clients.append(client)
        return client, recorder

    yield _connect

    for client in clients:
        if client.connected:
            await client.disconnect()


async def test_connect_without_token_is_refused(realtime_server_url):
    client = socketio.AsyncClient(reconnection=False)
    with pytest.raises(socketio.exceptions.ConnectionError):
        await client.connect(realtime_server_url, transports=["websocket"], wait_timeout=5)


async def test_connect_with_bad_token_is_refused(realtime_server_url):
    client = socketio.AsyncClient(reconnection=False)
    with pytest.raises(socketio.exceptions.ConnectionError):
        await client.connect(
            realtime_server_url,
            auth={"token": "not-a-real-token"},
            transports=["websocket"],
            wait_timeout=5,
        )


async def test_subscribe_claims_player_b_and_starts_match(pool, two_users, connect_client):
    user_a, user_b = two_users

    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=2)
    )

    client_a, recorder_a = await connect_client(user_a)
    ack_a = await client_a.call("subscribe", {"match_id": str(match.id)}, timeout=5)
    assert ack_a["ok"] is True
    assert ack_a["data"]["match"]["status"] == "pending"

    client_b, _recorder_b = await connect_client(user_b)
    ack_b = await client_b.call("subscribe", {"match_id": str(match.id)}, timeout=5)
    assert ack_b["ok"] is True
    assert ack_b["data"]["match"]["status"] == "active"

    started = await recorder_a.expect("match_started")
    assert started["status"] == "active"
    assert started["player_b"] == user_b


async def test_progress_and_single_completion_broadcast(pool, two_users, connect_client):
    user_a, user_b = two_users

    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=1)
    )
    question = match.questions[0]

    client_a, recorder_a = await connect_client(user_a)
    await client_a.call("subscribe", {"match_id": str(match.id)}, timeout=5)
    client_b, recorder_b = await connect_client(user_b)
    await client_b.call("subscribe", {"match_id": str(match.id)}, timeout=5)
    await recorder_a.expect("match_started")

    ack = await client_a.call(
        "submit_answer",
        {"match_id": str(match.id), "question_id": str(question.id), "selected_index": 0},
        timeout=5,
    )
    assert ack["ok"] is True
    assert ack["data"]["match_complete"] is False

    progress = await recorder_b.expect("progress")
    assert {p["user_id"] for p in progress} == {user_a, user_b}

    ack2 = await client_b.call(
        "submit_answer",
        {"match_id": str(match.id), "question_id": str(question.id), "selected_index": 1},
        timeout=5,
    )
    assert ack2["ok"] is True
    assert ack2["data"]["match_complete"] is True

    completed_a = await recorder_a.expect("match_completed")
    completed_b = await recorder_b.expect("match_completed")
    assert completed_a["match_id"] == completed_b["match_id"] == str(match.id)

    # Exactly one match_completed each — submit_answer's row lock means only
    # the transaction that observes the final answer triggers completion.
    await recorder_a.assert_no_more()
    await recorder_b.assert_no_more()


async def test_duplicate_answer_acks_with_error_not_hang(pool, two_users, connect_client):
    user_a, user_b = two_users

    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=1)
    )
    question = match.questions[0]

    client_a, _ = await connect_client(user_a)
    await client_a.call("subscribe", {"match_id": str(match.id)}, timeout=5)
    client_b, _ = await connect_client(user_b)
    await client_b.call("subscribe", {"match_id": str(match.id)}, timeout=5)

    payload = {"match_id": str(match.id), "question_id": str(question.id), "selected_index": 0}
    first = await client_a.call("submit_answer", payload, timeout=5)
    assert first["ok"] is True

    second = await client_a.call("submit_answer", payload, timeout=5)
    assert second["ok"] is False
    assert second["error"]["status"] == 409


async def test_disconnect_then_reconnect_notifies_opponent(pool, two_users, connect_client):
    user_a, user_b = two_users

    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=1)
    )

    client_a, recorder_a = await connect_client(user_a)
    await client_a.call("subscribe", {"match_id": str(match.id)}, timeout=5)
    client_b, recorder_b = await connect_client(user_b)
    await client_b.call("subscribe", {"match_id": str(match.id)}, timeout=5)
    await recorder_a.expect("match_started")

    await client_b.disconnect()
    disconnected = await recorder_a.expect("opponent_disconnected")
    assert disconnected["user_id"] == user_b

    client_b2, _ = await connect_client(user_b)
    ack = await client_b2.call("subscribe", {"match_id": str(match.id)}, timeout=5)
    assert ack["ok"] is True
    reconnected = await recorder_a.expect("opponent_reconnected")
    assert reconnected["user_id"] == user_b


async def test_match_state_recovery_reports_answered_questions(pool, two_users, connect_client):
    user_a, user_b = two_users

    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=2)
    )
    await service.join_match(pool, match.id, user_b)
    await service.submit_answer(pool, match.id, user_a, match.questions[0].id, 0)

    client_a, _ = await connect_client(user_a)
    ack = await client_a.call("subscribe", {"match_id": str(match.id)}, timeout=5)

    assert ack["data"]["answered_question_ids"] == [str(match.questions[0].id)]
    progress_by_user = {p["user_id"]: p for p in ack["data"]["progress"]}
    assert progress_by_user[user_a]["answered"] == 1
    assert progress_by_user[user_b]["answered"] == 0

    # correct_index must never leak to the client, live or on recovery.
    assert all("correct_index" not in q for q in ack["data"]["match"]["questions"])
