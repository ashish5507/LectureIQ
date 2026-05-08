"""
LectureIQ — Configuration
Loads and validates all environment variables required by the application.
"""

import os
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    supabase_url: str
    supabase_anon_key: str
    supabase_service_key: str

    groq_api_key: str

    secret_key: str
    debug: bool = False
    allowed_origins: str = "*"

    max_upload_size_mb: int = 500
    temp_dir: str = "/tmp/lectureiq"

    groq_model: str = "llama-3.3-70b-versatile"

    chunk_size_tokens: int = 500
    chunk_overlap_tokens: int = 50
    rag_top_k: int = 4

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    @property
    def allowed_origins_list(self) -> list[str]:
        """Parse comma-separated origins into a list."""
        return [origin.strip() for origin in self.allowed_origins.split(",")]


@lru_cache()
def get_settings() -> Settings:
    """Cached settings instance — loaded once and reused."""
    return Settings()
