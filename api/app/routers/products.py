"""Products API router."""

from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from api.app.database.session import get_db
from api.app.middleware.deps import get_current_admin
from api.app.models.admin import Admin
from api.app.schemas.common import MessageResponse
from api.app.schemas.product import (
    PaginatedProductPublicResponse,
    ProductAdminResponse,
    ProductCreate,
    ProductPublicResponse,
    ProductUpdate,
)
from api.app.services import product_service

router = APIRouter(prefix="/api/products", tags=["Products"])


@router.get("", response_model=PaginatedProductPublicResponse)
def list_public_products(
    search: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=120),
    category_id: int | None = Query(default=None, gt=0),
    ids: str | None = Query(default=None, max_length=300),
    purity: str | None = Query(default=None, max_length=16),
    featured: bool | None = Query(default=None),
    new_arrival: bool | None = Query(default=None),
    availability: Literal["available", "unavailable"] | None = Query(default=None),
    sort: Literal["latest", "price_asc", "price_desc"] = Query(default="latest"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Return published products from active categories with hidden prices stripped."""
    parsed_ids = (
        [int(part.strip()) for part in ids.split(",") if part.strip().isdigit() and int(part.strip()) > 0]
        if ids
        else None
    )
    return product_service.list_products(
        db,
        public_only=True,
        search=search,
        category=category,
        category_id=category_id,
        ids=parsed_ids,
        purity=purity,
        featured=featured,
        new_arrival=new_arrival,
        availability=availability,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/{product_id}", response_model=ProductPublicResponse)
def get_public_product(product_id: int, db: Session = Depends(get_db)):
    """Return a single published product with hidden price stripped."""
    product = product_service.get_product_or_404(db, product_id, public_only=True)
    return product_service.serialize_public_product(product)


@router.post("", response_model=ProductAdminResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Create a new jewellery product (admin only)."""
    return product_service.create_product(db, payload)


@router.put("/{product_id}", response_model=ProductAdminResponse)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Update an existing jewellery product (admin only)."""
    return product_service.update_product(db, product_id, payload)


@router.delete("/{product_id}", response_model=MessageResponse)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Permanently delete a product and clean up its Cloudinary images (admin only)."""
    product_service.delete_product(db, product_id)
    return MessageResponse(message="Product deleted successfully.")
