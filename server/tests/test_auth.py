from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi import Depends, FastAPI
from httpx import ASGITransport, AsyncClient

from app.auth.jwt import get_current_user
from app.config import get_settings

SECRET = "test-jwt-secret"


def _make_token(*, expired: bool = False, secret: str = SECRET) -> str:
    now = datetime.now(UTC)
    exp = now - timedelta(minutes=5) if expired else now + timedelta(hours=1)
    payload = {
        "sub": "11111111-1111-1111-1111-111111111111",
        "email": "test@example.com",
        "aud": "authenticated",
        "iat": now,
        "exp": exp,
    }
    return jwt.encode(payload, secret, algorithm="HS256")


@pytest.fixture
def app() -> FastAPI:
    app = FastAPI()

    @app.get("/protected")
    async def protected_route(user=Depends(get_current_user)):
        return {"id": user.id}

    return app


@pytest.fixture
async def client(app: FastAPI):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


async def test_valid_token_returns_200(client: AsyncClient):
    assert get_settings().supabase_jwt_secret == SECRET
    token = _make_token()
    resp = await client.get("/protected", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["id"] == "11111111-1111-1111-1111-111111111111"


async def test_expired_token_returns_401(client: AsyncClient):
    token = _make_token(expired=True)
    resp = await client.get("/protected", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 401


async def test_wrong_signature_returns_401(client: AsyncClient):
    token = _make_token(secret="wrong-secret")
    resp = await client.get("/protected", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 401


async def test_missing_header_returns_401(client: AsyncClient):
    resp = await client.get("/protected")
    assert resp.status_code == 401
