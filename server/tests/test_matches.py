"""
Integration tests for the match lifecycle. These hit a real Postgres database
(a Supabase test project/branch) via DATABASE_URL, since match creation, answer
submission, and ELO completion all rely on real transactions and constraints
(unique answers, row locking) that don't make sense to mock. Skipped automatically
if no reachable database is configured.
"""

import uuid

import asyncpg
import pytest

from app.config import get_settings
from app.quiz import service
from app.quiz.models import CreateMatchRequest


async def _db_available() -> bool:
    try:
        conn = await asyncpg.connect(get_settings().database_url, timeout=2)
    except Exception:
        return False
    await conn.close()
    return True


@pytest.fixture
async def pool():
    if not await _db_available():
        pytest.skip("no reachable DATABASE_URL configured for integration tests")

    pool = await asyncpg.create_pool(get_settings().database_url, min_size=1, max_size=2)
    yield pool
    await pool.close()


@pytest.fixture
async def two_users(pool: asyncpg.Pool):
    ids = [str(uuid.uuid4()), str(uuid.uuid4())]
    for uid in ids:
        await pool.execute(
            "insert into profiles (id, username, rating, matches_played) values ($1, $2, 1200, 0)",
            uid,
            f"user_{uid[:8]}",
        )
    yield ids
    await pool.execute("delete from matches where player_a = any($1) or player_b = any($1)", ids)
    await pool.execute("delete from profiles where id = any($1)", ids)


async def test_full_match_flow_updates_ratings_oppositely(pool, two_users):
    user_a, user_b = two_users

    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=2)
    )
    await service.join_match(pool, match.id, user_b)

    for q in match.questions:
        await service.submit_answer(pool, match.id, user_a, q.id, 0)
        await service.submit_answer(pool, match.id, user_b, q.id, 1)

    result = await service.complete_match(pool, match.id, user_a)
    assert result.status == "completed"
    delta_a = result.rating_a_after - result.rating_a_before
    delta_b = result.rating_b_after - result.rating_b_before
    assert delta_a == -delta_b


async def test_non_participant_gets_404(pool, two_users):
    user_a, _ = two_users
    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=1)
    )
    stranger = str(uuid.uuid4())
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc_info:
        await service.get_match(pool, match.id, stranger)
    assert exc_info.value.status_code == 404


async def test_duplicate_answer_gets_409(pool, two_users):
    user_a, user_b = two_users
    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=1)
    )
    await service.join_match(pool, match.id, user_b)
    q = match.questions[0]

    await service.submit_answer(pool, match.id, user_a, q.id, 0)

    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc_info:
        await service.submit_answer(pool, match.id, user_a, q.id, 1)
    assert exc_info.value.status_code == 409


async def test_double_complete_does_not_double_apply_elo(pool, two_users):
    user_a, user_b = two_users
    match = await service.create_match(
        pool, user_a, CreateMatchRequest(topic="python", difficulty="easy", question_count=1)
    )
    await service.join_match(pool, match.id, user_b)
    q = match.questions[0]
    await service.submit_answer(pool, match.id, user_a, q.id, 0)
    await service.submit_answer(pool, match.id, user_b, q.id, 1)

    first = await service.complete_match(pool, match.id, user_a)
    second = await service.complete_match(pool, match.id, user_a)

    assert first.rating_a_after == second.rating_a_after
    assert first.rating_b_after == second.rating_b_after

    profile_a = await pool.fetchrow("select rating from profiles where id = $1", user_a)
    assert profile_a["rating"] == first.rating_a_after
