from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

import asyncpg
from fastapi import FastAPI

from app.config import get_settings


async def _init_connection(conn: asyncpg.Connection) -> None:
    # asyncpg decodes postgres `uuid` columns (scalar and array) to
    # uuid.UUID by default. Every id in this codebase — profile/user ids from
    # JWT `sub` claims, Pydantic `str` fields, dict/set membership checks — is
    # a plain str, so leaving the default codec in place makes UUID and str
    # values compare unequal despite representing the same id. Decode as text
    # instead; Pydantic's UUID fields still parse a str input just fine.
    await conn.set_type_codec(
        "uuid",
        schema="pg_catalog",
        encoder=str,
        decoder=str,
        format="text",
    )


async def init_pool(app: FastAPI) -> None:
    app.state.db_pool = await asyncpg.create_pool(
        get_settings().database_url,
        min_size=1,
        max_size=10,
        init=_init_connection,
    )


async def close_pool(app: FastAPI) -> None:
    await app.state.db_pool.close()


def get_pool(app: FastAPI) -> asyncpg.Pool:
    return app.state.db_pool


async def fetch(pool: asyncpg.Pool, query: str, *args: Any) -> list[asyncpg.Record]:
    return await pool.fetch(query, *args)


async def fetchrow(pool: asyncpg.Pool, query: str, *args: Any) -> asyncpg.Record | None:
    return await pool.fetchrow(query, *args)


async def execute(pool: asyncpg.Pool, query: str, *args: Any) -> str:
    return await pool.execute(query, *args)


@asynccontextmanager
async def transaction(pool: asyncpg.Pool) -> AsyncIterator[asyncpg.Connection]:
    async with pool.acquire() as conn, conn.transaction():
        yield conn
