"""Typed access to app.state for Socket.IO handlers.

Socket.IO handlers aren't FastAPI routes, so there's no Depends/Request to reach
app.state.db_pool / app.state.valkey. This module is a small, explicit holder
populated once from the FastAPI lifespan (see app/main.py), instead of stuffing
attributes onto the third-party `sio` object.
"""

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    import asyncpg
    from fastapi import FastAPI
    from redis.asyncio import Redis

_pool: "asyncpg.Pool | None" = None
_valkey: "Redis | None" = None


def bind(app: "FastAPI") -> None:
    global _pool, _valkey
    _pool = app.state.db_pool
    _valkey = app.state.valkey


def unbind() -> None:
    global _pool, _valkey
    _pool = None
    _valkey = None


def pool() -> "asyncpg.Pool":
    if _pool is None:
        raise RuntimeError("realtime runtime not bound; lifespan did not run")
    return _pool


def valkey() -> "Redis":
    if _valkey is None:
        raise RuntimeError("realtime runtime not bound; lifespan did not run")
    return _valkey
