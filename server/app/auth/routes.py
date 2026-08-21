import asyncpg
from fastapi import APIRouter, HTTPException, status

from app.auth.models import Profile, UpdateProfileRequest
from app.deps import CurrentUser, DbPool

router = APIRouter(prefix="/api", tags=["auth"])


@router.get("/me", response_model=Profile)
async def get_me(user: CurrentUser, pool: DbPool) -> Profile:
    row = await pool.fetchrow(
        "select id, username, rating, matches_played from profiles where id = $1",
        user.id,
    )
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "profile not found")
    return Profile(**dict(row))


@router.patch("/me", response_model=Profile)
async def update_me(user: CurrentUser, pool: DbPool, body: UpdateProfileRequest) -> Profile:
    try:
        row = await pool.fetchrow(
            """
            update profiles set username = $2
            where id = $1
            returning id, username, rating, matches_played
            """,
            user.id,
            body.username,
        )
    except asyncpg.UniqueViolationError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, "username already taken") from exc

    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "profile not found")
    return Profile(**dict(row))
