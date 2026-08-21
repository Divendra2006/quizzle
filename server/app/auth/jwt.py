import jwt
from fastapi import HTTPException, Request, status
from pydantic import BaseModel

from app.config import get_settings


class AuthUser(BaseModel):
    id: str
    email: str | None = None


def _unauthorized(detail: str = "Not authenticated") -> HTTPException:
    return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)


def decode_access_token(token: str) -> AuthUser:
    try:
        payload = jwt.decode(
            token,
            get_settings().supabase_jwt_secret,
            algorithms=["HS256"],
            audience="authenticated",
        )
    except jwt.PyJWTError as exc:
        raise _unauthorized() from exc

    sub = payload.get("sub")
    if not sub:
        raise _unauthorized()

    return AuthUser(id=sub, email=payload.get("email"))


async def get_current_user(request: Request) -> AuthUser:
    auth_header = request.headers.get("authorization")
    if not auth_header or not auth_header.lower().startswith("bearer "):
        raise _unauthorized()

    token = auth_header.split(" ", 1)[1].strip()
    if not token:
        raise _unauthorized()

    return decode_access_token(token)
