from uuid import UUID

from fastapi import APIRouter, Query

from app.deps import CurrentUser, DbPool
from app.quiz import service
from app.quiz.models import (
    AnswerResult,
    CompleteMatchResult,
    CreateMatchRequest,
    MatchOut,
    MatchSummary,
    SubmitAnswerRequest,
)

router = APIRouter(prefix="/api/matches", tags=["quiz"])


@router.post("", response_model=MatchOut)
async def create_match(user: CurrentUser, pool: DbPool, body: CreateMatchRequest) -> MatchOut:
    return await service.create_match(pool, user.id, body)


@router.get("", response_model=list[MatchSummary])
async def list_matches(
    user: CurrentUser,
    pool: DbPool,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[MatchSummary]:
    return await service.list_matches(pool, user.id, limit, offset)


@router.get("/{match_id}", response_model=MatchOut)
async def get_match(match_id: UUID, user: CurrentUser, pool: DbPool) -> MatchOut:
    return await service.get_match(pool, match_id, user.id)


@router.post("/{match_id}/join", response_model=MatchOut)
async def join_match(match_id: UUID, user: CurrentUser, pool: DbPool) -> MatchOut:
    return await service.join_match(pool, match_id, user.id)


@router.post("/{match_id}/answers", response_model=AnswerResult)
async def submit_answer(
    match_id: UUID, user: CurrentUser, pool: DbPool, body: SubmitAnswerRequest
) -> AnswerResult:
    return await service.submit_answer(
        pool, match_id, user.id, body.question_id, body.selected_index
    )


@router.post("/{match_id}/complete", response_model=CompleteMatchResult)
async def complete_match(match_id: UUID, user: CurrentUser, pool: DbPool) -> CompleteMatchResult:
    return await service.complete_match(pool, match_id, user.id)
