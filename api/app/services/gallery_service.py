"""Gallery media management and storefront query service."""

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from api.app.models.gallery import GalleryItem
from api.app.models.product import Product
from api.app.schemas.gallery import GalleryItemCreate, GalleryItemUpdate
from api.app.schemas.product import infer_media_type
from api.app.services.image_service import delete_storage_asset


def _validate_linked_product(db: Session, product_id: int | None) -> None:
    """Verify an optional linked product exists."""
    if product_id is None:
        return
    exists = db.scalar(select(Product.id).where(Product.id == product_id))
    if not exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Linked product does not exist.",
        )


def _compute_is_active(
    *,
    publishing_status: str,
    show_on_website: bool,
    explicit_active: bool | None = None,
) -> bool:
    if explicit_active is not None:
        return bool(explicit_active)
    return publishing_status == "published" and bool(show_on_website)


def list_gallery_items(db: Session, *, active_only: bool = True) -> list[GalleryItem]:
    """List gallery items ordered by display_order then id."""
    stmt = (
        select(GalleryItem)
        .options(joinedload(GalleryItem.linked_product))
        .order_by(GalleryItem.display_order.asc(), GalleryItem.id.asc())
    )
    if active_only:
        stmt = stmt.where(
            GalleryItem.publishing_status == "published",
            GalleryItem.show_on_website.is_(True),
            GalleryItem.is_active.is_(True),
        )
    return list(db.scalars(stmt).unique().all())


def get_gallery_item_or_404(db: Session, item_id: int) -> GalleryItem:
    """Fetch a single gallery item with its linked product or raise 404."""
    stmt = (
        select(GalleryItem)
        .options(joinedload(GalleryItem.linked_product))
        .where(GalleryItem.id == item_id)
    )
    item = db.scalars(stmt).unique().first()
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gallery item not found.",
        )
    return item


def create_gallery_item(db: Session, payload: GalleryItemCreate) -> GalleryItem:
    """Create a new gallery item."""
    _validate_linked_product(db, payload.linked_product_id)

    if payload.display_order is not None:
        order_val = payload.display_order
    else:
        max_order = db.scalar(select(func.max(GalleryItem.display_order)))
        order_val = (max_order + 1) if max_order is not None else 0

    show_on_site = bool(payload.show_on_website)
    status_val = payload.publishing_status
    is_active_val = _compute_is_active(
        publishing_status=status_val,
        show_on_website=show_on_site,
        explicit_active=payload.is_active,
    )

    item = GalleryItem(
        title=payload.title.strip() if payload.title else None,
        description=payload.description.strip() if payload.description else None,
        media_url=payload.media_url.strip(),
        public_id=payload.public_id.strip() if payload.public_id else None,
        thumbnail_url=payload.thumbnail_url.strip() if payload.thumbnail_url else None,
        thumbnail_public_id=(
            payload.thumbnail_public_id.strip() if payload.thumbnail_public_id else None
        ),
        media_type=infer_media_type(payload.media_url, payload.media_type),
        gallery_category=(
            payload.gallery_category.strip() if payload.gallery_category else None
        ),
        display_order=order_val,
        is_featured=bool(payload.is_featured),
        show_on_website=show_on_site,
        publishing_status=status_val,
        linked_product_id=payload.linked_product_id,
        is_active=is_active_val,
    )
    db.add(item)
    db.commit()
    return get_gallery_item_or_404(db, item.id)


def update_gallery_item(
    db: Session,
    item_id: int,
    payload: GalleryItemUpdate,
) -> GalleryItem:
    """Update a gallery item's metadata, media, visibility, or display order."""
    item = get_gallery_item_or_404(db, item_id)
    data = payload.model_dump(exclude_unset=True)

    if "linked_product_id" in data:
        _validate_linked_product(db, data["linked_product_id"])
        item.linked_product_id = data["linked_product_id"]

    old_public_id = item.public_id
    old_thumb_public_id = item.thumbnail_public_id
    media_replaced = False
    thumb_replaced = False

    if "title" in data:
        item.title = data["title"].strip() if data["title"] else None
    if "description" in data:
        item.description = data["description"].strip() if data["description"] else None
    if "gallery_category" in data:
        item.gallery_category = (
            data["gallery_category"].strip() if data["gallery_category"] else None
        )
    if "media_url" in data and data["media_url"] is not None:
        next_url = data["media_url"].strip()
        if next_url != item.media_url:
            media_replaced = True
        item.media_url = next_url
        item.media_type = infer_media_type(next_url, data.get("media_type"))
    elif "media_type" in data and data["media_type"] is not None:
        item.media_type = data["media_type"]

    if "public_id" in data:
        next_pid = data["public_id"].strip() if data["public_id"] else None
        if old_public_id and next_pid != old_public_id:
            media_replaced = True
        item.public_id = next_pid

    if "thumbnail_url" in data:
        next_turl = data["thumbnail_url"].strip() if data["thumbnail_url"] else None
        if next_turl != item.thumbnail_url:
            thumb_replaced = True
        item.thumbnail_url = next_turl

    if "thumbnail_public_id" in data:
        next_tpid = (
            data["thumbnail_public_id"].strip() if data["thumbnail_public_id"] else None
        )
        if old_thumb_public_id and next_tpid != old_thumb_public_id:
            thumb_replaced = True
        item.thumbnail_public_id = next_tpid

    if "is_featured" in data and data["is_featured"] is not None:
        item.is_featured = bool(data["is_featured"])
    if "display_order" in data and data["display_order"] is not None:
        item.display_order = data["display_order"]
    if "publishing_status" in data and data["publishing_status"] is not None:
        item.publishing_status = data["publishing_status"]
    if "show_on_website" in data and data["show_on_website"] is not None:
        item.show_on_website = bool(data["show_on_website"])

    # Keep is_active synchronized with publishing_status + show_on_website
    if "show_on_website" in data or "publishing_status" in data:
        item.is_active = _compute_is_active(
            publishing_status=item.publishing_status,
            show_on_website=item.show_on_website,
        )
    elif "is_active" in data and data["is_active"] is not None:
        item.show_on_website = bool(data["is_active"])
        item.is_active = _compute_is_active(
            publishing_status=item.publishing_status,
            show_on_website=item.show_on_website,
        )

    db.commit()

    if media_replaced and old_public_id:
        delete_storage_asset(old_public_id)
    if thumb_replaced and old_thumb_public_id:
        delete_storage_asset(old_thumb_public_id)

    return get_gallery_item_or_404(db, item.id)


def reorder_gallery_items(db: Session, item_ids: list[int]) -> list[GalleryItem]:
    """Persist new display order for gallery items."""
    items = list(db.scalars(select(GalleryItem)).all())
    item_map = {item.id: item for item in items}

    for order_idx, item_id in enumerate(item_ids):
        if item_id not in item_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Gallery item {item_id} does not exist.",
            )
        item_map[item_id].display_order = order_idx

    db.commit()
    return list_gallery_items(db, active_only=False)


def delete_gallery_item(db: Session, item_id: int) -> None:
    """Delete a gallery item and remove its uploaded assets from S3 storage."""
    item = db.get(GalleryItem, item_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gallery item not found.",
        )

    public_id = item.public_id
    thumb_public_id = item.thumbnail_public_id
    db.delete(item)
    db.commit()
    delete_storage_asset(public_id)
    delete_storage_asset(thumb_public_id)
