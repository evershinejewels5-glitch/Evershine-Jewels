"""Website settings router."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from api.app.database.session import get_db
from api.app.middleware.deps import get_current_admin
from api.app.models.admin import Admin
from api.app.schemas.settings import WebsiteSettingsResponse, WebsiteSettingsUpdate
from api.app.services import settings_service

router = APIRouter(prefix="/api/settings", tags=["Website Settings"])


@router.get("", response_model=WebsiteSettingsResponse)
def get_settings_public(db: Session = Depends(get_db)):
    """Fetch public storefront settings (business info, WhatsApp, banner, links)."""
    return settings_service.get_or_init_settings(db)


@router.put("", response_model=WebsiteSettingsResponse)
def update_settings_admin(
    payload: WebsiteSettingsUpdate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Update storefront settings (admin only)."""
    return settings_service.update_settings(db, payload)
