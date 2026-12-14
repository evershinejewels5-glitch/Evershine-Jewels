"""Slug generation helper."""

import re


def slugify(text: str) -> str:
    """Convert text into a clean URL-safe lowercase slug."""
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", "", text).strip().lower()
    collapsed = re.sub(r"[\s_-]+", "-", cleaned)
    return collapsed or "item"
