"""Secure initial admin creation CLI / environment bootstrap script.

Usage:
  1) Via environment variables (recommended for CI / initial server bootstrap):
     ADMIN_NAME="Owner" ADMIN_EMAIL="owner@example.com" ADMIN_PASSWORD="StrongPassword123!" \
     python -m api.app.scripts.create_admin

  2) Interactive CLI prompt:
     python -m api.app.scripts.create_admin
"""

import argparse
from getpass import getpass
import os
from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parents[3]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from dotenv import load_dotenv  # noqa: E402
from sqlalchemy import select  # noqa: E402

load_dotenv(ROOT_DIR / ".env")

from api.app.core.security import hash_password  # noqa: E402
from api.app.database.session import get_session_factory  # noqa: E402
from api.app.models.admin import Admin  # noqa: E402


def create_or_update_admin(
    *,
    name: str,
    email: str,
    password: str,
    update_existing: bool = False,
) -> tuple[Admin, bool]:
    """Create a new admin user securely. Never hardcodes default credentials."""
    normalized_email = email.strip().lower()
    if not normalized_email or "@" not in normalized_email:
        raise ValueError("A valid admin email address is required.")
    if not name or not name.strip():
        raise ValueError("Admin name is required.")
    if not password or len(password) < 8:
        raise ValueError("Admin password must be at least 8 characters long.")

    session_factory = get_session_factory()
    with session_factory() as db:
        existing = db.scalar(select(Admin).where(Admin.email == normalized_email))
        if existing:
            if not update_existing:
                return existing, False
            existing.name = name.strip()
            existing.password_hash = hash_password(password)
            existing.is_active = True
            db.commit()
            db.refresh(existing)
            return existing, True

        admin = Admin(
            name=name.strip(),
            email=normalized_email,
            password_hash=hash_password(password),
            is_active=True,
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        return admin, True


def main() -> int:
    parser = argparse.ArgumentParser(description="Create an initial EVERSHINE JEWELS admin user.")
    parser.add_argument("--name", default=os.getenv("ADMIN_NAME", ""))
    parser.add_argument("--email", default=os.getenv("ADMIN_EMAIL", ""))
    parser.add_argument(
        "--update-existing",
        action="store_true",
        help="Update name and password if an admin with this email already exists.",
    )
    args = parser.parse_args()

    name = args.name.strip() if args.name else input("Admin Full Name: ").strip()
    email = args.email.strip() if args.email else input("Admin Email: ").strip()
    password = os.getenv("ADMIN_PASSWORD", "")
    if not password:
        password = getpass("Admin Password (min 8 chars): ")
        confirm = getpass("Confirm Password: ")
        if password != confirm:
            print("Error: Passwords do not match.", file=sys.stderr)
            return 1

    try:
        admin, created_or_updated = create_or_update_admin(
            name=name,
            email=email,
            password=password,
            update_existing=args.update_existing,
        )
    except Exception as exc:
        print(f"Failed to create admin: {exc}", file=sys.stderr)
        return 1

    if created_or_updated:
        print(f"Admin account ready: {admin.email} (id={admin.id})")
    else:
        print(f"Admin account already exists for {admin.email}; no changes made.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
