from fastapi import FastAPI
from redis.asyncio import Redis

from app.config import get_settings


async def init_valkey(app: FastAPI) -> None:
    app.state.valkey = Redis.from_url(get_settings().valkey_url, decode_responses=True)


async def close_valkey(app: FastAPI) -> None:
    await app.state.valkey.aclose()


def get_valkey(app: FastAPI) -> Redis:
    return app.state.valkey
