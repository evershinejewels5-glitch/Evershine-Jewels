"""Authentication business logic."""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from api.app.core.security import hash_password, verify_password
from api.app.models.admin import Admin


def authenticate_admin(db: Session, email: str, password: str) -> Admin:
    """Validate admin email and password without leaking account existence."""
    normalized_email = email.strip().lower()
    admin = db.scalar(select(Admin).where(Admin.email == normalized_email))
    if not admin or not verify_password(password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin account is disabled.",
        )
    return admin


def update_admin_profile(
    db: Session,
    admin: Admin,
    *,
    name: str,
) -> Admin:
    """Update the authenticated admin's display name (email remains immutable)."""
    normalized_name = name.strip()
    if len(normalized_name) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Name must be at least 2 characters long.",
        )

    admin.name = normalized_name
    db.commit()
    db.refresh(admin)
    return admin


def change_admin_password(
    db: Session,
    admin: Admin,
    *,
    current_password: str,
    new_password: str,
) -> None:
    """Verify the current password and update to a new bcrypt-hashed password."""
    if not verify_password(current_password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    if new_password == current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )
    if len(new_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 8 characters long.",
        )

    admin.password_hash = hash_password(new_password)
    db.commit()
