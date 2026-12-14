"""Website settings ORM model."""

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from api.app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class WebsiteSettings(Base):
    """Singleton configuration row storing EVERSHINE JEWELS storefront settings."""

    __tablename__ = "website_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)

    # 1. General Information & Brand Identity
    business_name: Mapped[str] = mapped_column(
        String(160), nullable=False, default="EVERSHINE JEWELS"
    )
    tagline: Mapped[str | None] = mapped_column(
        String(255), nullable=True, default="Fine Gold Jewellery"
    )
    established_year: Mapped[str | None] = mapped_column(String(16), nullable=True)
    about_title: Mapped[str | None] = mapped_column(
        String(255), nullable=True, default="Crafted in Pure Gold, Inspired by Heritage"
    )
    about_story: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Branding Assets (Header Logo, Footer Logo, Favicon)
    logo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    logo_public_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    footer_logo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    footer_logo_public_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    favicon_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    favicon_public_id: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # 2. Contact & WhatsApp
    whatsapp_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    contact_number: Mapped[str | None] = mapped_column(String(48), nullable=True)
    alternate_contact_number: Mapped[str | None] = mapped_column(String(48), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    whatsapp_message_template: Mapped[str | None] = mapped_column(Text, nullable=True)

    # 3. Business Location & Hours
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    city: Mapped[str | None] = mapped_column(String(120), nullable=True)
    state: Mapped[str | None] = mapped_column(String(120), nullable=True)
    pin_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    google_maps_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    opening_time: Mapped[str | None] = mapped_column(String(32), nullable=True)
    closing_time: Mapped[str | None] = mapped_column(String(32), nullable=True)
    working_days: Mapped[str | None] = mapped_column(String(120), nullable=True)
    weekly_holiday: Mapped[str | None] = mapped_column(String(64), nullable=True)
    business_hours: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # 4. Appearance & Theme Colors
    primary_color: Mapped[str] = mapped_column(
        String(16), nullable=False, default="#C6A15B"
    )
    secondary_color: Mapped[str] = mapped_column(
        String(16), nullable=False, default="#E5D2A5"
    )

    # 5. Homepage & Banners
    homepage_banner_title: Mapped[str] = mapped_column(
        String(255), nullable=False, default="Elegance That Lasts Forever"
    )
    homepage_banner_description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="",
    )
    homepage_banner_image_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    homepage_banner_public_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    homepage_banner_button_text: Mapped[str | None] = mapped_column(
        String(100), nullable=True, default="Explore Collection"
    )
    homepage_banner_button_link: Mapped[str | None] = mapped_column(
        String(512), nullable=True, default="/collections"
    )
    featured_product_ids: Mapped[list[int] | None] = mapped_column(
        JSON, nullable=True, default=list
    )
    featured_category_ids: Mapped[list[int] | None] = mapped_column(
        JSON, nullable=True, default=list
    )
    promo_section_title: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        default="Looking for Custom Weights or Today’s Gold Quotation?",
    )
    promo_section_description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
        default=(
            "Connect directly with our showroom team on WhatsApp for design close-ups, "
            "pricing details, and personalised bridal appointments."
        ),
    )

    # 6. Social Media
    instagram_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    facebook_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    youtube_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    pinterest_url: Mapped[str | None] = mapped_column(String(512), nullable=True)

    # 7. SEO Settings
    website_title: Mapped[str | None] = mapped_column(
        String(160), nullable=True, default="EVERSHINE JEWELS | Timeless Gold Jewellery"
    )
    meta_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    meta_keywords: Mapped[str | None] = mapped_column(String(500), nullable=True)
    social_share_image_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    social_share_image_public_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    search_engine_indexing: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )
