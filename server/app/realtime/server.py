import logging

import socketio

from app.auth.jwt import decode_access_token
from app.config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()

# NOTE: Socket.IO's own routing (engineio) intercepts /socket.io/* before the
# request ever reaches FastAPI's CORSMiddleware, so that middleware's origin
# list has no effect here — cors_allowed_origins must be set explicitly.
sio = socketio.AsyncServer(
    async_mode="asgi",
    client_manager=socketio.AsyncRedisManager(settings.valkey_url),
    cors_allowed_origins=[settings.client_origin],
)


def room_name(match_id: str) -> str:
    return f"match:{match_id}"


def presence_key(match_id: str) -> str:
    return f"match:{match_id}:online"


@sio.event
async def connect(sid: str, environ: dict, auth: dict | None) -> None:
    token = (auth or {}).get("token")
    if not token:
        raise socketio.exceptions.ConnectionRefusedError("missing auth token")

    try:
        user = decode_access_token(token)
    except Exception as exc:
        # decode_access_token raises HTTPException; only ConnectionRefusedError
        # is honored by socketio's connect handling, so re-raise as that.
        raise socketio.exceptions.ConnectionRefusedError("invalid or expired token") from exc

    await sio.save_session(sid, {"user_id": user.id})
