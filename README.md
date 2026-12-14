# EVERSHINE JEWELS

Production-ready gold jewellery catalogue, WhatsApp enquiry storefront, and admin management system built with **React + Vite + Tailwind CSS**, **FastAPI + SQLAlchemy + Alembic**, **Neon Serverless PostgreSQL**, **Neon S3 Object Storage**, and **single-project Vercel deployment**.

> **Catalogue & WhatsApp Enquiry Model:** No online payment gateways or checkout carts are implemented. All customer enquiries route cleanly through WhatsApp Click-to-Chat (`https://wa.me/...`).

---

## Project Architecture

```text
evershine-jewels/
├── frontend/                  # React + Vite + Tailwind CSS SPA
│   ├── public/images/samples/ # Sample editorial jewellery assets
│   ├── src/
│   │   ├── components/        # Common, layout, product gallery/cards, admin layout
│   │   ├── contexts/          # AuthContext (HttpOnly session), SettingsContext
│   │   ├── pages/             # Home, Shop, ProductDetails, About, Contact, Admin/*
│   │   ├── services/          # Axios client, API service, whatsappService.js
│   │   ├── styles/            # Luxury gold/ivory Tailwind theme
│   │   └── utils/             # INR and weight formatting helpers
│   └── tests/                 # Node unit tests for whatsappService.js
├── api/
│   ├── index.py               # Vercel Python Function ASGI entrypoint
│   ├── requirements.txt       # References root requirements.txt
│   └── app/
│       ├── core/              # Settings, Neon URL normalization, bcrypt + PyJWT + cookie helpers
│       ├── database/          # SQLAlchemy engine (NullPool on Vercel/Neon pooler) & session
│       ├── middleware/        # Admin JWT auth dependency (cookie + Bearer fallback)
│       ├── models/            # Admin, Category, Product, ProductImage, WebsiteSettings
│       ├── routers/           # Health, Auth, Categories, Products, Settings, Admin, Media Proxy
│       ├── schemas/           # Pydantic v2 request/response schemas
│       ├── services/          # Business logic & Neon S3 image upload/proxy/deletion
│       └── scripts/           # create_admin.py & seed_data.py
├── alembic/                   # Alembic database migrations (Neon PostgreSQL)
├── tests/                     # FastAPI Pytest suite
├── .python-version            # Pins Vercel Python runtime to 3.12
├── requirements.txt           # Root Python dependencies detected by Vercel
├── requirements-dev.txt       # Dev/test tools (pytest, httpx)
└── vercel.json                # Unified Vite SPA + FastAPI Python Function routing
```

---

## Required Credentials & Environment Variables

Copy `.env.example` to `.env` locally (never commit `.env`), or configure these variables in **Vercel Project Settings -> Environment Variables**:

| Variable | Description |
| :--- | :--- |
| `ENVIRONMENT` | `development` locally, `production` on Vercel |
| `DATABASE_URL` | PostgreSQL connection URL: use the Neon `-pooler` string or the Supabase IPv4 **Transaction Pooler** (`*.pooler.supabase.com:6543`) for Vercel (URL-encode special characters like `@` as `%40`) |
| `JWT_SECRET_KEY` | Strong random secret (e.g. `python -c "import secrets; print(secrets.token_urlsafe(48))"`) |
| `JWT_ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Session expiry in minutes (default `720`) |
| `AWS_ENDPOINT_URL_S3` | Neon Object Storage S3 endpoint URL |
| `AWS_ACCESS_KEY_ID` | Neon Storage credential key ID (`nak_live_...`) |
| `AWS_SECRET_ACCESS_KEY` | Neon Storage secret key (`nsk_live_...`, server-side only) |
| `AWS_REGION` | Neon Storage region (e.g. `ap-southeast-1`) |
| `S3_BUCKET_NAME` | Target Neon Storage bucket name (e.g. `images`) |
| `S3_UPLOAD_FOLDER` | Object key prefix inside the bucket (e.g. `evershine-jewels`) |
| `S3_PUBLIC_ACCESS` | `false` to serve via cached `/api/media/*` proxy for private buckets, or `true` for `public_read` buckets |
| `FRONTEND_URL` | Production site URL (e.g. `https://your-domain.vercel.app`) |

---

## Database Setup & Migrations

Use the project virtual environment (`.venv`) so Windows uses the exact installed packages rather than a different global Python version on `PATH`.

1. Create `.env` from `.env.example` and set `DATABASE_URL`, `JWT_SECRET_KEY`, and your Neon S3 variables.
2. Run Alembic migrations:

```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
```

3. Seed initial sample categories, sample products, and placeholder website settings:

```powershell
.\.venv\Scripts\python.exe -m api.app.scripts.seed_data
```

> **Note on Sample Data:** Seeded products (`EJ001`–`EJ006`), categories, and placeholder showroom details (`910000000000` WhatsApp placeholder) are clearly marked as sample data. Replace them through `/admin` before launch.

4. Create your initial admin account securely (no default passwords are hardcoded):

```powershell
.\.venv\Scripts\python.exe -m api.app.scripts.create_admin
```

---

## Local Development (Windows PowerShell)

A project virtual environment `.venv` is already configured with all backend dependencies. Run commands through `.venv`:

### 1. Backend (FastAPI on port `8000`)

```powershell
.\.venv\Scripts\python.exe -m uvicorn api.index:app --reload --port 8000
```

Swagger API documentation is available at `http://127.0.0.1:8000/api/docs`.

### 2. Frontend (React + Vite on port `5173`)

```powershell
cd frontend
npm install
npm run dev
```

Vite serves the app on `http://localhost:5173` and proxies `/api/*` requests directly to `http://127.0.0.1:8000`, matching Vercel same-origin cookie behavior.

---

## Testing

```powershell
# Backend API & security suite
.\.venv\Scripts\python.exe -m pytest -v

# WhatsApp enquiry formatting & privacy unit tests
node --test frontend/tests/whatsappService.test.mjs

# Production frontend build check
cd frontend; npm run build
```

---

## Single-Project Vercel Deployment

This repository deploys **both** the React/Vite storefront and FastAPI backend in one Vercel project using `vercel.json`:

1. Push this repository to **GitHub**.
2. Import the repository into **Vercel** (leave **Root Directory** as project root so both `frontend/` and `api/` are built together).
3. Add all production environment variables in **Vercel -> Settings -> Environment Variables**.
4. Deploy. Vercel runs:
   - `buildCommand`: `cd frontend && npm install && npm run build` (`outputDirectory`: `frontend/dist`)
   - Python Serverless Function at `/api/index.py` (using root `requirements.txt` and `.python-version` `3.12`)
   - Rewrites `/api/(.*)` to `/api/index.py` and all SPA routes (`/collections`, `/products/:id`, `/admin/*`) to `/index.html`.
5. Verify live endpoints:
   - Storefront: `https://your-domain.vercel.app/`
   - Admin Panel: `https://your-domain.vercel.app/admin`
   - API Health: `https://your-domain.vercel.app/api/health`
   - Swagger Docs: `https://your-domain.vercel.app/api/docs`
