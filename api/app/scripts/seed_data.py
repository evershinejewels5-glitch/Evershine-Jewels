"""Idempotent development & demo seed script for EVERSHINE JEWELS.

Clearly identifies sample categories, sample products, and placeholder settings
so business owners can replace them cleanly from the /admin panel.
"""

from decimal import Decimal
from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parents[3]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from dotenv import load_dotenv  # noqa: E402
from sqlalchemy import select  # noqa: E402

load_dotenv(ROOT_DIR / ".env")

from api.app.database.session import get_session_factory  # noqa: E402
from api.app.models.category import Category  # noqa: E402
from api.app.models.product import Product, ProductImage  # noqa: E402
from api.app.models.settings import WebsiteSettings  # noqa: E402
from api.app.utils.slugify import slugify  # noqa: E402

SAMPLE_CATEGORIES = [
    {
        "name": "Necklaces",
        "description": "Sample category: Heritage chokers, bridal haars, and timeless gold necklaces.",
        "image_url": "/images/samples/necklace-1.svg",
    },
    {
        "name": "Earrings",
        "description": "Sample category: Traditional jhumkas, chandbalis, and refined everyday studs.",
        "image_url": "/images/samples/earrings-1.jpg",
    },
    {
        "name": "Bangles",
        "description": "Sample category: Sculpted bridal kadas and delicate everyday gold bangles.",
        "image_url": "/images/samples/bangles-1.jpg",
    },
    {
        "name": "Rings",
        "description": "Sample category: Classic signet bands, filigree rings, and modern gold solitaires.",
        "image_url": "/images/samples/ring-1.svg",
    },
    {
        "name": "Chains",
        "description": "Sample category: Precision-crafted 22K daily wear box, rope, and curb chains.",
        "image_url": "/images/samples/chain-1.svg",
    },
    {
        "name": "Pendants",
        "description": "Sample category: Minimalist medallions and sacred gold motif pendants.",
        "image_url": "/images/samples/pendant-1.svg",
    },
]

SAMPLE_PRODUCTS = [
    {
        "product_code": "EJ001",
        "name": "Traditional Gold Necklace",
        "category": "Necklaces",
        "gold_purity": "22K",
        "weight": Decimal("15.000"),
        "price": Decimal("125000.00"),
        "show_price": True,
        "availability": "available",
        "is_featured": True,
        "is_new_arrival": True,
        "is_published": True,
        "description": (
            "[Sample Product] Handcrafted 22K yellow gold traditional necklace featuring "
            "delicate filigree motifs and heirloom gold bead drops. Ideal for bridal trousseaus "
            "and festive occasions."
        ),
        "images": [
            {"image_url": "/images/samples/necklace-1.svg", "is_primary": True, "display_order": 0},
            {"image_url": "/images/samples/necklace-2.svg", "is_primary": False, "display_order": 1},
        ],
    },
    {
        "product_code": "EJ002",
        "name": "Bridal Gold Bangles",
        "category": "Bangles",
        "gold_purity": "22K",
        "weight": Decimal("32.500"),
        "price": Decimal("268000.00"),
        "show_price": True,
        "availability": "available",
        "is_featured": True,
        "is_new_arrival": False,
        "is_published": True,
        "description": (
            "[Sample Product] Pair of sculpted 22K bridal gold kadas adorned with floral "
            "repousse detailing and screw-clasp comfort fit."
        ),
        "images": [
            {"image_url": "/images/samples/bangles-1.jpg", "is_primary": True, "display_order": 0},
        ],
    },
    {
        "product_code": "EJ003",
        "name": "Classic Gold Ring",
        "category": "Rings",
        "gold_purity": "18K",
        "weight": Decimal("4.800"),
        "price": Decimal("34500.00"),
        "show_price": False,
        "availability": "available",
        "is_featured": True,
        "is_new_arrival": True,
        "is_published": True,
        "description": (
            "[Sample Product] Refined 18K yellow gold band with satin-brushed shoulders and a "
            "mirror-polished bevel edge. Price shown on enquiry."
        ),
        "images": [
            {"image_url": "/images/samples/ring-1.svg", "is_primary": True, "display_order": 0},
        ],
    },
    {
        "product_code": "EJ004",
        "name": "Traditional Gold Earrings",
        "category": "Earrings",
        "gold_purity": "22K",
        "weight": Decimal("11.400"),
        "price": Decimal("94500.00"),
        "show_price": True,
        "availability": "available",
        "is_featured": True,
        "is_new_arrival": True,
        "is_published": True,
        "description": (
            "[Sample Product] Classic 22K gold dome jhumkas crafted with fine granulation "
            "work and delicate ghungroo droplets."
        ),
        "images": [
            {"image_url": "/images/samples/earrings-1.jpg", "is_primary": True, "display_order": 0},
        ],
    },
    {
        "product_code": "EJ005",
        "name": "Daily Wear Gold Chain",
        "category": "Chains",
        "gold_purity": "22K",
        "weight": Decimal("12.000"),
        "price": Decimal("98000.00"),
        "show_price": True,
        "availability": "available",
        "is_featured": False,
        "is_new_arrival": True,
        "is_published": True,
        "description": (
            "[Sample Product] Smooth 22K yellow gold everyday box-link chain engineered for "
            "durability, high lustre, and comfortable daily wear."
        ),
        "images": [
            {"image_url": "/images/samples/chain-1.svg", "is_primary": True, "display_order": 0},
        ],
    },
    {
        "product_code": "EJ006",
        "name": "Gold Pendant",
        "category": "Pendants",
        "gold_purity": "22K",
        "weight": Decimal("6.250"),
        "price": Decimal("52000.00"),
        "show_price": True,
        "availability": "available",
        "is_featured": False,
        "is_new_arrival": True,
        "is_published": True,
        "description": (
            "[Sample Product] Delicate 22K gold lotus medallion pendant crafted with subtle "
            "hammered texture and polished bail."
        ),
        "images": [
            {"image_url": "/images/samples/pendant-1.svg", "is_primary": True, "display_order": 0},
        ],
    },
]


def seed_database() -> None:
    """Populate initial sample data idempotently if missing."""
    session_factory = get_session_factory()
    with session_factory() as db:
        # 1. Website Settings singleton (placeholder contact details until owner updates in /admin)
        settings_row = db.get(WebsiteSettings, 1)
        if not settings_row:
            settings_row = WebsiteSettings(
                id=1,
                business_name="EVERSHINE JEWELS",
                tagline="Fine Gold Jewellery",
                established_year="2020",
                logo_url="/images/evershine-logo.png",
                favicon_url="/images/evershine-logo.png",
                whatsapp_number="910000000000",
                contact_number="+91 00000 00000 (Sample — Update in Admin)",
                address="Sample Showroom Address — Configure in Admin Settings",
                opening_time="10:30",
                closing_time="20:00",
                working_days="Mon – Sat",
                weekly_holiday="Sunday",
                business_hours="Mon – Sat: 10:30 AM – 8:00 PM (Sample)",
                primary_color="#C6A15B",
                secondary_color="#E5D2A5",
                instagram_url="",
                facebook_url="",
                youtube_url="",
                pinterest_url="",
                google_maps_url="",
                homepage_banner_title="Elegance That Lasts Forever",
                homepage_banner_description=(
                    "Discover timeless gold jewellery crafted to make every moment special."
                ),
                homepage_banner_image_url="/images/samples/hero-banner.jpg",
                homepage_banner_button_text="Explore Collection",
                homepage_banner_button_link="/collections",
                promo_section_title="Looking for Custom Weights or Today’s Gold Quotation?",
                promo_section_description=(
                    "Connect directly with our showroom team on WhatsApp for design close-ups, "
                    "pricing details, and personalised bridal appointments."
                ),
                about_title="Crafted in Pure Gold, Inspired by Heritage",
                about_story=(
                    "EVERSHINE JEWELS celebrates the enduring beauty of Indian gold artistry. "
                    "Every piece in our curated collection reflects patient handcraftsmanship, "
                    "certified purity, and personal service tailored to your milestones. "
                    "(Sample brand story — update anytime from the Admin Settings panel.)"
                ),
                website_title="EVERSHINE JEWELS | Timeless Gold Jewellery",
                meta_description=(
                    "Discover timeless gold jewellery crafted to make every moment special. "
                    "Explore curated necklaces, earrings, bangles, rings, chains, and pendants "
                    "at EVERSHINE JEWELS."
                ),
                search_engine_indexing=True,
            )
            db.add(settings_row)
            db.flush()

        # 2. Categories
        category_map: dict[str, Category] = {}
        for cat_data in SAMPLE_CATEGORIES:
            existing = db.scalar(select(Category).where(Category.name == cat_data["name"]))
            if not existing:
                existing = Category(
                    name=cat_data["name"],
                    slug=slugify(cat_data["name"]),
                    description=cat_data["description"],
                    image_url=cat_data["image_url"],
                    is_active=True,
                )
                db.add(existing)
                db.flush()
            category_map[cat_data["name"]] = existing

        # 3. Sample Products
        for prod_data in SAMPLE_PRODUCTS:
            existing_prod = db.scalar(
                select(Product).where(Product.product_code == prod_data["product_code"])
            )
            if existing_prod:
                continue

            cat = category_map[prod_data["category"]]
            product = Product(
                product_code=prod_data["product_code"],
                name=prod_data["name"],
                description=prod_data["description"],
                category_id=cat.id,
                gold_purity=prod_data["gold_purity"],
                weight=prod_data["weight"],
                price=prod_data["price"],
                show_price=prod_data["show_price"],
                availability=prod_data["availability"],
                is_featured=prod_data["is_featured"],
                is_new_arrival=prod_data["is_new_arrival"],
                is_published=prod_data["is_published"],
            )
            db.add(product)
            db.flush()

            for img in prod_data["images"]:
                db.add(
                    ProductImage(
                        product_id=product.id,
                        image_url=img["image_url"],
                        public_id=None,
                        is_primary=img["is_primary"],
                        display_order=img["display_order"],
                    )
                )

        db.commit()
        print("Sample categories, products, and placeholder website settings seeded successfully.")


if __name__ == "__main__":
    seed_database()
