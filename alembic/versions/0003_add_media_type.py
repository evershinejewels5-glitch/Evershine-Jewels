"""Add media_type column to product_images for image and video support.

Revision ID: 0003_add_media_type
Revises: 0002_expand_website_settings
Create Date: 2026-12-12 22:55:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0003_add_media_type"
down_revision: Union[str, None] = "0002_expand_website_settings"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "product_images",
        sa.Column(
            "media_type",
            sa.String(length=16),
            nullable=False,
            server_default="image",
        ),
    )


def downgrade() -> None:
    op.drop_column("product_images", "media_type")
