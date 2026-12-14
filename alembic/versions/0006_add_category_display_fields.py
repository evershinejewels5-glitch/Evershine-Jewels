"""Add display_order and show_on_homepage columns to categories.

Revision ID: 0006_add_category_display_fields
Revises: 0005_add_gallery_items
Create Date: 2026-12-13 10:20:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0006_add_category_display_fields"
down_revision: Union[str, None] = "0005_add_gallery_items"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "categories",
        sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "categories",
        sa.Column(
            "show_on_homepage",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("true"),
        ),
    )


def downgrade() -> None:
    op.drop_column("categories", "show_on_homepage")
    op.drop_column("categories", "display_order")
