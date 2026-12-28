# LUXORA — Online Ordering & Shopping Management System

**Developed by:** Javeria Noor  
**Project Type:** Customer E-Commerce Storefront (Admin panel intentionally excluded — managed separately via Admin APK)

## Overview
LUXORA is a modern full-stack international e-commerce web application built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Node.js / Express.js**, **SQLite (`better-sqlite3`)**, and **Firebase** (`online-earning-platform-26025`). It features a deep royal-purple sidebar storefront, animated campaign banners, real-time search & filtering, Quick View modal, sticky mobile Buy Now bar, 2-column mobile product grids, persistent shopping cart and wishlists, international checkout with currency display, simulated demo payments (COD, UPI Demo, Card Demo), 6-stage order tracking, and customer dashboard.

## Key Features
- **11 Curated Categories & 216+ Unique Products**: Original 32 multi-category products plus 184 unique **Pakistani Fashion**, **Indian Fashion**, and **Western Fashion** products for men and women with English names, descriptions, discounts, sizes, colors, and stock counts.
- **Curated Homepage Collections**: Trending Now, New Arrivals, Best Sellers, Festive Collection, Premium Collection, and Featured Favorites, plus an auto-sliding promotional banner carousel.
- **International Registration & Delivery**: Searchable country selector with flags, dial codes, currencies, shipping charges, and delivery windows across 14 supported countries (plus blocking unsupported `OTHER` destinations at checkout).
- **Consent-First Location Sharing**: Optional **Use My Current Location** button that requests browser geolocation strictly on click, suggests editable reverse-geocoded address fields, supports manual entry if denied, and saves once only after consent.
- **Customer Authentication**: Registration, login, logout, password visibility toggle, forgot/reset password flow, scrypt password hashing with random salt, HttpOnly session cookies, and **Continue with Google** via Firebase Auth.
- **Firebase Cloud Persistence (`online-earning-platform-26025`)**: Google-authenticated customer profiles (`users/{uid}`) and orders (`orders/{orderId}`) save directly to Firestore for sharing with the separate Admin APK.
- **Cart, Coupons, Checkout & 6-Stage Tracking**: Slide-over bag drawer + full cart page, active demo coupons (`LUXORA20`, `WELCOME10`, `FESTIVE500`, `FREESHIP`), demo COD/UPI/Card payment, order history, cancellation before shipping, and 6-stage tracking (`Order Placed → Confirmed → Processing → Shipped → Out for Delivery → Delivered`).

## Installation & Running Locally
```bash
npm install
npm run dev
```
The server starts on `http://localhost:3000`. SQLite schema creation, additive migrations, and catalog seeding run automatically in `data/luxora.db`.

## Production Build
```bash
npm run build
npm start
```

## Firebase Setup — Spark Free Plan (`online-earning-platform-26025`)
This website and the **EarnShop Admin APK** share the same Firestore `(default)` database in Firebase project **`online-earning-platform-26025`** using strictly free **Firebase Spark Plan** client SDK features (no Cloud Functions, no `firebase-admin`).

### 1. Required Firebase Configuration Files
- **Website (already configured):** `src/firebase.ts` contains the web app configuration for `online-earning-platform-26025`.
- **Firestore Rules (publish manually):** Copy the entire contents of `firestore.rules` into **Firebase Console → Firestore Database → Rules** and click **Publish**.
- **EarnShop Admin APK:** Download `google-services.json` from **Firebase Console → Project Settings → Your apps → Android app** and place it in your Android project at **`app/google-services.json`**. Add your APK's **SHA-1 / SHA-256** fingerprints in Firebase Project Settings if using Google Sign-In in the APK.

### 2. Authorize Website Domains for Google Sign-In
Open **Firebase Console → Authentication → Settings → Authorized domains** and add:
- `ais-dev-3gjfemue6nvvjqawfrt2da-499855618714.asia-northeast1.run.app`
- `ais-pre-3gjfemue6nvvjqawfrt2da-499855618714.asia-northeast1.run.app`
- Plus your custom domain when deployed.

### 3. Authorized Admin Accounts
- Owner email `786973chanda@gmail.com` (verified via Google Sign-In) is authorized in `firestore.rules`.
- To add another admin (for EarnShop Admin APK or Cloud Sync), create an empty document at **`/admins/{USER_UID}`** in **Firebase Console → Firestore Database**.

### 4. Shared Firestore Collections
- `/products/{productId}` — Public read; Admin-only create/update/delete. Changes sync live to the website via `onSnapshot`. Supports both LUXORA snake_case fields (`name`, `price`, `original_price`, `image_url`, `category_slug`, `is_hidden`, `is_deleted`) and common EarnShop APK fields (`title`, `salePrice`, `mrp`, `imageUrl`, `image`, `category`, `active`, `hidden`, `deleted`).
- `/orders/{orderId}` — Customers read/create their own orders and cancel before shipping; Admins read all orders and update `status` live.
- `/users/{userId}` — Private customer profiles; customers cannot modify `role`, `earnings`, or `balance`.
- `/admins/{uid}` — Admin UID allowlist (managed exclusively in Firebase Console).
- `/test/connection` — Zero-PII health probe (`get` only).

## Demo Coupons
- `LUXORA20` — 20% off orders above ₹1,999 (max ₹1,500 off)
- `WELCOME10` — 10% off any order
- `FESTIVE500` — Flat ₹500 off orders above ₹3,499
- `FREESHIP` — Free express delivery on any order

## Security Safeguards
- Passwords hashed with Node.js `crypto.scrypt` + per-user random salt and verified with `timingSafeEqual`.
- Parameterized prepared SQLite queries (`?` placeholders) everywhere.
- Hardened Firestore RBAC rules protect `/products`, `/orders`, `/users`, and `/admins` — only verified authorized admins can manage products and order statuses.
- No real banking or payment card credentials are collected.

