"""Alembic migration environment configured for EVERSHINE JEWELS."""

from logging.config import fileConfig
import os
from pathlib import Path
import sys

from alembic import context
from sqlalchemy import engine_from_config, pool

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from api.app.core.config import get_settings, normalize_database_url  # noqa: E402
from api.app.database.session import get_pg_connect_args  # noqa: E402
from api.app.models import Base  # noqa: E402, F401

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def get_database_url() -> str:
    """Resolve database URL from environment, settings, or alembic config."""
    env_url = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")
    if env_url:
        return normalize_database_url(env_url)
    settings_url = get_settings().effective_database_url
    if settings_url:
        return settings_url
    ini_url = config.get_main_option("sqlalchemy.url")
    if ini_url:
        return normalize_database_url(ini_url)
    raise RuntimeError(
        "DATABASE_URL is required to run migrations. Configure it in .env or environment."
    )


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode (generates SQL script without connecting)."""
    url = get_database_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        render_as_batch=url.startswith("sqlite"),
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    url = get_database_url()
    section = config.get_section(config.config_ini_section, {})
    section["sqlalchemy.url"] = url

    connect_args = (
        {"check_same_thread": False}
        if url.startswith("sqlite")
        else get_pg_connect_args(url)
    )

    connectable = engine_from_config(
        section,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
        connect_args=connect_args,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
            render_as_batch=url.startswith("sqlite"),
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
