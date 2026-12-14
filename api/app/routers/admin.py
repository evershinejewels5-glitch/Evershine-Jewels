"""Protected admin endpoints for dashboard, catalog management, and Neon S3 image uploads."""

from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from api.app.database.session import get_db
from api.app.middleware.deps import get_current_admin
from api.app.models.admin import Admin
from api.app.models.product import Product, ProductImage
from api.app.schemas.category import CategoryAdminResponse
from api.app.schemas.common import MessageResponse
from api.app.schemas.dashboard import DashboardStatsResponse
from api.app.schemas.product import (
    ImageUploadResponse,
    PaginatedProductAdminResponse,
    ProductAdminResponse,
    ReorderImagesRequest,
)
from api.app.services import (
    category_service,
    dashboard_service,
    image_service,
    postal_service,
    product_service,
)

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"],
    dependencies=[Depends(get_current_admin)],
)


class DestroyAssetRequest(BaseModel):
    public_id: str


@router.get("/dashboard", response_model=DashboardStatsResponse)
def get_dashboard(db: Session = Depends(get_db)):
    """Return inventory statistics and recent products for the admin dashboard."""
    return dashboard_service.get_dashboard_stats(db)


@router.get("/products", response_model=PaginatedProductAdminResponse)
def list_admin_products(
    search: str | None = Query(default=None, max_length=120),
    category_id: int | None = Query(default=None, gt=0),
    purity: str | None = Query(default=None, max_length=16),
    availability: Literal["available", "unavailable"] | None = Query(default=None),
    is_published: bool | None = Query(default=None),
    featured: bool | None = Query(default=None),
    new_arrival: bool | None = Query(default=None),
    sort: Literal["latest", "oldest", "price_asc", "price_desc"] = Query(default="latest"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return all products (published and unpublished) with hidden prices intact."""
    return product_service.list_products(
        db,
        public_only=False,
        search=search,
        category_id=category_id,
        purity=purity,
        availability=availability,
        is_published=is_published,
        featured=featured,
        new_arrival=new_arrival,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/products/{product_id}", response_model=ProductAdminResponse)
def get_admin_product(product_id: int, db: Session = Depends(get_db)):
    """Return any product (published or unpublished) for editing."""
    product = product_service.get_product_or_404(db, product_id, public_only=False)
    return product_service.serialize_admin_product(product)


@router.put("/products/{product_id}/images/reorder", response_model=ProductAdminResponse)
def reorder_images(
    product_id: int,
    payload: ReorderImagesRequest,
    db: Session = Depends(get_db),
):
    """Reorder product images and optionally set primary image."""
    return product_service.reorder_product_images(db, product_id, payload)


@router.get("/categories", response_model=list[CategoryAdminResponse])
def list_admin_categories(db: Session = Depends(get_db)):
    """Return all categories (active and inactive) with total product counts."""
    return category_service.list_categories(
        db, active_only=False, published_count_only=False
    )


@router.post("/images/upload", response_model=ImageUploadResponse)
@router.post("/media/upload", response_model=ImageUploadResponse)
async def upload_image(
    file: UploadFile = File(...),
    folder: str = Form(default="products"),
    product_id: int | None = Form(default=None),
    is_primary: bool = Form(default=False),
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Validate and upload an image or video to S3 object storage via the backend."""
    if product_id is not None:
        product = db.get(Product, product_id)
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found for media attachment.",
            )

    uploaded = await image_service.upload_image(file, subfolder=folder)
    product_image_id: int | None = None

    if product_id is not None:
        existing_images = (
            db.query(ProductImage)
            .filter(ProductImage.product_id == product_id)
            .order_by(ProductImage.display_order.asc())
            .all()
        )
        should_be_primary = is_primary or len(existing_images) == 0
        if should_be_primary:
            for existing in existing_images:
                existing.is_primary = False
        next_order = (
            max((img.display_order for img in existing_images), default=-1) + 1
        )
        record = ProductImage(
            product_id=product_id,
            image_url=uploaded["image_url"],
            public_id=uploaded["public_id"],
            media_type=uploaded["media_type"],
            is_primary=should_be_primary,
            display_order=next_order,
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        product_image_id = record.id

    return ImageUploadResponse(
        image_url=uploaded["image_url"],
        public_id=uploaded["public_id"],
        media_type=uploaded["media_type"],
        width=uploaded.get("width"),
        height=uploaded.get("height"),
        product_image_id=product_image_id,
    )


@router.delete("/images/{image_id}", response_model=MessageResponse)
def delete_image(image_id: int, db: Session = Depends(get_db)):
    """Delete a product image record and remove its object from Neon S3 storage."""
    product_service.delete_product_image(db, image_id)
    return MessageResponse(message="Image deleted successfully.")


@router.post("/images/destroy", response_model=MessageResponse)
def destroy_unattached_image(payload: DestroyAssetRequest):
    """Delete an unattached S3 object by key (e.g. cancelled modal)."""
    image_service.delete_storage_asset(payload.public_id)
    return MessageResponse(message="Storage asset cleanup completed.")


@router.get("/postal-code/{postal_code}")
def lookup_postal_code(postal_code: str):
    """Look up City and State for a 6-digit postal code."""
    return postal_service.lookup_indian_postal_code(postal_code)
