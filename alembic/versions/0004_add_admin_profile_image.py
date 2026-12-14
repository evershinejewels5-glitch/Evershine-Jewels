"""Add profile image fields to admins table.

Revision ID: 0004_add_admin_profile_image
Revises: 0003_add_media_type
Create Date: 2026-12-13 08:58:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0004_add_admin_profile_image"
down_revision: Union[str, None] = "0003_add_media_type"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "admins",
        sa.Column("profile_image_url", sa.String(length=1024), nullable=True),
    )
    op.add_column(
        "admins",
        sa.Column("profile_image_public_id", sa.String(length=255), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("admins", "profile_image_public_id")
    op.drop_column("admins", "profile_image_url")
