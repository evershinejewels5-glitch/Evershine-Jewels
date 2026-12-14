"""Comprehensive backend API tests for EVERSHINE JEWELS."""

from io import BytesIO
from pathlib import Path
import sys
from unittest.mock import MagicMock, patch

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_path = tmp_path / "test_evershine.db"
    db_url = f"sqlite:///{db_path.as_posix()}"

    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.setenv("DATABASE_URL", db_url)
    monkeypatch.setenv("JWT_SECRET_KEY", "test_jwt_secret_key_for_evershine_jewels_only_12345")
    monkeypatch.setenv("AWS_ENDPOINT_URL_S3", "")
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "")
    monkeypatch.setenv("S3_BUCKET_NAME", "images")
    monkeypatch.setenv("S3_UPLOAD_FOLDER", "evershine-jewels")
    monkeypatch.setenv("S3_PUBLIC_ACCESS", "false")

    from api.app.core.config import get_settings
    from api.app.database.session import get_engine

    get_settings.cache_clear()
    get_engine.cache_clear()

    alembic_cfg = Config(str(ROOT_DIR / "alembic.ini"))
    command.upgrade(alembic_cfg, "head")

    from api.app.scripts.create_admin import create_or_update_admin
    from api.app.scripts.seed_data import seed_database

    seed_database()
    create_or_update_admin(
        name="Test Owner",
        email="owner@evershinejewels.com",
        password="SuperSecurePassword123!",
    )

    from api.index import app

    with TestClient(app) as test_client:
        yield test_client

    get_settings.cache_clear()
    get_engine.cache_clear()


def _login_admin(client: TestClient):
    res = client.post(
        "/api/auth/login",
        json={"email": "owner@evershinejewels.com", "password": "SuperSecurePassword123!"},
    )
    assert res.status_code == 200
    return res


def test_health_and_database_url_normalization():
    from sqlalchemy.pool import NullPool

    from api.app.core.config import normalize_database_url
    from api.app.database.session import build_engine, get_pg_connect_args

    assert (
        normalize_database_url("postgres://u:p@ep-abc.neon.tech/db?sslmode=require")
        == "postgresql+psycopg://u:p@ep-abc.neon.tech/db?sslmode=require"
    )
    assert (
        normalize_database_url("postgresql://u:p@ep-abc.neon.tech/db")
        == "postgresql+psycopg://u:p@ep-abc.neon.tech/db"
    )

    supabase_tx_url = (
        "postgresql+psycopg://postgres.projref:pass%40123@"
        "aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require"
    )
    connect_args = get_pg_connect_args(supabase_tx_url)
    assert connect_args["prepare_threshold"] is None
    engine = build_engine(supabase_tx_url)
    assert isinstance(engine.pool, NullPool)
    engine.dispose()


def test_health_endpoint(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "database": "ok"}


def test_auth_protection_and_httponly_cookie(client: TestClient):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/admin/dashboard").status_code == 401
    assert client.post("/api/products", json={}).status_code == 401
    assert client.put("/api/settings", json={"business_name": "Hack"}).status_code == 401

    bad = client.post(
        "/api/auth/login",
        json={"email": "owner@evershinejewels.com", "password": "WrongPassword!"},
    )
    assert bad.status_code == 401

    login_res = _login_admin(client)
    set_cookie = login_res.headers.get("set-cookie", "").lower()
    assert "httponly" in set_cookie
    assert "evershine_admin_token" in set_cookie

    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "owner@evershinejewels.com"
    assert "password_hash" not in me.json()

    out = client.post("/api/auth/logout")
    assert out.status_code == 200
    assert client.get("/api/auth/me").status_code == 401


def test_public_catalog_privacy_filters_and_sorting(client: TestClient):
    res = client.get("/api/products")
    assert res.status_code == 200
    data = res.json()
    assert data["meta"]["total"] == 6

    ej003 = next(p for p in data["items"] if p["product_code"] == "EJ003")
    assert ej003["show_price"] is False
    assert ej003["price"] is None

    search_res = client.get("/api/products?search=EJ001")
    assert search_res.status_code == 200
    assert len(search_res.json()["items"]) == 1
    assert search_res.json()["items"][0]["name"] == "Traditional Gold Necklace"

    purity_res = client.get("/api/products?purity=18K")
    assert purity_res.status_code == 200
    assert [p["product_code"] for p in purity_res.json()["items"]] == ["EJ003"]

    sort_asc = client.get("/api/products?sort=price_asc")
    items_asc = sort_asc.json()["items"]
    assert items_asc[-1]["product_code"] == "EJ003"
    visible_prices = [p["price"] for p in items_asc if p["price"] is not None]
    assert visible_prices == sorted(visible_prices)

    _login_admin(client)
    admin_res = client.get(f"/api/admin/products/{ej003['id']}")
    assert admin_res.status_code == 200
    assert admin_res.json()["price"] == 34500.0


def test_unpublished_product_and_inactive_category_hidden_from_public(client: TestClient):
    _login_admin(client)
    cats = client.get("/api/admin/categories").json()
    cat_id = cats[0]["id"]

    created = client.post(
        "/api/products",
        json={
            "product_code": "EJ999",
            "name": "Secret Draft Ring",
            "description": "Unpublished draft",
            "category_id": cat_id,
            "gold_purity": "22K",
            "weight": 8.5,
            "price": 72000,
            "show_price": True,
            "availability": "available",
            "is_featured": False,
            "is_new_arrival": False,
            "is_published": False,
            "images": [],
        },
    )
    assert created.status_code == 201
    prod_id = created.json()["id"]

    pub_list = client.get("/api/products?search=EJ999").json()
    assert pub_list["meta"]["total"] == 0
    assert client.get(f"/api/products/{prod_id}").status_code == 404
    assert client.get(f"/api/admin/products/{prod_id}").status_code == 200


def test_product_crud_image_reordering_and_s3_cleanup(client: TestClient, monkeypatch):
    _login_admin(client)
    monkeypatch.setenv(
        "AWS_ENDPOINT_URL_S3",
        "https://example.storage.c-5.ap-southeast-1.aws.neon.tech",
    )
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "nak_live_test")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "nsk_live_test")
    from api.app.core.config import get_settings

    get_settings.cache_clear()

    cats = client.get("/api/admin/categories").json()
    cat_id = cats[0]["id"]

    created = client.post(
        "/api/products",
        json={
            "product_code": "EJ777",
            "name": "Royal Kundan Set",
            "category_id": cat_id,
            "gold_purity": "22K",
            "weight": 42.0,
            "price": 380000,
            "show_price": True,
            "availability": "unavailable",
            "is_published": True,
            "images": [
                {
                    "image_url": "/api/media/evershine-jewels/products/a.jpg",
                    "public_id": "evershine-jewels/products/a.jpg",
                    "is_primary": True,
                    "display_order": 0,
                },
                {
                    "image_url": "/api/media/evershine-jewels/products/b.jpg",
                    "public_id": "evershine-jewels/products/b.jpg",
                    "is_primary": False,
                    "display_order": 1,
                },
            ],
        },
    )
    assert created.status_code == 201
    prod = created.json()
    img_ids = [img["id"] for img in prod["images"]]
    assert len(img_ids) == 2

    reordered = client.put(
        f"/api/admin/products/{prod['id']}/images/reorder",
        json={"image_ids": [img_ids[1], img_ids[0]], "primary_image_id": img_ids[1]},
    )
    assert reordered.status_code == 200
    imgs_after = reordered.json()["images"]
    assert imgs_after[0]["id"] == img_ids[1]
    assert imgs_after[0]["is_primary"] is True

    mock_s3 = MagicMock()
    with patch("api.app.services.image_service.build_s3_client", return_value=mock_s3):
        deleted = client.delete(f"/api/products/{prod['id']}")
        assert deleted.status_code == 200
        deleted_keys = {call.kwargs["Key"] for call in mock_s3.delete_object.call_args_list}
        assert deleted_keys == {
            "evershine-jewels/products/a.jpg",
            "evershine-jewels/products/b.jpg",
        }


def test_category_crud_and_settings_update(client: TestClient):
    _login_admin(client)

    new_cat = client.post(
        "/api/categories",
        json={"name": "Anklets", "description": "Traditional gold anklets", "is_active": True},
    )
    assert new_cat.status_code == 201
    anklet_id = new_cat.json()["id"]

    anklet_prod = client.post(
        "/api/products",
        json={
            "product_code": "EJ999",
            "name": "Test Gold Anklet",
            "category_id": anklet_id,
            "gold_purity": "22K",
            "weight": 10.5,
            "is_published": True,
        },
    )
    assert anklet_prod.status_code == 201
    anklet_prod_id = anklet_prod.json()["id"]

    assert client.delete(f"/api/categories/{anklet_id}").status_code == 200
    assert client.get(f"/api/admin/products/{anklet_prod_id}").status_code == 404

    # Tab 1 partial update
    tab1 = client.put(
        "/api/settings",
        json={
            "business_name": "EVERSHINE GOLD PALACE",
            "tagline": "Pure 22K Artisanal Gold",
            "established_year": "1998",
        },
    )
    assert tab1.status_code == 200

    # Tab 2 partial update preserves Tab 1 fields
    updated = client.put(
        "/api/settings",
        json={
            "whatsapp_number": "919876543210",
            "email": "care@evershinejewels.com",
            "whatsapp_message_template": "Hi {business_name}, enquiry for {product_name} ({product_code})",
        },
    )
    assert updated.status_code == 200

    # Tab 3 location & structured hours auto-formats business_hours
    tab3 = client.put(
        "/api/settings",
        json={
            "city": "Jaipur",
            "state": "Rajasthan",
            "pin_code": "302001",
            "opening_time": "10:00",
            "closing_time": "20:00",
            "working_days": "Mon - Sat",
            "weekly_holiday": "Sunday",
        },
    )
    assert tab3.status_code == 200

    # Tab 4, Tab 5, Tab 6, Tab 7 partial updates
    assert (
        client.put(
            "/api/settings",
            json={
                "primary_color": "#B8893A",
                "secondary_color": "#EAD7AC",
                "homepage_banner_title": "Timeless Heritage Gold",
                "featured_product_ids": [2, 1],
                "featured_category_ids": [necklaces["id"]],
                "youtube_url": "https://youtube.com/@evershinejewels",
                "pinterest_url": "https://pinterest.com/evershinejewels",
                "website_title": "Evershine Gold Palace | Jaipur",
                "search_engine_indexing": False,
            },
        ).status_code
        == 200
    )

    pub_settings = client.get("/api/settings").json()
    assert pub_settings["business_name"] == "EVERSHINE GOLD PALACE"
    assert pub_settings["tagline"] == "Pure 22K Artisanal Gold"
    assert pub_settings["whatsapp_number"] == "919876543210"
    assert pub_settings["email"] == "care@evershinejewels.com"
    assert pub_settings["business_hours"] == "Mon - Sat: 10:00 AM - 8:00 PM (Closed Sunday)"
    assert pub_settings["primary_color"] == "#B8893A"
    assert pub_settings["featured_product_ids"] == [2, 1]
    assert pub_settings["youtube_url"] == "https://youtube.com/@evershinejewels"
    assert pub_settings["website_title"] == "Evershine Gold Palace | Jaipur"
    assert pub_settings["search_engine_indexing"] is False

    # Public products custom ids ordering works and respects published status
    ordered = client.get("/api/products?ids=2,1").json()
    assert [item["id"] for item in ordered["items"]] == [2, 1]

    # Validation checks reject bad hex / email / social URL
    assert client.put("/api/settings", json={"primary_color": "gold"}).status_code == 422
    assert client.put("/api/settings", json={"email": "not-an-email"}).status_code == 422
    assert client.put("/api/settings", json={"instagram_url": "instagram.com/bad"}).status_code == 422

    dash = client.get("/api/admin/dashboard").json()
    assert dash["total_products"] == 6
    assert dash["published_products"] == 6
    assert dash["total_categories"] == 6


def test_image_upload_validation_s3_proxy_and_public_mode(client: TestClient, monkeypatch):
    _login_admin(client)

    # 1. Invalid MIME type rejected
    bad_mime = client.post(
        "/api/admin/images/upload",
        files={"file": ("malware.txt", BytesIO(b"hello"), "text/plain")},
    )
    assert bad_mime.status_code == 400

    # 2. Spoofed MIME with bad magic bytes rejected
    spoofed = client.post(
        "/api/admin/images/upload",
        files={"file": ("fake.jpg", BytesIO(b"not-really-a-jpeg-file"), "image/jpeg")},
    )
    assert spoofed.status_code == 400

    # 3. Valid JPEG when S3 unconfigured returns 503
    valid_jpeg = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00"
    unconf = client.post(
        "/api/admin/images/upload",
        files={"file": ("gold.jpg", BytesIO(valid_jpeg), "image/jpeg")},
    )
    assert unconf.status_code == 503

    # 4. Valid JPEG with mocked Neon S3 upload & media proxy read succeeds
    monkeypatch.setenv(
        "AWS_ENDPOINT_URL_S3",
        "https://example.storage.c-5.ap-southeast-1.aws.neon.tech",
    )
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "nak_live_test")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "nsk_live_test")
    monkeypatch.setenv("S3_BUCKET_NAME", "images")
    from api.app.core.config import get_settings

    get_settings.cache_clear()

    mock_s3 = MagicMock()
    mock_body = MagicMock()
    mock_body.read.return_value = valid_jpeg
    mock_s3.get_object.return_value = {"Body": mock_body, "ContentType": "image/jpeg"}

    with patch("api.app.services.image_service.build_s3_client", return_value=mock_s3):
        ok = client.post(
            "/api/admin/images/upload",
            files={"file": ("piece.jpg", BytesIO(valid_jpeg), "image/jpeg")},
        )
        assert ok.status_code == 200
        body = ok.json()
        assert body["public_id"].startswith("evershine-jewels/products/")
        assert body["image_url"] == f"/api/media/{body['public_id']}"
        assert mock_s3.put_object.called

        # Public media proxy serves uploaded asset cleanly
        media_res = client.get(body["image_url"])
        assert media_res.status_code == 200
        assert media_res.content == valid_jpeg

        # Traversal or outside prefix blocked
        assert client.get("/api/media/other-folder/secret.jpg").status_code == 404
