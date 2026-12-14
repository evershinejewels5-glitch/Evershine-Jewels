"""Category Pydantic schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class CategoryBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=1500)
    image_url: str | None = Field(default=None, max_length=1024)
    image_public_id: str | None = Field(default=None, max_length=255)
    display_order: int = Field(default=0, ge=0)
    show_on_homepage: bool = True
    is_active: bool = True


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=1500)
    image_url: str | None = Field(default=None, max_length=1024)
    image_public_id: str | None = Field(default=None, max_length=255)
    display_order: int | None = Field(default=None, ge=0)
    show_on_homepage: bool | None = None
    is_active: bool | None = None


class CategoryResponse(BaseModel):
    id: int
    name: str
    slug: str
    description: str | None
    image_url: str | None
    display_order: int = 0
    show_on_homepage: bool = True
    is_active: bool
    product_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CategoryAdminResponse(CategoryResponse):
    image_public_id: str | None = None
