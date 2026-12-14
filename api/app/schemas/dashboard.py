"""Admin dashboard summary schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class RecentProductSummary(BaseModel):
    id: int
    product_code: str
    name: str
    category_name: str
    gold_purity: str
    availability: str
    is_published: bool
    is_featured: bool
    primary_image_url: str | None = None
    created_at: datetime


class DashboardActivityItem(BaseModel):
    kind: str
    title: str
    subtitle: str
    image_url: str | None = None
    link: str
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    total_products: int
    published_products: int
    unpublished_products: int
    available_products: int
    unavailable_products: int
    total_categories: int
    active_categories: int
    featured_products: int
    new_arrival_products: int
    recent_products: list[RecentProductSummary]
    recent_activity: list[DashboardActivityItem] = Field(default_factory=list)
