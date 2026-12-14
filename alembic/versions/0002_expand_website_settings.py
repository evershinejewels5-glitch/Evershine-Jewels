"""Expand website_settings for full admin configuration tabs.

Revision ID: 0002_expand_website_settings
Revises: 0001_initial_schema
Create Date: 2026-12-11 08:20:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0002_expand_website_settings"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "website_settings",
        sa.Column(
            "tagline",
            sa.String(length=255),
            nullable=True,
            server_default="Fine Gold Jewellery",
        ),
    )
    op.add_column(
        "website_settings",
        sa.Column("established_year", sa.String(length=16), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("footer_logo_url", sa.String(length=1024), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("footer_logo_public_id", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("favicon_url", sa.String(length=1024), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("favicon_public_id", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("alternate_contact_number", sa.String(length=48), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("email", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("whatsapp_message_template", sa.Text(), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("city", sa.String(length=120), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("state", sa.String(length=120), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("pin_code", sa.String(length=20), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("opening_time", sa.String(length=32), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("closing_time", sa.String(length=32), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("working_days", sa.String(length=120), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("weekly_holiday", sa.String(length=64), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column(
            "primary_color",
            sa.String(length=16),
            nullable=False,
            server_default="#C6A15B",
        ),
    )
    op.add_column(
        "website_settings",
        sa.Column(
            "secondary_color",
            sa.String(length=16),
            nullable=False,
            server_default="#E5D2A5",
        ),
    )
    op.add_column(
        "website_settings",
        sa.Column(
            "homepage_banner_button_text",
            sa.String(length=100),
            nullable=True,
            server_default="Explore Collection",
        ),
    )
    op.add_column(
        "website_settings",
        sa.Column(
            "homepage_banner_button_link",
            sa.String(length=512),
            nullable=True,
            server_default="/collections",
        ),
    )
    op.add_column(
        "website_settings",
        sa.Column("featured_product_ids", sa.JSON(), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("featured_category_ids", sa.JSON(), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("promo_section_title", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("promo_section_description", sa.Text(), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("youtube_url", sa.String(length=512), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("pinterest_url", sa.String(length=512), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("website_title", sa.String(length=160), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("meta_description", sa.Text(), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("meta_keywords", sa.String(length=500), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("social_share_image_url", sa.String(length=1024), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column("social_share_image_public_id", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "website_settings",
        sa.Column(
            "search_engine_indexing",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("true"),
        ),
    )


def downgrade() -> None:
    for col in (
        "search_engine_indexing",
        "social_share_image_public_id",
        "social_share_image_url",
        "meta_keywords",
        "meta_description",
        "website_title",
        "pinterest_url",
        "youtube_url",
        "promo_section_description",
        "promo_section_title",
        "featured_category_ids",
        "featured_product_ids",
        "homepage_banner_button_link",
        "homepage_banner_button_text",
        "secondary_color",
        "primary_color",
        "weekly_holiday",
        "working_days",
        "closing_time",
        "opening_time",
        "pin_code",
        "state",
        "city",
        "whatsapp_message_template",
        "email",
        "alternate_contact_number",
        "favicon_public_id",
        "favicon_url",
        "footer_logo_public_id",
        "footer_logo_url",
        "established_year",
        "tagline",
    ):
        op.drop_column("website_settings", col)
