# Blackman Kids Collection — Standalone E-Commerce Platform

Independent full-stack React + Firebase + Node/Express e-commerce application for **Blackman Kids Collection**, founded by **Sheilah Price** in Kampala, Uganda (named after her son, Blackman).

- **Phone / WhatsApp:** `0789111565` (`https://wa.me/256789111565`)
- **Email:** `info@blackmankidscollection.com`
- **Showroom:** KingsGate Mall, Kabalagala, Level 1, Kampala, Uganda
- **Currency:** `UGX`

## Design System
Crisp, modern, editorial kids' retail aesthetic:
- Primary Accent: Sky Blue (`#0284C7` / `#0EA5E9`)
- Secondary CTA Accent: Orange (`#EA580C` / `#F97316`)
- Surfaces & Ink: White (`#FFFFFF`), Slate Tint (`#F8FAFC`), Charcoal (`#0F172A` / `#475569`), Borders (`#E2E8F0`)
- Mobile-first PWA (`manifest.json` + `sw.js` caching)

## Project Structure
```text
blackman-kids-collection/
├── frontend/                  # Vite + React 19 + Tailwind CSS v4 + Firebase v11
│   ├── public/
│   │   ├── images/            # 60 collected product photos + 40 Google Drive photos
│   │   ├── manifest.json      # PWA manifest
│   │   └── sw.js              # Service worker cache
│   ├── src/
│   │   ├── config/            # firebase.js, media.js (ImageKit/Cloudinary + fallback)
│   │   ├── context/           # AuthContext, CartContext, StoreContext
│   │   ├── data/              # seedProducts.js, seedBlog.js, defaultSettings.js
│   │   ├── components/        # Layout, ProductCard, SizeGuideModal, ProtectedRoute
│   │   ├── pages/             # Home, Shop, ProductDetail, Checkout, TrackOrder, Auth, Account, About, Blog, BlogPost, Contact, Admin
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── .env.example
├── backend/                   # Standalone Express API (Render-ready)
│   ├── src/server.js          # Order tracking, ImageKit auth, notifications, contact relay
│   ├── src/seed.js            # Firestore Admin SDK seeder
│   └── .env.example
├── data/                      # Original collected products.json & products.csv
├── firestore.rules            # Role-based Firestore Security Rules
├── firestore.indexes.json
├── firebase.json
└── render.yaml
```

## Quick Start

### 1. Frontend (runs immediately in Demo Mode or with Firebase)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.
- Works out of the box with all **63 catalog products** (60 scraped + 3 Drive accessory items), all **40 Google Drive photos**, **4 blog posts**, and localStorage persistence.
- In demo mode, sign in at `/auth` with `admin@blackmankidscollection.com` to access `/admin`.

### 2. Backend API (Optional for Render deployment)
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### 3. Firebase Setup & Seeding
1. Create a Firebase project and enable **Authentication** (Email/Password + Google Sign-In) and **Cloud Firestore**.
2. Copy Firebase web keys into `frontend/.env` and service account JSON into `backend/.env`.
3. Seed products and default settings:
   ```bash
   cd backend
   npm run seed
   ```
4. Deploy Firestore Security Rules:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
5. To grant admin access in production, set `role: "admin"` on your user document in Firestore (`users/{uid}`).

## Key Features
- **Storefront & Catalog:** Announcement bar, hero carousel, trust strip, category cards, featured/new grids, promo strip, brand story, newsletter, multi-facet shop filters & sorting, wishlist, slide-over cart drawer.
- **Product Detail:** Gallery, size/color swatches, live stock, Size Guide modal, WhatsApp inquiry, Buy Now.
- **Checkout & Manual Mobile Money Verification:** Guest or signed-in checkout, delivery zones (Kampala, Wakiso/Mukono, Upcountry, KingsGate Mall pickup), promo codes (`BLACKMAN10`, `KAMPALA15`), configurable **MTN MoMo & Airtel Money merchant codes**, Transaction ID submission, printable receipt, and `/track` order tracker.
- **Full Admin CMS (`/admin`):** Dashboard KPIs, Products CRUD & CDN upload, Manual MoMo payment approve/reject + fulfillment statuses, Site/Announcement/Merchant Codes/About CMS, Blog CMS, Contact messages & Newsletter subscribers.
- **Contact Map:** Embedded interactive map pinned to **KingsGate Mall, Kabalagala, Kampala**.
