"""Category CRUD and public listing service."""

from fastapi import HTTPException, status
from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session, joinedload

from api.app.models.category import Category
from api.app.models.product import Product
from api.app.schemas.category import CategoryCreate, CategoryUpdate
from api.app.services.image_service import delete_storage_asset
from api.app.utils.slugify import slugify


def list_categories(
    db: Session,
    *,
    active_only: bool = True,
    published_count_only: bool = True,
) -> list[dict]:
    """List categories with aggregated product counts."""
    count_condition = (
        and_(Product.category_id == Category.id, Product.is_published.is_(True))
        if published_count_only
        else (Product.category_id == Category.id)
    )

    stmt = (
        select(Category, func.count(Product.id).label("product_count"))
        .outerjoin(Product, count_condition)
        .group_by(Category.id)
        .order_by(Category.display_order.asc(), Category.id.asc())
    )
    if active_only:
        stmt = stmt.where(Category.is_active.is_(True))

    rows = db.execute(stmt).all()
    results = []
    for category, count in rows:
        results.append(
            {
                "id": category.id,
                "name": category.name,
                "slug": category.slug,
                "description": category.description,
                "image_url": category.image_url,
                "image_public_id": category.image_public_id,
                "display_order": category.display_order,
                "show_on_homepage": category.show_on_homepage,
                "is_active": category.is_active,
                "product_count": int(count or 0),
                "created_at": category.created_at,
                "updated_at": category.updated_at,
            }
        )
    return results


def get_category_or_404(
    db: Session,
    category_id: int,
    *,
    active_only: bool = False,
    published_count_only: bool = True,
) -> dict:
    """Fetch a single category with product count or raise 404."""
    count_condition = (
        and_(Product.category_id == Category.id, Product.is_published.is_(True))
        if published_count_only
        else (Product.category_id == Category.id)
    )
    stmt = (
        select(Category, func.count(Product.id).label("product_count"))
        .outerjoin(Product, count_condition)
        .where(Category.id == category_id)
        .group_by(Category.id)
    )
    if active_only:
        stmt = stmt.where(Category.is_active.is_(True))

    row = db.execute(stmt).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found.",
        )
    category, count = row
    return {
        "id": category.id,
        "name": category.name,
        "slug": category.slug,
        "description": category.description,
        "image_url": category.image_url,
        "image_public_id": category.image_public_id,
        "display_order": category.display_order,
        "show_on_homepage": category.show_on_homepage,
        "is_active": category.is_active,
        "product_count": int(count or 0),
        "created_at": category.created_at,
        "updated_at": category.updated_at,
    }


def create_category(db: Session, payload: CategoryCreate) -> dict:
    """Create a new jewellery category."""
    clean_name = payload.name.strip()
    slug = slugify(clean_name)

    existing = db.scalar(
        select(Category).where((Category.name == clean_name) | (Category.slug == slug))
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Category '{clean_name}' already exists.",
        )

    category = Category(
        name=clean_name,
        slug=slug,
        description=payload.description.strip() if payload.description else None,
        image_url=payload.image_url.strip() if payload.image_url else None,
        image_public_id=payload.image_public_id.strip() if payload.image_public_id else None,
        display_order=payload.display_order,
        show_on_homepage=payload.show_on_homepage,
        is_active=payload.is_active,
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    return get_category_or_404(db, category.id, published_count_only=False)


def update_category(db: Session, category_id: int, payload: CategoryUpdate) -> dict:
    """Update an existing category and clean up replaced Cloudinary assets."""
    category = db.get(Category, category_id)
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found.",
        )

    old_public_id = category.image_public_id
    data = payload.model_dump(exclude_unset=True)

    if "name" in data and data["name"] is not None:
        clean_name = data["name"].strip()
        new_slug = slugify(clean_name)
        conflict = db.scalar(
            select(Category).where(
                Category.id != category_id,
                (Category.name == clean_name) | (Category.slug == new_slug),
            )
        )
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Category '{clean_name}' already exists.",
            )
        category.name = clean_name
        category.slug = new_slug

    if "description" in data:
        category.description = data["description"].strip() if data["description"] else None
    if "image_url" in data:
        category.image_url = data["image_url"].strip() if data["image_url"] else None
    if "image_public_id" in data:
        category.image_public_id = (
            data["image_public_id"].strip() if data["image_public_id"] else None
        )
    if "display_order" in data and data["display_order"] is not None:
        category.display_order = data["display_order"]
    if "show_on_homepage" in data and data["show_on_homepage"] is not None:
        category.show_on_homepage = data["show_on_homepage"]
    if "is_active" in data and data["is_active"] is not None:
        category.is_active = data["is_active"]

    db.commit()
    if (
        "image_public_id" in data
        and old_public_id
        and old_public_id != category.image_public_id
    ):
        delete_storage_asset(old_public_id)

    return get_category_or_404(db, category.id, published_count_only=False)


def delete_category(db: Session, category_id: int) -> None:
    """Delete a category along with its assigned products and storage assets."""
    category = db.get(Category, category_id)
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found.",
        )

    products = (
        db.scalars(
            select(Product)
            .options(joinedload(Product.images))
            .where(Product.category_id == category_id)
        )
        .unique()
        .all()
    )

    public_ids: list[str] = []
    if category.image_public_id:
        public_ids.append(category.image_public_id)

    for prod in products:
        for img in prod.images:
            if img.public_id:
                public_ids.append(img.public_id)
        db.delete(prod)

    db.flush()
    db.delete(category)
    db.commit()

    for pid in public_ids:
        delete_storage_asset(pid)
