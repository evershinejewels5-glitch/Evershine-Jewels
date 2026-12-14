"""Admin dashboard metrics and recent products summary service."""

from datetime import timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from api.app.models.category import Category
from api.app.models.product import Product
from api.app.models.settings import WebsiteSettings
from api.app.schemas.dashboard import (
    DashboardActivityItem,
    DashboardStatsResponse,
    RecentProductSummary,
)


def get_dashboard_stats(db: Session) -> DashboardStatsResponse:
    """Compute product and category statistics for the admin dashboard."""
    total_products = int(db.scalar(select(func.count(Product.id))) or 0)
    published_products = int(
        db.scalar(select(func.count(Product.id)).where(Product.is_published.is_(True))) or 0
    )
    unpublished_products = total_products - published_products
    available_products = int(
        db.scalar(select(func.count(Product.id)).where(Product.availability == "available")) or 0
    )
    unavailable_products = total_products - available_products
    featured_products = int(
        db.scalar(select(func.count(Product.id)).where(Product.is_featured.is_(True))) or 0
    )
    new_arrival_products = int(
        db.scalar(select(func.count(Product.id)).where(Product.is_new_arrival.is_(True))) or 0
    )

    total_categories = int(db.scalar(select(func.count(Category.id))) or 0)
    active_categories = int(
        db.scalar(select(func.count(Category.id)).where(Category.is_active.is_(True))) or 0
    )

    recent_rows = (
        db.scalars(
            select(Product)
            .options(joinedload(Product.category), joinedload(Product.images))
            .order_by(Product.created_at.desc(), Product.id.desc())
            .limit(6)
        )
        .unique()
        .all()
    )

    recent_products = []
    for prod in recent_rows:
        ordered_imgs = sorted(
            prod.images, key=lambda i: (not i.is_primary, i.display_order, i.id)
        )
        preferred_thumb = next(
            (img for img in ordered_imgs if getattr(img, "media_type", "image") != "video"),
            ordered_imgs[0] if ordered_imgs else None,
        )
        primary_url = preferred_thumb.image_url if preferred_thumb else None
        recent_products.append(
            RecentProductSummary(
                id=prod.id,
                product_code=prod.product_code,
                name=prod.name,
                category_name=prod.category.name if prod.category else "",
                gold_purity=prod.gold_purity,
                availability=prod.availability,
                is_published=prod.is_published,
                is_featured=prod.is_featured,
                primary_image_url=primary_url,
                created_at=prod.created_at,
            )
        )

    def _as_utc(dt):
        if dt is None:
            return None
        return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)

    activity_items: list[DashboardActivityItem] = []

    latest_products = (
        db.scalars(
            select(Product)
            .options(joinedload(Product.images))
            .order_by(Product.updated_at.desc(), Product.id.desc())
            .limit(5)
        )
        .unique()
        .all()
    )
    for prod in latest_products:
        created_utc = _as_utc(prod.created_at)
        updated_utc = _as_utc(prod.updated_at) or created_utc
        is_new = bool(
            created_utc and updated_utc and abs((updated_utc - created_utc).total_seconds()) < 5
        )
        ordered_imgs = sorted(
            prod.images, key=lambda i: (not i.is_primary, i.display_order, i.id)
        )
        thumb = next(
            (img.image_url for img in ordered_imgs if getattr(img, "media_type", "image") != "video"),
            ordered_imgs[0].image_url if ordered_imgs else None,
        )
        if updated_utc:
            activity_items.append(
                DashboardActivityItem(
                    kind="product",
                    title="New product added" if is_new else "Product updated",
                    subtitle=prod.name,
                    image_url=thumb,
                    link=f"/admin/products/{prod.id}/edit",
                    timestamp=updated_utc,
                )
            )

    latest_categories = db.scalars(
        select(Category).order_by(Category.updated_at.desc(), Category.id.desc()).limit(3)
    ).all()
    for cat in latest_categories:
        created_utc = _as_utc(cat.created_at)
        updated_utc = _as_utc(cat.updated_at) or created_utc
        is_new = bool(
            created_utc and updated_utc and abs((updated_utc - created_utc).total_seconds()) < 5
        )
        if updated_utc:
            activity_items.append(
                DashboardActivityItem(
                    kind="category",
                    title="Category created" if is_new else "Category updated",
                    subtitle=cat.name,
                    image_url=None,
                    link="/admin/categories",
                    timestamp=updated_utc,
                )
            )

    settings_row = db.get(WebsiteSettings, 1)
    if settings_row and settings_row.updated_at:
        activity_items.append(
            DashboardActivityItem(
                kind="settings",
                title="Website settings updated",
                subtitle=settings_row.business_name,
                image_url=None,
                link="/admin/settings",
                timestamp=_as_utc(settings_row.updated_at),
            )
        )

    activity_items.sort(key=lambda item: item.timestamp, reverse=True)

    return DashboardStatsResponse(
        total_products=total_products,
        published_products=published_products,
        unpublished_products=unpublished_products,
        available_products=available_products,
        unavailable_products=unavailable_products,
        total_categories=total_categories,
        active_categories=active_categories,
        featured_products=featured_products,
        new_arrival_products=new_arrival_products,
        recent_products=recent_products,
        recent_activity=activity_items[:6],
    )
