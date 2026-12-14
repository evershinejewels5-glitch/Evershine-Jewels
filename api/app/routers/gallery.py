"""Public and admin gallery media router."""

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from api.app.database.session import get_db
from api.app.middleware.deps import get_current_admin
from api.app.models.admin import Admin
from api.app.schemas.common import MessageResponse
from api.app.schemas.gallery import (
    GalleryItemCreate,
    GalleryItemResponse,
    GalleryItemUpdate,
    GalleryReorderRequest,
)
from api.app.services import gallery_service, image_service

router = APIRouter(tags=["Gallery"])


@router.get("/api/gallery", response_model=list[GalleryItemResponse])
def list_public_gallery(db: Session = Depends(get_db)):
    """Return active gallery images and videos for the storefront."""
    return gallery_service.list_gallery_items(db, active_only=True)


@router.get("/api/admin/gallery", response_model=list[GalleryItemResponse])
def list_admin_gallery(
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Return all gallery items (active and hidden) for admin management."""
    return gallery_service.list_gallery_items(db, active_only=False)


@router.post(
    "/api/admin/gallery/upload",
    response_model=GalleryItemResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_gallery_media(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    is_active: bool = Form(default=True),
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Upload an image or video to S3 and append it to the gallery."""
    uploaded = await image_service.upload_image(file, subfolder="gallery")
    return gallery_service.create_gallery_item(
        db,
        GalleryItemCreate(
            title=title,
            media_url=uploaded["image_url"],
            public_id=uploaded["public_id"],
            media_type=uploaded["media_type"],
            is_active=is_active,
        ),
    )


@router.post(
    "/api/admin/gallery",
    response_model=GalleryItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_gallery_item(
    payload: GalleryItemCreate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Create a gallery entry from an existing media URL."""
    return gallery_service.create_gallery_item(db, payload)


@router.put("/api/admin/gallery/reorder", response_model=list[GalleryItemResponse])
def reorder_gallery(
    payload: GalleryReorderRequest,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Reorder gallery items."""
    return gallery_service.reorder_gallery_items(db, payload.item_ids)


@router.get("/api/admin/gallery/{item_id}", response_model=GalleryItemResponse)
def get_admin_gallery_item(
    item_id: int,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Return a single gallery item for editing."""
    return gallery_service.get_gallery_item_or_404(db, item_id)


@router.put("/api/admin/gallery/{item_id}", response_model=GalleryItemResponse)
def update_gallery_item(
    item_id: int,
    payload: GalleryItemUpdate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Update a gallery item's title or visibility."""
    return gallery_service.update_gallery_item(db, item_id, payload)


@router.delete("/api/admin/gallery/{item_id}", response_model=MessageResponse)
def delete_gallery_item(
    item_id: int,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    """Delete a gallery item and its stored S3 asset."""
    gallery_service.delete_gallery_item(db, item_id)
    return MessageResponse(message="Gallery item deleted successfully.")
