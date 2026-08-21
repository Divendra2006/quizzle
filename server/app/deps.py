from typing import Annotated

import asyncpg
from fastapi import Depends, Request
from redis.asyncio import Redis

from app.auth.jwt import AuthUser, get_current_user


def get_db_pool(request: Request) -> asyncpg.Pool:
    return request.app.state.db_pool


def get_valkey_client(request: Request) -> Redis:
    return request.app.state.valkey


CurrentUser = Annotated[AuthUser, Depends(get_current_user)]
DbPool = Annotated[asyncpg.Pool, Depends(get_db_pool)]
ValkeyClient = Annotated[Redis, Depends(get_valkey_client)]
