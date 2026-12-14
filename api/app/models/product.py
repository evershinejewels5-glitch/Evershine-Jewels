"""Product and ProductImage ORM models."""

from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Product(Base):
    """Gold jewellery product record."""

    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint(
            "availability IN ('available', 'unavailable')",
            name="ck_products_availability",
        ),
        CheckConstraint(
            "gold_purity IN ('18K', '22K', '24K')",
            name="ck_products_gold_purity",
        ),
        CheckConstraint("weight > 0", name="ck_products_weight_positive"),
        CheckConstraint("price IS NULL OR price >= 0", name="ck_products_price_non_negative"),
        Index("ix_products_catalog_filter", "is_published", "category_id", "gold_purity"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_code: Mapped[str] = mapped_column(
        String(64), nullable=False, unique=True, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    gold_purity: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    weight: Mapped[Decimal] = mapped_column(Numeric(10, 3), nullable=False)
    price: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    show_price: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    availability: Mapped[str] = mapped_column(
        String(20), nullable=False, default="available", index=True
    )
    is_featured: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    is_new_arrival: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, index=True
    )
    is_published: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    category: Mapped["Category"] = relationship("Category", back_populates="products")  # noqa: F821
    images: Mapped[list["ProductImage"]] = relationship(
        "ProductImage",
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="ProductImage.display_order.asc(), ProductImage.id.asc()",
    )


class ProductImage(Base):
    """Product gallery image or video stored in S3 object storage (or sample asset)."""

    __tablename__ = "product_images"
    __table_args__ = (
        Index("ix_product_images_product_order", "product_id", "display_order"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    image_url: Mapped[str] = mapped_column(String(1024), nullable=False)
    public_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    media_type: Mapped[str] = mapped_column(String(16), nullable=False, default="image")
    is_primary: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    product: Mapped["Product"] = relationship("Product", back_populates="images")
