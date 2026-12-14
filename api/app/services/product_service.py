"""Product CRUD, filtering, sorting, pagination, and image ordering service."""

from math import ceil
import secrets

from fastapi import HTTPException, status
from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.orm import Session, joinedload

from api.app.models.category import Category
from api.app.models.product import Product, ProductImage
from api.app.schemas.product import (
    ProductAdminResponse,
    ProductCategorySummary,
    ProductCreate,
    ProductImageInput,
    ProductImageResponse,
    ProductPublicImageResponse,
    ProductPublicResponse,
    ProductUpdate,
    ReorderImagesRequest,
    infer_media_type,
)
from api.app.services.image_service import delete_storage_asset


def serialize_public_product(product: Product) -> ProductPublicResponse:
    """Serialize a product for public storefront, stripping price if hidden."""
    visible_price = (
        float(product.price)
        if product.show_price and product.price is not None
        else None
    )
    return ProductPublicResponse(
        id=product.id,
        product_code=product.product_code,
        name=product.name,
        description=product.description,
        category_id=product.category_id,
        category=ProductCategorySummary.model_validate(product.category),
        gold_purity=product.gold_purity,
        weight=float(product.weight),
        price=visible_price,
        show_price=product.show_price,
        availability=product.availability,
        is_featured=product.is_featured,
        is_new_arrival=product.is_new_arrival,
        is_published=product.is_published,
        images=[
            ProductPublicImageResponse.model_validate(img)
            for img in sorted(
                product.images, key=lambda i: (not i.is_primary, i.display_order, i.id)
            )
        ],
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


def serialize_admin_product(product: Product) -> ProductAdminResponse:
    """Serialize a product for authenticated admin views including hidden price."""
    return ProductAdminResponse(
        id=product.id,
        product_code=product.product_code,
        name=product.name,
        description=product.description,
        category_id=product.category_id,
        category=ProductCategorySummary.model_validate(product.category),
        gold_purity=product.gold_purity,
        weight=float(product.weight),
        price=float(product.price) if product.price is not None else None,
        show_price=product.show_price,
        availability=product.availability,
        is_featured=product.is_featured,
        is_new_arrival=product.is_new_arrival,
        is_published=product.is_published,
        images=[
            ProductImageResponse.model_validate(img)
            for img in sorted(product.images, key=lambda i: (i.display_order, i.id))
        ],
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


def _apply_product_filters(
    stmt,
    *,
    public_only: bool,
    search: str | None = None,
    category: str | None = None,
    category_id: int | None = None,
    ids: list[int] | None = None,
    purity: str | None = None,
    featured: bool | None = None,
    new_arrival: bool | None = None,
    availability: str | None = None,
    is_published: bool | None = None,
):
    if public_only:
        stmt = stmt.where(
            Product.is_published.is_(True),
            Category.is_active.is_(True),
        )
    elif is_published is not None:
        stmt = stmt.where(Product.is_published.is_(is_published))

    if ids:
        stmt = stmt.where(Product.id.in_(ids))

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Product.name.ilike(pattern),
                Product.product_code.ilike(pattern),
            )
        )

    if category_id is not None:
        stmt = stmt.where(Product.category_id == category_id)
    elif category and category.strip():
        cat_clean = category.strip()
        if cat_clean.isdigit():
            stmt = stmt.where(Product.category_id == int(cat_clean))
        else:
            stmt = stmt.where(
                or_(
                    func.lower(Category.slug) == cat_clean.lower(),
                    func.lower(Category.name) == cat_clean.lower(),
                )
            )

    if purity and purity.strip() and purity.strip().upper() != "ALL":
        stmt = stmt.where(Product.gold_purity == purity.strip().upper())

    if featured is not None:
        stmt = stmt.where(Product.is_featured.is_(featured))

    if new_arrival is not None:
        stmt = stmt.where(Product.is_new_arrival.is_(new_arrival))

    if availability and availability.strip():
        stmt = stmt.where(Product.availability == availability.strip().lower())

    return stmt


def list_products(
    db: Session,
    *,
    public_only: bool = True,
    search: str | None = None,
    category: str | None = None,
    category_id: int | None = None,
    ids: list[int] | None = None,
    purity: str | None = None,
    featured: bool | None = None,
    new_arrival: bool | None = None,
    availability: str | None = None,
    is_published: bool | None = None,
    sort: str = "latest",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    """List products with filtering, privacy-safe price sorting, and pagination."""
    base = select(Product).join(Category, Product.category_id == Category.id)
    filtered = _apply_product_filters(
        base,
        public_only=public_only,
        search=search,
        category=category,
        category_id=category_id,
        ids=ids,
        purity=purity,
        featured=featured,
        new_arrival=new_arrival,
        availability=availability,
        is_published=is_published,
    )

    count_stmt = select(func.count()).select_from(filtered.subquery())
    total = int(db.scalar(count_stmt) or 0)
    total_pages = max(1, ceil(total / page_size)) if total > 0 else 1

    # Only sort by price when show_price is enabled (on public endpoints) so
    # hidden prices cannot be inferred from sort ordering.
    public_price_expr = case(
        (and_(Product.show_price.is_(True), Product.price.is_not(None)), Product.price),
        else_=None,
    )
    sort_price_expr = public_price_expr if public_only else Product.price

    if sort == "price_asc":
        order_clauses = [
            sort_price_expr.asc().nullslast(),
            Product.created_at.desc(),
            Product.id.desc(),
        ]
    elif sort == "price_desc":
        order_clauses = [
            sort_price_expr.desc().nullslast(),
            Product.created_at.desc(),
            Product.id.desc(),
        ]
    elif sort == "oldest":
        order_clauses = [Product.created_at.asc(), Product.id.asc()]
    else:
        order_clauses = [Product.created_at.desc(), Product.id.desc()]

    items_stmt = (
        filtered.options(joinedload(Product.category), joinedload(Product.images))
        .order_by(*order_clauses)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    products = db.scalars(items_stmt).unique().all()

    if ids:
        order_index = {pid: idx for idx, pid in enumerate(ids)}
        products = sorted(products, key=lambda p: order_index.get(p.id, len(ids)))

    serializer = serialize_public_product if public_only else serialize_admin_product
    return {
        "items": [serializer(p) for p in products],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": total_pages,
        },
    }


def get_product_or_404(
    db: Session,
    product_id: int,
    *,
    public_only: bool = True,
) -> Product:
    """Fetch product with category and images or raise 404."""
    stmt = (
        select(Product)
        .join(Category, Product.category_id == Category.id)
        .options(joinedload(Product.category), joinedload(Product.images))
        .where(Product.id == product_id)
    )
    if public_only:
        stmt = stmt.where(Product.is_published.is_(True), Category.is_active.is_(True))

    product = db.scalars(stmt).unique().first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )
    return product


def _sync_product_images(
    db: Session,
    product: Product,
    image_inputs: list[ProductImageInput],
) -> list[str]:
    """Replace or reorder product images cleanly, returning removed public_ids."""
    removed_public_ids: list[str] = []
    incoming_ids = {img.id for img in image_inputs if img.id is not None}

    for existing in list(product.images):
        if existing.id not in incoming_ids:
            if existing.public_id:
                removed_public_ids.append(existing.public_id)
            db.delete(existing)
            product.images.remove(existing)

    existing_by_id = {img.id: img for img in product.images}

    # Normalize exactly one primary image if any images exist
    has_primary = any(img.is_primary for img in image_inputs)

    for idx, img_in in enumerate(image_inputs):
        is_primary = img_in.is_primary if has_primary else (idx == 0)
        resolved_media_type = infer_media_type(img_in.image_url, img_in.media_type)
        if img_in.id and img_in.id in existing_by_id:
            existing_img = existing_by_id[img_in.id]
            existing_img.image_url = img_in.image_url
            existing_img.public_id = img_in.public_id
            existing_img.media_type = resolved_media_type
            existing_img.is_primary = is_primary
            existing_img.display_order = idx
        else:
            new_img = ProductImage(
                product_id=product.id,
                image_url=img_in.image_url,
                public_id=img_in.public_id,
                media_type=resolved_media_type,
                is_primary=is_primary,
                display_order=idx,
            )
            db.add(new_img)

    # Guard against multiple primary flags if user sent two True flags
    if has_primary:
        primary_seen = False
        for idx, img_in in enumerate(image_inputs):
            if img_in.is_primary:
                if primary_seen:
                    if img_in.id and img_in.id in existing_by_id:
                        existing_by_id[img_in.id].is_primary = False
                else:
                    primary_seen = True

    return removed_public_ids


def _generate_unique_product_code(db: Session) -> str:
    """Generate a unique fallback product code when none is supplied."""
    for _ in range(10):
        candidate = f"EJ-{secrets.token_hex(3).upper()}"
        exists = db.scalar(select(Product.id).where(Product.product_code == candidate))
        if not exists:
            return candidate
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Could not generate a unique product code.",
    )


def create_product(db: Session, payload: ProductCreate) -> ProductAdminResponse:
    """Create a new jewellery product with optional images."""
    category = db.get(Category, payload.category_id)
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected category does not exist.",
        )

    code = payload.product_code or _generate_unique_product_code(db)
    existing_code = db.scalar(
        select(Product).where(Product.product_code == code)
    )
    if existing_code:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Product code '{code}' already exists.",
        )

    product = Product(
        product_code=code,
        name=payload.name,
        description=payload.description.strip() if payload.description else None,
        category_id=payload.category_id,
        gold_purity=payload.gold_purity,
        weight=payload.weight,
        price=payload.price,
        show_price=payload.show_price,
        availability=payload.availability,
        is_featured=payload.is_featured,
        is_new_arrival=payload.is_new_arrival,
        is_published=payload.is_published,
    )
    db.add(product)
    db.flush()

    if payload.images:
        has_primary = any(img.is_primary for img in payload.images)
        primary_assigned = False
        for idx, img in enumerate(payload.images):
            make_primary = False
            if has_primary and img.is_primary and not primary_assigned:
                make_primary = True
                primary_assigned = True
            elif not has_primary and idx == 0:
                make_primary = True
            db.add(
                ProductImage(
                    product_id=product.id,
                    image_url=img.image_url,
                    public_id=img.public_id,
                    media_type=infer_media_type(img.image_url, img.media_type),
                    is_primary=make_primary,
                    display_order=idx,
                )
            )

    db.commit()
    created = get_product_or_404(db, product.id, public_only=False)
    return serialize_admin_product(created)


def update_product(
    db: Session,
    product_id: int,
    payload: ProductUpdate,
) -> ProductAdminResponse:
    """Update product fields and optionally sync/reorder product images."""
    product = get_product_or_404(db, product_id, public_only=False)
    data = payload.model_dump(exclude_unset=True)

    if "category_id" in data and data["category_id"] is not None:
        cat = db.get(Category, data["category_id"])
        if not cat:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected category does not exist.",
            )
        product.category_id = data["category_id"]

    if "product_code" in data and data["product_code"] is not None:
        conflict = db.scalar(
            select(Product).where(
                Product.id != product_id,
                Product.product_code == data["product_code"],
            )
        )
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Product code '{data['product_code']}' already exists.",
            )
        product.product_code = data["product_code"]

    for field in (
        "name",
        "gold_purity",
        "weight",
        "price",
        "show_price",
        "availability",
        "is_featured",
        "is_new_arrival",
        "is_published",
    ):
        if field in data and data[field] is not None:
            setattr(product, field, data[field])

    if "price" in data and data["price"] is None:
        product.price = None

    if "description" in data:
        product.description = data["description"].strip() if data["description"] else None

    removed_public_ids: list[str] = []
    if payload.images is not None:
        removed_public_ids = _sync_product_images(db, product, payload.images)

    db.commit()
    for pid in removed_public_ids:
        delete_storage_asset(pid)

    updated = get_product_or_404(db, product_id, public_only=False)
    return serialize_admin_product(updated)


def delete_product(db: Session, product_id: int) -> None:
    """Delete a product permanently and remove its images from storage."""
    product = get_product_or_404(db, product_id, public_only=False)
    public_ids = [img.public_id for img in product.images if img.public_id]

    db.delete(product)
    db.commit()

    for pid in public_ids:
        delete_storage_asset(pid)


def delete_product_image(db: Session, image_id: int) -> None:
    """Delete a single product image and promote another primary if needed."""
    image = db.get(ProductImage, image_id)
    if not image:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product image not found.",
        )

    product_id = image.product_id
    was_primary = image.is_primary
    public_id = image.public_id

    db.delete(image)
    db.flush()

    if was_primary:
        replacement = db.scalars(
            select(ProductImage)
            .where(ProductImage.product_id == product_id)
            .order_by(ProductImage.display_order.asc(), ProductImage.id.asc())
        ).first()
        if replacement:
            replacement.is_primary = True

    db.commit()
    delete_storage_asset(public_id)


def reorder_product_images(
    db: Session,
    product_id: int,
    payload: ReorderImagesRequest,
) -> ProductAdminResponse:
    """Update image display ordering and primary image selection."""
    product = get_product_or_404(db, product_id, public_only=False)
    image_map = {img.id: img for img in product.images}

    for order_idx, img_id in enumerate(payload.image_ids):
        if img_id not in image_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Image {img_id} does not belong to product {product_id}.",
            )
        image_map[img_id].display_order = order_idx

    if payload.primary_image_id is not None:
        if payload.primary_image_id not in image_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Primary image must belong to this product.",
            )
        for img in product.images:
            img.is_primary = img.id == payload.primary_image_id

    db.commit()
    updated = get_product_or_404(db, product_id, public_only=False)
    return serialize_admin_product(updated)
