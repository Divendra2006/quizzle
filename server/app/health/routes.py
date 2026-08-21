from fastapi import APIRouter, HTTPException, status

from app.deps import DbPool, ValkeyClient

router = APIRouter(tags=["health"])


@router.get("/healthz")
async def healthz() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/readyz")
async def readyz(pool: DbPool, valkey: ValkeyClient) -> dict[str, str]:
    try:
        async with pool.acquire() as conn:
            await conn.execute("select 1")
    except Exception as exc:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "database unavailable") from exc

    try:
        await valkey.ping()
    except Exception as exc:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "valkey unavailable") from exc

    return {"status": "ready"}
