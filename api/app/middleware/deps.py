"""FastAPI authentication and authorization dependencies."""

from fastapi import Depends, HTTPException, Request, status
import jwt
from sqlalchemy.orm import Session

from api.app.core.config import get_settings
from api.app.core.security import decode_access_token
from api.app.database.session import get_db
from api.app.models.admin import Admin


def _extract_token(request: Request) -> str | None:
    """Extract JWT token from HttpOnly cookie or Authorization Bearer header."""
    settings = get_settings()
    cookie_token = request.cookies.get(settings.AUTH_COOKIE_NAME)
    if cookie_token:
        return cookie_token

    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        return auth_header.split(" ", 1)[1].strip()
    return None


def get_current_admin(
    request: Request,
    db: Session = Depends(get_db),
) -> Admin:
    """Verify the current caller is an authenticated active admin."""
    token = _extract_token(request)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    try:
        payload = decode_access_token(token)
        admin_id = int(payload["sub"])
    except (jwt.PyJWTError, ValueError, KeyError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication session.",
        ) from exc

    admin = db.get(Admin, admin_id)
    if not admin or not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin account is inactive or unavailable.",
        )
    return admin
