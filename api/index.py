"""Vercel Python Serverless Function ASGI entrypoint."""

from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from api.app.main import app  # noqa: E402, F401
