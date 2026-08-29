"""Socket.IO event handlers. Thin wrappers over app/quiz/service.py — all
persistence and business rules live there; this module is auth/room/broadcast
plumbing only.
"""

import functools
import logging
from uuid import UUID

from fastapi import HTTPException, status
from pydantic import BaseModel, ValidationError

from app.quiz import service
from app.quiz.models import SocketSubmitAnswerRequest
from app.realtime import runtime
from app.realtime.server import presence_key, room_name, sio

logger = logging.getLogger(__name__)

# TTL on the presence hash so a crashed process doesn't leave a match
# permanently marked "online" — refreshed on every subscribe/disconnect.
PRESENCE_TTL_SECONDS = 3600


def _dump(model: BaseModel) -> dict:
    # Packet encoding uses stdlib json, which chokes on UUID/datetime fields
    # (MatchOut, AnswerResult, CompleteMatchResult all have them) — standardize
    # on mode="json" everywhere a model crosses the wire.
    return model.model_dump(mode="json")


def acked(fn):
    """Wraps a handler so exceptions become an ack payload instead of vanishing.

    async_handlers=True (the default) runs handlers as detached tasks: an
    escaping exception is swallowed by asyncio, no ack is ever sent, and the
    client's call() hangs to its timeout. This happens on every ordinary 409
    (duplicate answer) unless we catch it here.
    """

    @functools.wraps(fn)
    async def wrapper(sid: str, data: dict | None = None):
        try:
            result = await fn(sid, data or {})
            return {"ok": True, "data": result}
        except HTTPException as exc:
            return {"ok": False, "error": {"status": exc.status_code, "detail": exc.detail}}
        except (ValidationError, ValueError) as exc:
            return {"ok": False, "error": {"status": 400, "detail": str(exc)}}
        except Exception:
            logger.exception("socket handler %s failed", fn.__name__)
            return {"ok": False, "error": {"status": 500, "detail": "internal error"}}

    return wrapper


async def _session(sid: str) -> dict:
    session = await sio.get_session(sid)
    if not session or "user_id" not in session:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "not authenticated")
    return session


async def _mark_present(match_id: UUID, sid: str, user_id: str) -> None:
    valkey = runtime.valkey()
    key = presence_key(str(match_id))
    await valkey.hset(key, sid, user_id)
    await valkey.expire(key, PRESENCE_TTL_SECONDS)


async def _is_user_online(match_id: UUID, user_id: str) -> bool:
    valkey = runtime.valkey()
    online = await valkey.hgetall(presence_key(str(match_id)))
    return user_id in online.values()


async def _broadcast_progress(match_id: UUID, player_a: str) -> None:
    state = await service.get_match_state(runtime.pool(), match_id, player_a)
    await sio.emit(
        "progress",
        [_dump(p) for p in state.progress],
        room=room_name(str(match_id)),
    )


@sio.event
@acked
async def subscribe(sid: str, data: dict) -> dict:
    """Join the Socket.IO room for a match. If the caller isn't yet a
    participant and the match is still open, this also claims the player_b
    slot — a single event covers both "watch this match" and "join it"."""
    try:
        match_id = UUID(data["match_id"])
    except (KeyError, ValueError, TypeError) as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "match_id is required") from exc

    user_id = (await _session(sid))["user_id"]
    pool = runtime.pool()

    match_row = await pool.fetchrow(
        "select player_a, player_b, status from matches where id = $1", match_id
    )
    if match_row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "match not found")

    is_participant = user_id in (match_row["player_a"], match_row["player_b"])
    became_active = False

    if not is_participant:
        if match_row["status"] != "pending" or match_row["player_b"] is not None:
            raise HTTPException(status.HTTP_409_CONFLICT, "match is not joinable")
        await service.join_match(pool, match_id, user_id)
        became_active = True

    room = room_name(str(match_id))
    await sio.enter_room(sid, room)

    session = await sio.get_session(sid)
    session["match_id"] = str(match_id)
    await sio.save_session(sid, session)

    await _mark_present(match_id, sid, user_id)

    state = await service.get_match_state(pool, match_id, user_id)

    if became_active:
        await sio.emit("match_started", _dump(state.match), room=room, skip_sid=sid)
    elif state.match.status == "active":
        # Any subscribe on an already-active match, other than the join that
        # activated it, is a reconnect (a client only calls subscribe once
        # per mount) — tell the opponent this player is back.
        await sio.emit("opponent_reconnected", {"user_id": user_id}, room=room, skip_sid=sid)

    return _dump(state)


@sio.event
@acked
async def submit_answer(sid: str, data: dict) -> dict:
    payload = SocketSubmitAnswerRequest(**data)

    user_id = (await _session(sid))["user_id"]
    room = room_name(str(payload.match_id))
    if room not in sio.rooms(sid):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "not subscribed to this match")

    pool = runtime.pool()
    result = await service.submit_answer(
        pool, payload.match_id, user_id, payload.question_id, payload.selected_index
    )

    match_row = await pool.fetchrow("select player_a from matches where id = $1", payload.match_id)
    await _broadcast_progress(payload.match_id, match_row["player_a"])

    if result.match_complete:
        complete_result = await service.complete_match(pool, payload.match_id, user_id)
        await sio.emit("match_completed", _dump(complete_result), room=room)

    return _dump(result)


@sio.event
async def disconnect(sid: str) -> None:
    session = await sio.get_session(sid) or {}
    user_id = session.get("user_id")
    match_id_str = session.get("match_id")
    if not user_id or not match_id_str:
        return

    match_id = UUID(match_id_str)
    valkey = runtime.valkey()
    key = presence_key(match_id_str)
    await valkey.hdel(key, sid)

    if not await _is_user_online(match_id, user_id):
        await sio.emit(
            "opponent_disconnected",
            {"user_id": user_id},
            room=room_name(match_id_str),
        )
