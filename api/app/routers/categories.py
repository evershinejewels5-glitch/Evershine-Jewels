"""Categories API router."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from api.app.database.session import get_db
from api.app.middleware.deps import get_current_admin
from api.app.models.admin import Admin
from api.app.schemas.category import (
    CategoryAdminResponse,
    CategoryCreate,
    CategoryResponse,
    CategoryUpdate,
)
from api.app.schemas.common import MessageResponse
from api.app.services import category_service

router = APIRouter(prefix="/api/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryResponse])
def list_public_categories(db: Session = Depends(get_db)):
    """Return active categories with published product counts for storefront visitors."""
    return category_service.list_categories(db, active_only=True, published_count_only=True)


@router.get("/{category_id}", response_model=CategoryResponse)
def get_public_category(category_id: int, db: Session = Depends(get_db)):
    """Return a single active category."""
    return category_service.get_category_or_404(
        db, category_id, active_only=True, published_count_only=True
    )


@router.post("", response_model=CategoryAdminResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Create a new category (admin only)."""
    return category_service.create_category(db, payload)


@router.put("/{category_id}", response_model=CategoryAdminResponse)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Update a category (admin only)."""
    return category_service.update_category(db, category_id, payload)


@router.delete("/{category_id}", response_model=MessageResponse)
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Delete a category and any products belonging to it (admin only)."""
    category_service.delete_category(db, category_id)
    return MessageResponse(message="Category deleted successfully.")
