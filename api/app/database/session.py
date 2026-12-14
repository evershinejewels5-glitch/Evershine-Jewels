"""SQLAlchemy engine, serverless-safe pooling, and session lifecycle."""

from collections.abc import Generator
from functools import lru_cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from api.app.core.config import get_settings


class Base(DeclarativeBase):
    """Base declarative class for all ORM models."""


def is_transaction_pooler(url: str) -> bool:
    """Detect Supabase Transaction Pooler (port 6543) or pgbouncer transaction mode."""
    return ":6543/" in url or "pgbouncer=true" in url.lower()


def is_serverless_pooler(url: str) -> bool:
    """Detect pooled serverless PostgreSQL endpoints (Neon -pooler or Supabase Supavisor)."""
    return "-pooler" in url or "pooler.supabase.com" in url or ":6543/" in url


def get_pg_connect_args(url: str) -> dict:
    """Return psycopg3 connect arguments tuned for Neon and Supabase poolers."""
    args: dict = {"connect_timeout": 10}
    if is_transaction_pooler(url):
        # Supavisor transaction mode rotates backend connections per transaction.
        args["prepare_threshold"] = None
    return args


def build_engine(database_url: str | None = None) -> Engine:
    """Create a SQLAlchemy engine tuned for Neon/Supabase PostgreSQL or local SQLite."""
    settings = get_settings()
    url = database_url or settings.effective_database_url
    if not url:
        raise RuntimeError(
            "DATABASE_URL is not configured. Set DATABASE_URL in .env or environment variables."
        )

    if url.startswith("sqlite"):
        return create_engine(
            url,
            connect_args={"check_same_thread": False},
            future=True,
        )

    connect_args = get_pg_connect_args(url)

    # On Vercel serverless functions or external poolers (Neon -pooler / Supabase Supavisor),
    # NullPool avoids holding idle TCP sockets across frozen invocations.
    if settings.is_vercel or is_serverless_pooler(url):
        return create_engine(
            url,
            poolclass=NullPool,
            pool_pre_ping=True,
            connect_args=connect_args,
            future=True,
        )

    return create_engine(
        url,
        pool_size=5,
        max_overflow=5,
        pool_timeout=30,
        pool_recycle=300,
        pool_pre_ping=True,
        connect_args=connect_args,
        future=True,
    )


@lru_cache
def get_engine() -> Engine:
    """Return cached SQLAlchemy engine."""
    return build_engine()


def get_session_factory() -> sessionmaker[Session]:
    """Return a sessionmaker bound to the active engine."""
    return sessionmaker(
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
        bind=get_engine(),
    )


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a database session per request."""
    session_factory = get_session_factory()
    db = session_factory()
    try:
        yield db
    finally:
        db.close()
