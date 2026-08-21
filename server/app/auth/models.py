import re

from pydantic import BaseModel, field_validator

USERNAME_RE = re.compile(r"^[A-Za-z0-9_]{3,20}$")


class Profile(BaseModel):
    id: str
    username: str
    rating: int
    matches_played: int


class UpdateProfileRequest(BaseModel):
    username: str

    @field_validator("username")
    @classmethod
    def validate_username(cls, value: str) -> str:
        if not USERNAME_RE.match(value):
            raise ValueError("username must be 3-20 characters: letters, numbers, underscore")
        return value
