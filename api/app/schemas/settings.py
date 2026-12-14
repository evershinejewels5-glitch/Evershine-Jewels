"""Website settings Pydantic schemas."""

from datetime import datetime
import re
from urllib.parse import urlparse

from pydantic import BaseModel, Field, TypeAdapter, field_validator

_EMAIL_ADAPTER = TypeAdapter(str)
_HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
_BASIC_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _validate_optional_http_url(value: str | None, field_label: str) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return ""
    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError(f"{field_label} must be a valid URL starting with http:// or https://.")
    return cleaned


def _validate_optional_link_or_path(value: str | None, field_label: str) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return ""
    if cleaned.startswith("/"):
        return cleaned
    return _validate_optional_http_url(cleaned, field_label)


class WebsiteSettingsResponse(BaseModel):
    id: int
    business_name: str
    tagline: str | None = None
    established_year: str | None = None
    about_title: str | None = None
    about_story: str | None = None

    logo_url: str | None = None
    logo_public_id: str | None = None
    footer_logo_url: str | None = None
    footer_logo_public_id: str | None = None
    favicon_url: str | None = None
    favicon_public_id: str | None = None

    whatsapp_number: str | None = None
    contact_number: str | None = None
    alternate_contact_number: str | None = None
    email: str | None = None
    whatsapp_message_template: str | None = None

    address: str | None = None
    city: str | None = None
    state: str | None = None
    pin_code: str | None = None
    google_maps_url: str | None = None
    opening_time: str | None = None
    closing_time: str | None = None
    working_days: str | None = None
    weekly_holiday: str | None = None
    business_hours: str | None = None

    primary_color: str = "#C6A15B"
    secondary_color: str = "#E5D2A5"

    homepage_banner_title: str
    homepage_banner_description: str
    homepage_banner_image_url: str | None = None
    homepage_banner_public_id: str | None = None
    homepage_banner_button_text: str | None = None
    homepage_banner_button_link: str | None = None
    featured_product_ids: list[int] = Field(default_factory=list)
    featured_category_ids: list[int] = Field(default_factory=list)
    promo_section_title: str | None = None
    promo_section_description: str | None = None

    instagram_url: str | None = None
    facebook_url: str | None = None
    youtube_url: str | None = None
    pinterest_url: str | None = None

    website_title: str | None = None
    meta_description: str | None = None
    meta_keywords: str | None = None
    social_share_image_url: str | None = None
    social_share_image_public_id: str | None = None
    search_engine_indexing: bool = True

    updated_at: datetime

    model_config = {"from_attributes": True}

    @field_validator("featured_product_ids", "featured_category_ids", mode="before")
    @classmethod
    def _coerce_id_lists(cls, v):
        if not v:
            return []
        return [int(item) for item in v if isinstance(item, int) or str(item).isdigit()]

    @field_validator("primary_color", mode="before")
    @classmethod
    def _default_primary_color(cls, v):
        return v or "#C6A15B"

    @field_validator("secondary_color", mode="before")
    @classmethod
    def _default_secondary_color(cls, v):
        return v or "#E5D2A5"


class WebsiteSettingsUpdate(BaseModel):
    business_name: str | None = Field(default=None, min_length=2, max_length=160)
    tagline: str | None = Field(default=None, max_length=255)
    established_year: str | None = Field(default=None, max_length=16)
    about_title: str | None = Field(default=None, max_length=255)
    about_story: str | None = Field(default=None, max_length=8000)

    logo_url: str | None = Field(default=None, max_length=1024)
    logo_public_id: str | None = Field(default=None, max_length=255)
    footer_logo_url: str | None = Field(default=None, max_length=1024)
    footer_logo_public_id: str | None = Field(default=None, max_length=255)
    favicon_url: str | None = Field(default=None, max_length=1024)
    favicon_public_id: str | None = Field(default=None, max_length=255)

    whatsapp_number: str | None = Field(default=None, max_length=32)
    contact_number: str | None = Field(default=None, max_length=48)
    alternate_contact_number: str | None = Field(default=None, max_length=48)
    email: str | None = Field(default=None, max_length=255)
    whatsapp_message_template: str | None = Field(default=None, max_length=2000)

    address: str | None = Field(default=None, max_length=1000)
    city: str | None = Field(default=None, max_length=120)
    state: str | None = Field(default=None, max_length=120)
    pin_code: str | None = Field(default=None, max_length=20)
    google_maps_url: str | None = Field(default=None, max_length=1024)
    opening_time: str | None = Field(default=None, max_length=32)
    closing_time: str | None = Field(default=None, max_length=32)
    working_days: str | None = Field(default=None, max_length=120)
    weekly_holiday: str | None = Field(default=None, max_length=64)
    business_hours: str | None = Field(default=None, max_length=255)

    primary_color: str | None = Field(default=None, max_length=16)
    secondary_color: str | None = Field(default=None, max_length=16)

    homepage_banner_title: str | None = Field(default=None, min_length=2, max_length=255)
    homepage_banner_description: str | None = Field(default=None, min_length=2, max_length=2000)
    homepage_banner_image_url: str | None = Field(default=None, max_length=1024)
    homepage_banner_public_id: str | None = Field(default=None, max_length=255)
    homepage_banner_button_text: str | None = Field(default=None, max_length=100)
    homepage_banner_button_link: str | None = Field(default=None, max_length=512)
    featured_product_ids: list[int] | None = None
    featured_category_ids: list[int] | None = None
    promo_section_title: str | None = Field(default=None, max_length=255)
    promo_section_description: str | None = Field(default=None, max_length=2000)

    instagram_url: str | None = Field(default=None, max_length=512)
    facebook_url: str | None = Field(default=None, max_length=512)
    youtube_url: str | None = Field(default=None, max_length=512)
    pinterest_url: str | None = Field(default=None, max_length=512)

    website_title: str | None = Field(default=None, max_length=160)
    meta_description: str | None = Field(default=None, max_length=1000)
    meta_keywords: str | None = Field(default=None, max_length=500)
    social_share_image_url: str | None = Field(default=None, max_length=1024)
    social_share_image_public_id: str | None = Field(default=None, max_length=255)
    search_engine_indexing: bool | None = None

    @field_validator("email")
    @classmethod
    def _validate_email(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return ""
        if not _BASIC_EMAIL_RE.match(cleaned):
            raise ValueError("Business email must be a valid email address.")
        return cleaned

    @field_validator("primary_color", "secondary_color")
    @classmethod
    def _validate_hex_color(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Theme color cannot be blank; provide a 6-digit hex code like #C6A15B.")
        if not _HEX_RE.match(cleaned):
            raise ValueError("Color must be a valid 6-digit hex value (e.g. #C6A15B).")
        return cleaned.upper()

    @field_validator("established_year")
    @classmethod
    def _validate_year(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return ""
        if not re.fullmatch(r"\d{4}", cleaned):
            raise ValueError("Established year must be a 4-digit year (e.g. 2020).")
        return cleaned

    @field_validator("instagram_url")
    @classmethod
    def _val_instagram(cls, v):
        return _validate_optional_http_url(v, "Instagram URL")

    @field_validator("facebook_url")
    @classmethod
    def _val_facebook(cls, v):
        return _validate_optional_http_url(v, "Facebook URL")

    @field_validator("youtube_url")
    @classmethod
    def _val_youtube(cls, v):
        return _validate_optional_http_url(v, "YouTube URL")

    @field_validator("pinterest_url")
    @classmethod
    def _val_pinterest(cls, v):
        return _validate_optional_http_url(v, "Pinterest URL")

    @field_validator("google_maps_url")
    @classmethod
    def _val_maps(cls, v):
        return _validate_optional_http_url(v, "Google Maps URL")

    @field_validator("homepage_banner_button_link")
    @classmethod
    def _val_banner_link(cls, v):
        return _validate_optional_link_or_path(v, "Banner button link")

    @field_validator("featured_product_ids", "featured_category_ids")
    @classmethod
    def _dedupe_ids(cls, v: list[int] | None) -> list[int] | None:
        if v is None:
            return None
        seen: list[int] = []
        for item in v:
            if item > 0 and item not in seen:
                seen.append(item)
        return seen
