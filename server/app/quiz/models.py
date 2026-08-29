from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

Difficulty = str  # "easy" | "medium" | "hard"


class CreateMatchRequest(BaseModel):
    topic: str
    difficulty: Difficulty = "medium"
    question_count: int = Field(default=5, ge=1, le=20)


class QuestionOut(BaseModel):
    id: UUID
    prompt: str
    choices: list[str]


class MatchOut(BaseModel):
    id: UUID
    player_a: str
    player_b: str | None
    topic: str
    difficulty: Difficulty
    status: str
    questions: list[QuestionOut]
    created_at: datetime
    completed_at: datetime | None


class SubmitAnswerRequest(BaseModel):
    question_id: UUID
    selected_index: int = Field(ge=0, le=3)


class SocketSubmitAnswerRequest(SubmitAnswerRequest):
    """Same shape as SubmitAnswerRequest, plus the match id (implicit in the REST
    URL path, but the socket event contract carries it in the payload)."""

    match_id: UUID


class AnswerResult(BaseModel):
    question_id: UUID
    is_correct: bool
    match_complete: bool = False


class CompleteMatchResult(BaseModel):
    match_id: UUID
    status: str
    rating_a_before: int
    rating_a_after: int
    rating_b_before: int | None
    rating_b_after: int | None


class MatchSummary(BaseModel):
    id: UUID
    topic: str
    difficulty: Difficulty
    status: str
    created_at: datetime
    completed_at: datetime | None


class PlayerProgress(BaseModel):
    user_id: str
    answered: int
    correct: int
    total: int


class MatchState(BaseModel):
    """Full recovery payload for a (re)connecting client."""

    match: MatchOut
    answered_question_ids: list[UUID]
    progress: list[PlayerProgress]
