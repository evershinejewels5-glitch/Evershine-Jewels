"""Expand gallery_items with metadata, video thumbnail, publishing status, and linked product.

Revision ID: 0007_expand_gallery_items
Revises: 0006_add_category_display_fields
Create Date: 2026-12-13 11:32:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0007_expand_gallery_items"
down_revision: Union[str, None] = "0006_add_category_display_fields"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("gallery_items", sa.Column("description", sa.Text(), nullable=True))
    op.add_column("gallery_items", sa.Column("thumbnail_url", sa.String(length=1024), nullable=True))
    op.add_column("gallery_items", sa.Column("thumbnail_public_id", sa.String(length=255), nullable=True))
    op.add_column("gallery_items", sa.Column("gallery_category", sa.String(length=120), nullable=True))
    op.add_column(
        "gallery_items",
        sa.Column("is_featured", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.add_column(
        "gallery_items",
        sa.Column("show_on_website", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )
    op.add_column(
        "gallery_items",
        sa.Column("publishing_status", sa.String(length=20), nullable=False, server_default="published"),
    )
    op.add_column(
        "gallery_items",
        sa.Column("linked_product_id", sa.Integer(), nullable=True),
    )

    op.create_foreign_key(
        "fk_gallery_items_linked_product_id",
        "gallery_items",
        "products",
        ["linked_product_id"],
        ["id"],
        ondelete="SET NULL",
    )

    op.create_index("ix_gallery_items_gallery_category", "gallery_items", ["gallery_category"], unique=False)
    op.create_index("ix_gallery_items_is_featured", "gallery_items", ["is_featured"], unique=False)
    op.create_index("ix_gallery_items_show_on_website", "gallery_items", ["show_on_website"], unique=False)
    op.create_index("ix_gallery_items_publishing_status", "gallery_items", ["publishing_status"], unique=False)
    op.create_index("ix_gallery_items_linked_product_id", "gallery_items", ["linked_product_id"], unique=False)
    op.create_index(
        "ix_gallery_items_public_visibility",
        "gallery_items",
        ["publishing_status", "show_on_website", "display_order"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_gallery_items_public_visibility", table_name="gallery_items")
    op.drop_index("ix_gallery_items_linked_product_id", table_name="gallery_items")
    op.drop_index("ix_gallery_items_publishing_status", table_name="gallery_items")
    op.drop_index("ix_gallery_items_show_on_website", table_name="gallery_items")
    op.drop_index("ix_gallery_items_is_featured", table_name="gallery_items")
    op.drop_index("ix_gallery_items_gallery_category", table_name="gallery_items")
    op.drop_constraint("fk_gallery_items_linked_product_id", "gallery_items", type_="foreignkey")
    op.drop_column("gallery_items", "linked_product_id")
    op.drop_column("gallery_items", "publishing_status")
    op.drop_column("gallery_items", "show_on_website")
    op.drop_column("gallery_items", "is_featured")
    op.drop_column("gallery_items", "gallery_category")
    op.drop_column("gallery_items", "thumbnail_public_id")
    op.drop_column("gallery_items", "thumbnail_url")
    op.drop_column("gallery_items", "description")
