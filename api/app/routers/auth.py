"""Admin authentication router using HttpOnly JWT cookies."""

from fastapi import APIRouter, Depends, File, Response, UploadFile
from sqlalchemy.orm import Session

from api.app.core.config import get_settings
from api.app.core.security import (
    clear_auth_cookie,
    create_access_token,
    set_auth_cookie,
)
from api.app.database.session import get_db
from api.app.middleware.deps import get_current_admin
from api.app.models.admin import Admin
from api.app.schemas.auth import (
    AdminProfileUpdateRequest,
    AdminResponse,
    AuthSessionResponse,
    ChangePasswordRequest,
    LoginRequest,
)
from api.app.schemas.common import MessageResponse
from api.app.services import image_service
from api.app.services.auth_service import (
    authenticate_admin,
    change_admin_password,
    update_admin_profile,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=AuthSessionResponse)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    """Authenticate an admin user and set an HttpOnly JWT cookie."""
    admin = authenticate_admin(db, payload.email, payload.password)
    settings = get_settings()
    token = create_access_token(
        subject=admin.id,
        extra_claims={"email": admin.email},
        settings=settings,
    )
    set_auth_cookie(response, token, settings=settings)
    return AuthSessionResponse(
        admin=AdminResponse.model_validate(admin),
        message="Login successful.",
    )


@router.get("/me", response_model=AdminResponse)
def get_me(current_admin: Admin = Depends(get_current_admin)):
    """Return the currently authenticated admin profile."""
    return AdminResponse.model_validate(current_admin)


@router.put("/me", response_model=AdminResponse)
def update_me(
    payload: AdminProfileUpdateRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Update the authenticated admin's display name."""
    updated = update_admin_profile(
        db,
        current_admin,
        name=payload.name,
    )
    return AdminResponse.model_validate(updated)


@router.put("/me/password", response_model=MessageResponse)
def update_my_password(
    payload: ChangePasswordRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Change the authenticated admin's password."""
    change_admin_password(
        db,
        current_admin,
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    return MessageResponse(message="Password updated successfully.")


@router.post("/me/avatar", response_model=AdminResponse)
async def upload_my_avatar(
    file: UploadFile = File(...),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Upload or replace the authenticated admin's profile picture."""
    uploaded = await image_service.upload_image(
        file, subfolder="avatars", images_only=True
    )
    old_public_id = current_admin.profile_image_public_id

    current_admin.profile_image_url = uploaded["image_url"]
    current_admin.profile_image_public_id = uploaded["public_id"]
    db.commit()
    db.refresh(current_admin)

    if old_public_id and old_public_id != uploaded["public_id"]:
        image_service.delete_storage_asset(old_public_id)

    return AdminResponse.model_validate(current_admin)


@router.delete("/me/avatar", response_model=AdminResponse)
def delete_my_avatar(
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Remove the authenticated admin's profile picture."""
    old_public_id = current_admin.profile_image_public_id
    current_admin.profile_image_url = None
    current_admin.profile_image_public_id = None
    db.commit()
    db.refresh(current_admin)

    if old_public_id:
        image_service.delete_storage_asset(old_public_id)

    return AdminResponse.model_validate(current_admin)


@router.post("/logout", response_model=MessageResponse)
def logout(response: Response):
    """Clear the admin authentication cookie."""
    clear_auth_cookie(response)
    return MessageResponse(message="Logged out successfully.")
