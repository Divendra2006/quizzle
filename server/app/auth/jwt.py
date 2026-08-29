from functools import lru_cache

import jwt
from fastapi import HTTPException, Request, status
from jwt import PyJWKClient
from pydantic import BaseModel

from app.config import get_settings


class AuthUser(BaseModel):
    id: str
    email: str | None = None


def _unauthorized(detail: str = "Not authenticated") -> HTTPException:
    return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)


@lru_cache(maxsize=1)
def _jwks_client(supabase_url: str) -> PyJWKClient:
    # Supabase projects created with the newer "JWT Signing Keys" feature sign
    # tokens with an asymmetric key (ES256) rather than the legacy shared HS256
    # secret, and rotate keys by `kid` — verifying those requires fetching the
    # project's public keys instead of a static secret.
    return PyJWKClient(f"{supabase_url}/auth/v1/.well-known/jwks.json", cache_keys=True)


def decode_access_token(token: str) -> AuthUser:
    try:
        alg = jwt.get_unverified_header(token).get("alg", "HS256")
        if alg == "HS256":
            key = get_settings().supabase_jwt_secret
        else:
            key = _jwks_client(get_settings().supabase_url).get_signing_key_from_jwt(token).key
        payload = jwt.decode(token, key, algorithms=[alg], audience="authenticated")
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
