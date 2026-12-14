"""Pydantic schemas for storefront gallery items."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from api.app.schemas.product import MediaType

PublishingStatus = Literal["published", "draft"]


class GalleryLinkedProductSummary(BaseModel):
    id: int
    name: str

    model_config = {"from_attributes": True}


class GalleryItemCreate(BaseModel):
    title: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    media_url: str = Field(min_length=1, max_length=1024)
    public_id: str | None = Field(default=None, max_length=255)
    thumbnail_url: str | None = Field(default=None, max_length=1024)
    thumbnail_public_id: str | None = Field(default=None, max_length=255)
    media_type: MediaType | None = None
    gallery_category: str | None = Field(default=None, max_length=120)
    display_order: int | None = Field(default=None, ge=0)
    is_featured: bool = False
    show_on_website: bool = True
    publishing_status: PublishingStatus = "published"
    linked_product_id: int | None = Field(default=None, gt=0)
    is_active: bool | None = None


class GalleryItemUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    media_url: str | None = Field(default=None, min_length=1, max_length=1024)
    public_id: str | None = Field(default=None, max_length=255)
    thumbnail_url: str | None = Field(default=None, max_length=1024)
    thumbnail_public_id: str | None = Field(default=None, max_length=255)
    media_type: MediaType | None = None
    gallery_category: str | None = Field(default=None, max_length=120)
    is_featured: bool | None = None
    show_on_website: bool | None = None
    publishing_status: PublishingStatus | None = None
    linked_product_id: int | None = Field(default=None, gt=0)
    is_active: bool | None = None
    display_order: int | None = Field(default=None, ge=0)


class GalleryReorderRequest(BaseModel):
    item_ids: list[int] = Field(min_length=1)


class GalleryItemResponse(BaseModel):
    id: int
    title: str | None = None
    description: str | None = None
    media_url: str
    public_id: str | None = None
    thumbnail_url: str | None = None
    thumbnail_public_id: str | None = None
    media_type: MediaType = "image"
    gallery_category: str | None = None
    display_order: int
    is_featured: bool = False
    show_on_website: bool = True
    publishing_status: PublishingStatus = "published"
    linked_product_id: int | None = None
    linked_product: GalleryLinkedProductSummary | None = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
