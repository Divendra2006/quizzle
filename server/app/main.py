from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.auth.routes import router as auth_router
from app.db import close_pool, init_pool
from app.health.routes import router as health_router
from app.quiz.routes import router as quiz_router
from app.valkey import close_valkey, init_valkey


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    await init_pool(app)
    await init_valkey(app)
    try:
        yield
    finally:
        await close_valkey(app)
        await close_pool(app)


def create_app() -> FastAPI:
    app = FastAPI(title="KuizoSphere API", lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(quiz_router)

    return app


app = create_app()
