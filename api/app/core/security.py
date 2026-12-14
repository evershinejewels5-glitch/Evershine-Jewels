"""Password hashing, JWT creation/verification, and cookie utilities."""

from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
import jwt
from fastapi import Response

from api.app.core.config import Settings, get_settings


def hash_password(password: str) -> str:
    """Hash a plain-text password using bcrypt."""
    if not password or len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plain-text password against a stored bcrypt hash."""
    if not plain_password or not password_hash:
        return False
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except ValueError:
        return False


def _require_jwt_secret(settings: Settings) -> str:
    if not settings.JWT_SECRET_KEY:
        raise RuntimeError(
            "JWT_SECRET_KEY environment variable is not configured."
        )
    return settings.JWT_SECRET_KEY


def create_access_token(
    subject: str | int,
    extra_claims: dict[str, Any] | None = None,
    settings: Settings | None = None,
) -> str:
    """Create a signed JWT access token."""
    cfg = settings or get_settings()
    secret = _require_jwt_secret(cfg)
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=cfg.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload: dict[str, Any] = {
        "sub": str(subject),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, secret, algorithm=cfg.JWT_ALGORITHM)


def decode_access_token(
    token: str,
    settings: Settings | None = None,
) -> dict[str, Any]:
    """Decode and validate a signed JWT access token."""
    cfg = settings or get_settings()
    secret = _require_jwt_secret(cfg)
    return jwt.decode(
        token,
        secret,
        algorithms=[cfg.JWT_ALGORITHM],
        options={"require": ["sub", "exp"]},
    )


def set_auth_cookie(
    response: Response,
    token: str,
    settings: Settings | None = None,
) -> None:
    """Attach an HttpOnly JWT cookie to the HTTP response."""
    cfg = settings or get_settings()
    response.set_cookie(
        key=cfg.AUTH_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=cfg.is_production,
        samesite="lax",
        max_age=cfg.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )


def clear_auth_cookie(
    response: Response,
    settings: Settings | None = None,
) -> None:
    """Expire and remove the HttpOnly JWT cookie."""
    cfg = settings or get_settings()
    response.delete_cookie(
        key=cfg.AUTH_COOKIE_NAME,
        path="/",
        httponly=True,
        secure=cfg.is_production,
        samesite="lax",
    )
