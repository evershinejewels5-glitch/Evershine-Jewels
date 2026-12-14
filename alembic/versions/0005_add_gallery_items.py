"""Add gallery_items table for admin-managed storefront photo & video showcase.

Revision ID: 0005_add_gallery_items
Revises: 0004_add_admin_profile_image
Create Date: 2026-12-13 10:12:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0005_add_gallery_items"
down_revision: Union[str, None] = "0004_add_admin_profile_image"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "gallery_items",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=True),
        sa.Column("media_url", sa.String(length=1024), nullable=False),
        sa.Column("public_id", sa.String(length=255), nullable=True),
        sa.Column("media_type", sa.String(length=16), nullable=False, server_default="image"),
        sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_gallery_items_id", "gallery_items", ["id"], unique=False)
    op.create_index("ix_gallery_items_is_active", "gallery_items", ["is_active"], unique=False)
    op.create_index(
        "ix_gallery_items_active_order",
        "gallery_items",
        ["is_active", "display_order"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_gallery_items_active_order", table_name="gallery_items")
    op.drop_index("ix_gallery_items_is_active", table_name="gallery_items")
    op.drop_index("ix_gallery_items_id", table_name="gallery_items")
    op.drop_table("gallery_items")
