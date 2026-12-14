"""Application configuration loaded from environment variables."""

from functools import lru_cache
import os
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_database_url(raw_url: str | None) -> str:
    """Normalize PostgreSQL URLs to use the psycopg v3 SQLAlchemy dialect."""
    if not raw_url:
        return ""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://") and "+psycopg" not in url.split("://", 1)[0]:
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


class Settings(BaseSettings):
    """Typed runtime settings for EVERSHINE JEWELS API."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    ENVIRONMENT: str = "development"
    DATABASE_URL: str = ""
    POSTGRES_URL: str = ""

    JWT_SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 720
    AUTH_COOKIE_NAME: str = "evershine_admin_token"

    AWS_ENDPOINT_URL_S3: str = ""
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = "ap-southeast-1"
    S3_BUCKET_NAME: str = "images"
    S3_UPLOAD_FOLDER: str = "evershine-jewels"
    S3_PUBLIC_ACCESS: bool = False

    FRONTEND_URL: str = "http://localhost:5173"

    @field_validator("ACCESS_TOKEN_EXPIRE_MINUTES", mode="before")
    @classmethod
    def parse_expire_minutes(cls, value):
        if value in ("", None):
            return 720
        return int(value)

    @property
    def is_vercel(self) -> bool:
        return os.getenv("VERCEL") == "1"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production" or self.is_vercel

    @property
    def effective_database_url(self) -> str:
        raw = self.DATABASE_URL or self.POSTGRES_URL
        return normalize_database_url(raw)

    @property
    def cors_origins(self) -> List[str]:
        origins = []
        if self.FRONTEND_URL:
            for item in self.FRONTEND_URL.split(","):
                cleaned = item.strip().rstrip("/")
                if cleaned:
                    origins.append(cleaned)
        if not self.is_production:
            for local in (
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:3000",
            ):
                if local not in origins:
                    origins.append(local)
        return origins

    @property
    def s3_configured(self) -> bool:
        return bool(
            self.AWS_ENDPOINT_URL_S3
            and self.AWS_ACCESS_KEY_ID
            and self.AWS_SECRET_ACCESS_KEY
            and self.S3_BUCKET_NAME
        )


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
