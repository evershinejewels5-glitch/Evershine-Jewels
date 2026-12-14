"""Website settings singleton service."""

from datetime import datetime
from sqlalchemy.orm import Session

from api.app.models.settings import WebsiteSettings
from api.app.schemas.settings import WebsiteSettingsUpdate
from api.app.services.image_service import delete_storage_asset

_REQUIRED_TEXT_FIELDS = frozenset(
    {"business_name", "homepage_banner_title", "homepage_banner_description"}
)
_ASSET_PUBLIC_ID_FIELDS = (
    "logo_public_id",
    "footer_logo_public_id",
    "favicon_public_id",
    "homepage_banner_public_id",
    "social_share_image_public_id",
)
_HOURS_COMPONENT_FIELDS = ("opening_time", "closing_time", "working_days", "weekly_holiday")


def _format_time_display(raw: str | None) -> str:
    """Format HH:MM 24h strings to readable 12h clock when applicable."""
    if not raw or not raw.strip():
        return ""
    val = raw.strip()
    if len(val) == 5 and ":" in val and val.replace(":", "").isdigit():
        try:
            parsed = datetime.strptime(val, "%H:%M")
            return parsed.strftime("%I:%M %p").lstrip("0")
        except ValueError:
            return val
    return val


def build_business_hours_summary(
    *,
    working_days: str | None,
    opening_time: str | None,
    closing_time: str | None,
    weekly_holiday: str | None,
) -> str:
    """Build a human-readable operating hours string from structured time fields."""
    days = (working_days or "").strip()
    open_disp = _format_time_display(opening_time)
    close_disp = _format_time_display(closing_time)
    holiday = (weekly_holiday or "").strip()

    time_range = " - ".join(part for part in (open_disp, close_disp) if part)
    base = ": ".join(part for part in (days, time_range) if part)
    if holiday and holiday.lower() != "none":
        return f"{base} (Closed {holiday})".strip() if base else f"Closed {holiday}"
    return base


def get_or_init_settings(db: Session) -> WebsiteSettings:
    """Return singleton website settings row, initializing defaults if absent."""
    row = db.get(WebsiteSettings, 1)
    if not row:
        row = WebsiteSettings(
            id=1,
            business_name="EVERSHINE JEWELS",
            tagline="Fine Gold Jewellery",
            established_year="2020",
            logo_url="/images/evershine-logo.png",
            favicon_url="/images/evershine-logo.png",
            primary_color="#C6A15B",
            secondary_color="#E5D2A5",
            homepage_banner_title="Elegance That Lasts Forever",
            homepage_banner_description=(
                "Discover timeless gold jewellery crafted to make every moment special."
            ),
            homepage_banner_image_url="/images/samples/hero-banner.jpg",
            homepage_banner_button_text="Explore Collection",
            homepage_banner_button_link="/collections",
            promo_section_title="Looking for Custom Weights or Today's Gold Quotation?",
            promo_section_description=(
                "Connect directly with our showroom team on WhatsApp for design close-ups, "
                "pricing details, and personalised bridal appointments."
            ),
            about_title="Crafted in Pure Gold, Inspired by Heritage",
            about_story=(
                "EVERSHINE JEWELS brings together time-honoured Indian gold craftsmanship "
                "and modern minimal design, offering personal service for every occasion."
            ),
            website_title="EVERSHINE JEWELS | Timeless Gold Jewellery",
            meta_description=(
                "Discover timeless gold jewellery crafted to make every moment special. "
                "Explore curated necklaces, earrings, bangles, rings, chains, and pendants "
                "at EVERSHINE JEWELS."
            ),
            search_engine_indexing=True,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def update_settings(db: Session, payload: WebsiteSettingsUpdate) -> WebsiteSettings:
    """Update only submitted settings fields and clean up replaced storage assets."""
    row = get_or_init_settings(db)
    old_public_ids = {field: getattr(row, field) for field in _ASSET_PUBLIC_ID_FIELDS}

    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        if isinstance(value, str):
            cleaned = value.strip()
            if key in _REQUIRED_TEXT_FIELDS and not cleaned:
                continue
            setattr(row, key, cleaned)
        else:
            setattr(row, key, value)

    if (
        any(field in data for field in _HOURS_COMPONENT_FIELDS)
        and "business_hours" not in data
    ):
        computed_hours = build_business_hours_summary(
            working_days=row.working_days,
            opening_time=row.opening_time,
            closing_time=row.closing_time,
            weekly_holiday=row.weekly_holiday,
        )
        if computed_hours:
            row.business_hours = computed_hours

    db.commit()
    db.refresh(row)

    for field in _ASSET_PUBLIC_ID_FIELDS:
        old_pid = old_public_ids.get(field)
        new_pid = getattr(row, field)
        if field in data and old_pid and old_pid != new_pid:
            delete_storage_asset(old_pid)

    return row
