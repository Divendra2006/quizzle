import json
from uuid import UUID

import asyncpg
from fastapi import HTTPException, status

from app.quiz.elo import apply_elo, k_factor
from app.quiz.models import (
    AnswerResult,
    CompleteMatchResult,
    CreateMatchRequest,
    MatchOut,
    MatchState,
    MatchSummary,
    PlayerProgress,
    QuestionOut,
)


async def _load_questions(
    pool: asyncpg.Pool, question_ids: list[UUID] | list[str]
) -> list[QuestionOut]:
    rows = await pool.fetch(
        "select id, prompt, choices from questions where id = any($1::uuid[])",
        question_ids,
    )
    by_id = {row["id"]: row for row in rows}
    return [
        QuestionOut(
            id=qid,
            prompt=by_id[qid]["prompt"],
            choices=json.loads(by_id[qid]["choices"]),
        )
        for qid in question_ids
        if qid in by_id
    ]


async def create_match(pool: asyncpg.Pool, user_id: str, body: CreateMatchRequest) -> MatchOut:
    question_rows = await pool.fetch(
        """
        select id from questions
        where topic = $1 and difficulty = $2
        order by random()
        limit $3
        """,
        body.topic,
        body.difficulty,
        body.question_count,
    )
    if len(question_rows) < body.question_count:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"not enough questions for topic={body.topic!r} difficulty={body.difficulty!r}",
        )
    question_ids = [row["id"] for row in question_rows]

    row = await pool.fetchrow(
        """
        insert into matches (player_a, topic, difficulty, question_ids, status)
        values ($1, $2, $3, $4::uuid[], 'pending')
        returning id, player_a, player_b, topic, difficulty, status, created_at, completed_at
        """,
        user_id,
        body.topic,
        body.difficulty,
        question_ids,
    )
    questions = await _load_questions(pool, question_ids)
    return MatchOut(**dict(row), questions=questions)


async def join_match(pool: asyncpg.Pool, match_id: UUID, user_id: str) -> MatchOut:
    match = await pool.fetchrow("select * from matches where id = $1", match_id)
    if match is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "match not found")
    if match["player_a"] == user_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "cannot join your own match")
    if match["status"] != "pending" or match["player_b"] is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "match is not joinable")

    row = await pool.fetchrow(
        """
        update matches set player_b = $2, status = 'active'
        where id = $1
        returning id, player_a, player_b, topic, difficulty, status, created_at, completed_at
        """,
        match_id,
        user_id,
    )
    questions = await _load_questions(pool, match["question_ids"])
    return MatchOut(**dict(row), questions=questions)


async def get_match(pool: asyncpg.Pool, match_id: UUID, user_id: str) -> MatchOut:
    row = await pool.fetchrow(
        """
        select id, player_a, player_b, topic, difficulty, status,
               question_ids, created_at, completed_at
        from matches
        where id = $1 and (player_a = $2 or player_b = $2)
        """,
        match_id,
        user_id,
    )
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "match not found")

    questions = await _load_questions(pool, row["question_ids"])
    data = dict(row)
    data.pop("question_ids")
    return MatchOut(**data, questions=questions)


async def submit_answer(
    pool: asyncpg.Pool,
    match_id: UUID,
    user_id: str,
    question_id: UUID,
    selected_index: int,
) -> AnswerResult:
    # The whole thing runs under the match row's lock so that, when both players
    # submit their final answer at nearly the same instant, only ONE of the two
    # transactions observes the total-answers count hit 2*N — that's the caller's
    # signal to run completion exactly once. See app/realtime/handlers.py.
    async with pool.acquire() as conn, conn.transaction():
        match = await conn.fetchrow(
            "select player_a, player_b, status, question_ids from matches where id = $1 for update",
            match_id,
        )
        if match is None or user_id not in (match["player_a"], match["player_b"]):
            raise HTTPException(status.HTTP_404_NOT_FOUND, "match not found")
        if match["status"] != "active":
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "match is not active")
        if str(question_id) not in match["question_ids"]:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "question is not part of this match")

        question = await conn.fetchrow(
            "select correct_index from questions where id = $1", question_id
        )
        if question is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "question not found")

        is_correct = selected_index == question["correct_index"]

        try:
            await conn.execute(
                """
                insert into match_answers
                    (match_id, user_id, question_id, selected_index, is_correct)
                values ($1, $2, $3, $4, $5)
                """,
                match_id,
                user_id,
                question_id,
                selected_index,
                is_correct,
            )
        except asyncpg.UniqueViolationError as exc:
            raise HTTPException(status.HTTP_409_CONFLICT, "question already answered") from exc

        total_answers = await conn.fetchval(
            "select count(*) from match_answers where match_id = $1", match_id
        )
        match_complete = total_answers == 2 * len(match["question_ids"])

    return AnswerResult(
        question_id=question_id, is_correct=is_correct, match_complete=match_complete
    )


async def complete_match(pool: asyncpg.Pool, match_id: UUID, user_id: str) -> CompleteMatchResult:
    async with pool.acquire() as conn, conn.transaction():
        match = await conn.fetchrow("select * from matches where id = $1 for update", match_id)
        if match is None or user_id not in (match["player_a"], match["player_b"]):
            raise HTTPException(status.HTTP_404_NOT_FOUND, "match not found")

        if match["status"] == "completed":
            return CompleteMatchResult(
                match_id=match_id,
                status="completed",
                rating_a_before=match["rating_a_before"],
                rating_a_after=match["rating_a_after"],
                rating_b_before=match["rating_b_before"],
                rating_b_after=match["rating_b_after"],
            )

        if match["status"] != "active" or match["player_b"] is None:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "match needs two active players")

        question_ids: list[str] = match["question_ids"]
        answer_rows = await conn.fetch(
            "select user_id, is_correct from match_answers where match_id = $1",
            match_id,
        )
        correct_a = sum(
            1 for r in answer_rows if r["user_id"] == match["player_a"] and r["is_correct"]
        )
        correct_b = sum(
            1 for r in answer_rows if r["user_id"] == match["player_b"] and r["is_correct"]
        )
        answered_a = sum(1 for r in answer_rows if r["user_id"] == match["player_a"])
        answered_b = sum(1 for r in answer_rows if r["user_id"] == match["player_b"])

        if answered_a < len(question_ids) or answered_b < len(question_ids):
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "both players must answer all questions first"
            )

        profile_a = await conn.fetchrow(
            "select rating, matches_played from profiles where id = $1", match["player_a"]
        )
        profile_b = await conn.fetchrow(
            "select rating, matches_played from profiles where id = $1", match["player_b"]
        )

        if correct_a > correct_b:
            score_a = 1.0
        elif correct_a < correct_b:
            score_a = 0.0
        else:
            score_a = 0.5

        k_a = k_factor(profile_a["matches_played"])
        k_b = k_factor(profile_b["matches_played"])
        new_a, new_b = apply_elo(profile_a["rating"], profile_b["rating"], score_a, k_a, k_b)

        await conn.execute(
            """
            update matches
            set status = 'completed',
                rating_a_before = $2, rating_a_after = $3,
                rating_b_before = $4, rating_b_after = $5,
                completed_at = now()
            where id = $1
            """,
            match_id,
            profile_a["rating"],
            new_a,
            profile_b["rating"],
            new_b,
        )
        await conn.execute(
            "update profiles set rating = $2, matches_played = matches_played + 1 where id = $1",
            match["player_a"],
            new_a,
        )
        await conn.execute(
            "update profiles set rating = $2, matches_played = matches_played + 1 where id = $1",
            match["player_b"],
            new_b,
        )

        return CompleteMatchResult(
            match_id=match_id,
            status="completed",
            rating_a_before=profile_a["rating"],
            rating_a_after=new_a,
            rating_b_before=profile_b["rating"],
            rating_b_after=new_b,
        )


async def get_match_state(pool: asyncpg.Pool, match_id: UUID, user_id: str) -> MatchState:
    """Recovery payload for a (re)connecting socket client: the match, which of the
    caller's own questions are already answered, and both players' progress counts.
    Never includes the opponent's selected answers or `correct_index`."""
    match = await get_match(pool, match_id, user_id)

    answer_rows = await pool.fetch(
        "select user_id, question_id, is_correct from match_answers where match_id = $1",
        match_id,
    )

    answered_question_ids = [r["question_id"] for r in answer_rows if r["user_id"] == user_id]

    participants = [p for p in (match.player_a, match.player_b) if p is not None]
    progress = [
        PlayerProgress(
            user_id=pid,
            answered=sum(1 for r in answer_rows if r["user_id"] == pid),
            correct=sum(1 for r in answer_rows if r["user_id"] == pid and r["is_correct"]),
            total=len(match.questions),
        )
        for pid in participants
    ]

    return MatchState(
        match=match,
        answered_question_ids=answered_question_ids,
        progress=progress,
    )


async def list_matches(
    pool: asyncpg.Pool, user_id: str, limit: int, offset: int
) -> list[MatchSummary]:
    rows = await pool.fetch(
        """
        select id, topic, difficulty, status, created_at, completed_at
        from matches
        where player_a = $1 or player_b = $1
        order by created_at desc
        limit $2 offset $3
        """,
        user_id,
        limit,
        offset,
    )
    return [MatchSummary(**dict(row)) for row in rows]
