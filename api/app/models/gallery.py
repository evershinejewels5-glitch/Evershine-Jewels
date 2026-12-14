"""Gallery media ORM model."""

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class GalleryItem(Base):
    """Storefront gallery image or video uploaded by admin."""

    __tablename__ = "gallery_items"
    __table_args__ = (
        Index("ix_gallery_items_active_order", "is_active", "display_order"),
        Index(
            "ix_gallery_items_public_visibility",
            "publishing_status",
            "show_on_website",
            "display_order",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str | None] = mapped_column(String(160), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    media_url: Mapped[str] = mapped_column(String(1024), nullable=False)
    public_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    thumbnail_public_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    media_type: Mapped[str] = mapped_column(String(16), nullable=False, default="image")
    gallery_category: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_featured: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    show_on_website: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    publishing_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="published", index=True
    )
    linked_product_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("products.id", ondelete="SET NULL"), nullable=True, index=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    linked_product: Mapped["Product | None"] = relationship("Product")  # noqa: F821
