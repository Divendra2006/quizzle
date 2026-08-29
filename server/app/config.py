from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    env: str = "development"

    supabase_url: str
    supabase_anon_key: str
    supabase_jwt_secret: str

    database_url: str
    valkey_url: str = "redis://localhost:6379/0"

    # Shared by FastAPI's CORSMiddleware and the Socket.IO server's cors_allowed_origins
    # (the latter bypasses CORSMiddleware entirely, so both need this list).
    client_origin: str = "http://localhost:5173"


@lru_cache
def get_settings() -> Settings:
    return Settings()
