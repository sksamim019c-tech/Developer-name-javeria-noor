import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import { db, initSchema } from './server/db.ts';
import { seedDatabase } from './server/seed.ts';
import { seedExtendedFashionCatalog } from './server/seed-catalog.ts';
import { seedMobilesCatalog } from './server/seed-mobiles.ts';
import { applyFashionPhotosAndOrder } from './server/seed-fashion-photos.ts';
import { seedRichCatalog } from './server/seed-rich-catalog.ts';
import {
  getAllCountryConfigs,
  getAllProductCountryRulesGrouped,
  getCountryConfigByCode,
  getProductCountryRulesMap,
  isCouponValidForCountry,
  seedCountryConfigs,
  type ProductCountryRule,
} from './server/country-engine.ts';
import { registerAdminRoutes } from './server/admin-routes.ts';
import { getCountryByCode } from './src/data/countries.ts';
import {
  attachAuth,
  clearSessionCookie,
  createSession,
  deleteSession,
  hashPassword,
  hashToken,
  isAdminEmail,
  requireAuth,
  setSessionCookie,
  verifyCsrfHeader,
  verifyPassword,
  type AuthedRequest,
} from './server/auth.ts';
import {
  generateNumericOtp,
  getEmailOtpProviderStatus,
  hashOtpTarget,
  hashOtpValue,
  sendEmailOtpMessage,
  timingSafeHashEquals,
  verifyFirebaseGoogleIdToken,
} from './server/auth-providers.ts';

initSchema();
seedDatabase();
seedExtendedFashionCatalog();
seedMobilesCatalog();
applyFashionPhotosAndOrder();
seedRichCatalog();
seedCountryConfigs();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers (preserve iframe embedding in AI Studio — no X-Frame-Options)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  next();
});

// Strict blocklist: prevent ANY public HTTP access to SQLite DB, WAL/SHM, backups,
// server source code, env/secret files, config files, or dotfiles in both dev & prod.
const BLOCKED_EXACT_PREFIXES = [
  '/data',
  '/backups',
  '/server',
  '/node_modules',
  '/.git',
  '/.env',
  '/.aistudio',
];
const BLOCKED_EXACT_FILES = new Set([
  '/server.ts',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/tsconfig.json',
  '/vite.config.ts',
  '/firebase-blueprint.json',
  '/firestore.rules',
  '/metadata.json',
  '/readme.md',
]);
const BLOCKED_FILE_EXT_RE = /\.(db|db-wal|db-shm|db-journal|sqlite|sqlite3|sql|bak|pem|key|env|log|rules)(\b|$)/i;

app.use((req, res, next) => {
  let decodedPath = '';
  try {
    decodedPath = decodeURIComponent(req.path || '/');
  } catch {
    res.status(400).type('text/plain').send('Bad Request');
    return;
  }
  const normalized = path.posix.normalize(decodedPath).replace(/\\/g, '/').toLowerCase();

  // Always block path traversal, null bytes, and dangerous extensions in every environment
  if (decodedPath.includes('..') || decodedPath.includes('\0') || BLOCKED_FILE_EXT_RE.test(normalized)) {
    res.status(403).type('text/plain').send('Forbidden');
    return;
  }

  // In development mode only, allow Vite's browser client & pre-bundled dependency chunks
  const isViteDevClientAsset =
    process.env.NODE_ENV !== 'production' &&
    (normalized.startsWith('/node_modules/.vite/') ||
      normalized.startsWith('/node_modules/vite/dist/client/'));

  if (
    !isViteDevClientAsset &&
    (normalized.includes('/.') ||
      BLOCKED_EXACT_FILES.has(normalized) ||
      BLOCKED_EXACT_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(prefix + '/')))
  ) {
    res.status(403).type('text/plain').send('Forbidden');
    return;
  }
  // Disable built-in website Admin Panel UI & public /admin routes.
  // Backend admin APIs remain active at /api/admin/* for the external Admin APK.
  const isLegacyAdminPath = normalized === '/admin' || normalized.startsWith('/admin/');
  const isLegacyAdminQuery =
    !normalized.startsWith('/api/') && (req.query.admin === '1' || req.query.admin === 'true');
  if (isLegacyAdminPath || isLegacyAdminQuery) {
    res.status(404).type('text/plain').send('Not Found');
    return;
  }
  next();
});

app.use(express.json({ limit: '6mb' }));
app.use(cookieParser());

// Hardened uploads static serving (images only, no dotfiles, no directory listing)
const uploadsDir = path.resolve(process.cwd(), 'data', 'uploads');
app.use('/uploads', (req, res, next) => {
  const lower = (req.path || '').toLowerCase();
  if (!/\.(png|jpg|jpeg|webp)$/i.test(lower)) {
    res.status(403).type('text/plain').send('Forbidden');
    return;
  }
  next();
});
app.use('/uploads', express.static(uploadsDir, { dotfiles: 'deny', index: false }));

// Optional strict CORS allowlist for WebView/hybrid Admin APK clients (native OkHttp/Retrofit needs no CORS)
const corsAllowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
app.use('/api', (req, res, next) => {
  const origin = (req.headers.origin || '').replace(/\/+$/, '');
  if (origin && corsAllowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
  }
  next();
});

app.use('/api', verifyCsrfHeader);
app.use('/api', attachAuth);

// In-memory rate limiter with expired-bucket pruning for auth, OTP & forms
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function pruneRateBuckets(now: number) {
  if (rateBuckets.size < 500) return;
  for (const [k, v] of rateBuckets.entries()) {
    if (v.resetAt < now) rateBuckets.delete(k);
  }
}
function checkRateBucket(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  pruneRateBuckets(now);
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= max) return false;
  bucket.count += 1;
  return true;
}
function rateLimit(max: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.ip}:${req.path}`;
    if (!checkRateBucket(key, max, windowMs)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    next();
  };
}

function serializeProduct(
  row: Record<string, unknown>,
  countryRules?: Record<string, ProductCountryRule>
) {
  const pid = Number(row.id);
  const rulesObj =
    countryRules ??
    (pid > 0
      ? Object.fromEntries(getProductCountryRulesMap(pid).entries())
      : {});
  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    name: row.name,
    category_id: row.category_id,
    category_slug: row.category_slug,
    category_name: row.category_name,
    sub_category: (row.sub_category as string) || '',
    gender: (row.gender as string) || 'Unisex',
    collection_tags: safeJsonParse<string[]>((row.collection_tags_json as string) || '[]', []),
    short_description: row.short_description,
    description: row.description,
    original_price: row.original_price,
    price: row.price,
    discount_percent: row.discount_percent,
    rating: row.rating,
    review_count: row.review_count,
    stock: row.stock,
    colors: safeJsonParse(row.colors_json as string, []),
    sizes: safeJsonParse(row.sizes_json as string, []),
    specs: safeJsonParse(row.specs_json as string, {}),
    image_url: row.image_url || null,
    image_position: row.image_position || 'center',
    visual_kind: row.visual_kind,
    visual_accent: row.visual_accent,
    visual_bg: row.visual_bg,
    badge: row.badge || null,
    is_featured: Boolean(row.is_featured),
    is_bestseller: Boolean(row.is_bestseller),
    is_new_arrival: Boolean(row.is_new_arrival),
    brand: (row.brand as string) || '',
    os_type: ((row.os_type as string) || '') as 'android' | 'ios' | '',
    ram_gb: Number(row.ram_gb || 0),
    storage_gb: Number(row.storage_gb || 0),
    gallery: safeJsonParse<string[]>((row.gallery_json as string) || '[]', []),
    frames_360: safeJsonParse<string[]>((row.frames_360_json as string) || '[]', []),
    model_3d_url: (row.model_3d_url as string) || null,
    is_hidden: Boolean(row.is_hidden),
    offer_terms: (row.offer_terms as string) || '',
    country_rules: rulesObj,
    created_at: row.created_at,
  };
}

function serializeUserRow(row: Record<string, unknown>) {
  const email = String(row.email || '');
  const role = isAdminEmail(email) ? 'admin' : String(row.role || 'customer');
  return {
    id: row.id,
    name: row.name,
    email,
    phone: (row.phone as string) || '',
    photoURL: (row.photo_url as string) || '',
    email_verified: Boolean(row.email_verified),
    auth_provider: (row.auth_provider as string) || 'local',
    role,
    country: (row.country as string) || 'India',
    country_code: (row.country_code as string) || 'IN',
    dial_code: (row.dial_code as string) || '+91',
    state: (row.state as string) || '',
    city: (row.city as string) || '',
    postal_code: (row.postal_code as string) || '',
    address: (row.address as string) || '',
    location: row.location_json ? safeJsonParse(row.location_json as string, null) : null,
    created_at: row.created_at,
  };
}

function serializeOrderRow(row: Record<string, unknown>) {
  return {
    ...row,
    country: (row.country as string) || 'India',
    country_code: (row.country_code as string) || 'IN',
    currency: (row.currency as string) || 'INR',
    location: row.location_json ? safeJsonParse(row.location_json as string, null) : null,
  };
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const FREE_SHIPPING_THRESHOLD = 999;
const BASE_DELIVERY_CHARGE = 99;

function computePricing(
  items: { price: number; original_price: number; quantity: number }[],
  couponCode?: string | null,
  countryCode?: string
) {
  const codeKey = (countryCode || 'IN').toUpperCase();
  const dbCountry = getCountryConfigByCode(codeKey);
  const country = getCountryByCode(codeKey);
  const mrpTotal = items.reduce((sum, i) => sum + i.original_price * i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const productSavings = Math.max(0, mrpTotal - subtotal);

  let appliedCoupon: { code: string; description: string; discount_type: string } | null = null;
  let couponDiscount = 0;
  const freeThreshold = dbCountry
    ? dbCountry.free_shipping_above_inr
    : country.supported
      ? country.freeShippingAboveINR
      : FREE_SHIPPING_THRESHOLD;
  const baseShipping = dbCountry
    ? dbCountry.shipping_inr
    : country.supported
      ? country.shippingINR
      : BASE_DELIVERY_CHARGE;
  let deliveryCharge = subtotal >= freeThreshold || subtotal === 0 ? 0 : baseShipping;

  if (couponCode && couponCode.trim()) {
    const code = couponCode.trim().toUpperCase();
    const coupon = db
      .prepare(`SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1`)
      .get(code) as
      | {
          code: string;
          description: string;
          discount_type: 'percent' | 'flat' | 'shipping';
          discount_value: number;
          min_order: number;
          max_discount: number;
          country_codes?: string;
        }
      | undefined;

    if (
      coupon &&
      subtotal >= coupon.min_order &&
      isCouponValidForCountry(coupon.country_codes, codeKey)
    ) {
      appliedCoupon = {
        code: coupon.code,
        description: coupon.description,
        discount_type: coupon.discount_type,
      };
      if (coupon.discount_type === 'percent') {
        const raw = Math.round((subtotal * coupon.discount_value) / 100);
        couponDiscount = coupon.max_discount > 0 ? Math.min(raw, coupon.max_discount) : raw;
      } else if (coupon.discount_type === 'flat') {
        couponDiscount = Math.min(subtotal, coupon.discount_value);
      } else if (coupon.discount_type === 'shipping') {
        deliveryCharge = 0;
        couponDiscount = 0;
      }
    }
  }

  const totalAmount = Math.max(0, subtotal - couponDiscount + deliveryCharge);
  return {
    mrp_total: mrpTotal,
    subtotal,
    product_savings: productSavings,
    coupon_code: appliedCoupon?.code ?? null,
    coupon_description: appliedCoupon?.description ?? null,
    coupon_discount: couponDiscount,
    delivery_charge: deliveryCharge,
    total_amount: totalAmount,
    free_shipping_remaining: Math.max(0, freeThreshold - subtotal),
    currency: dbCountry?.currency || country.currency,
  };
}

// ---------- HEALTH & STOREFRONT METADATA ----------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'luxora-ecommerce' });
});

app.get('/api/banners', (_req, res) => {
  const rows = db.prepare(`SELECT * FROM banners WHERE active = 1 ORDER BY sort_order ASC`).all();
  res.json({ banners: rows });
});

app.get('/api/categories', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, COUNT(CASE WHEN p.is_hidden = 0 THEN 1 END) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC`
    )
    .all();
  res.json({ categories: rows });
});

app.get('/api/countries', (_req, res) => {
  res.json({ countries: getAllCountryConfigs() });
});

app.get('/api/coupons', (req, res) => {
  const country = typeof req.query.country === 'string' ? req.query.country.trim().toUpperCase() : '';
  const rows = db
    .prepare(`SELECT * FROM coupons WHERE active = 1 ORDER BY min_order ASC`)
    .all() as Array<Record<string, unknown> & { country_codes?: string }>;
  const filtered = country
    ? rows.filter((c) => isCouponValidForCountry(c.country_codes, country))
    : rows;
  res.json({ coupons: filtered });
});

// ---------- PRODUCTS ----------
app.get('/api/products', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const subCategory = typeof req.query.subCategory === 'string' ? req.query.subCategory.trim() : '';
  const gender = typeof req.query.gender === 'string' ? req.query.gender.trim() : '';
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const osType = typeof req.query.osType === 'string' ? req.query.osType.trim().toLowerCase() : '';
  const brand = typeof req.query.brand === 'string' ? req.query.brand.trim().toLowerCase() : '';
  const ram = Number(req.query.ram);
  const storage = Number(req.query.storage);
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);
  const minRating = Number(req.query.minRating);
  const collection = typeof req.query.collection === 'string' ? req.query.collection.trim().toLowerCase() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';

  const clauses: string[] = ['p.is_hidden = 0'];
  const params: unknown[] = [];

  if (category && category !== 'all') {
    clauses.push('c.slug = ?');
    params.push(category);
  }
  if (subCategory && subCategory !== 'all') {
    clauses.push('LOWER(p.sub_category) = ?');
    params.push(subCategory.toLowerCase());
  }
  if (osType === 'android' || osType === 'ios') {
    clauses.push('LOWER(p.os_type) = ?');
    params.push(osType);
  }
  if (brand && brand !== 'all') {
    clauses.push('LOWER(p.brand) = ?');
    params.push(brand);
  }
  if (Number.isFinite(ram) && ram > 0) {
    clauses.push('p.ram_gb = ?');
    params.push(ram);
  }
  if (Number.isFinite(storage) && storage > 0) {
    clauses.push('p.storage_gb = ?');
    params.push(storage);
  }
  if (gender && gender !== 'all' && gender !== 'All') {
    clauses.push('(LOWER(p.gender) = ? OR p.gender = ?)');
    params.push(gender.toLowerCase(), 'Unisex');
  }
  if (search) {
    clauses.push(
      '(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(p.sub_category) LIKE ? OR LOWER(p.brand) LIKE ? OR LOWER(p.sku) LIKE ?)'
    );
    const like = `%${search.toLowerCase()}%`;
    params.push(like, like, like, like, like, like);
  }
  if (Number.isFinite(minPrice) && minPrice > 0) {
    clauses.push('p.price >= ?');
    params.push(minPrice);
  }
  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    clauses.push('p.price <= ?');
    params.push(maxPrice);
  }
  if (Number.isFinite(minRating) && minRating > 0) {
    clauses.push('p.rating >= ?');
    params.push(minRating);
  }
  if (collection === 'featured') clauses.push('p.is_featured = 1');
  if (collection === 'bestseller') clauses.push('(p.is_bestseller = 1 OR p.collection_tags_json LIKE ?)');
  if (collection === 'bestseller') params.push('%"bestseller"%');
  if (collection === 'new') clauses.push('(p.is_new_arrival = 1 OR p.collection_tags_json LIKE ?)');
  if (collection === 'new') params.push('%"new"%');
  if (collection === 'trending') {
    clauses.push('(p.collection_tags_json LIKE ? OR p.badge = ?)');
    params.push('%"trending"%', 'TRENDING');
  }
  if (collection === 'festive') {
    clauses.push('(p.collection_tags_json LIKE ? OR p.badge = ?)');
    params.push('%"festive"%', 'FESTIVE');
  }
  if (collection === 'premium') {
    clauses.push('(p.collection_tags_json LIKE ? OR p.badge = ? OR p.price >= 5500)');
    params.push('%"premium"%', 'PREMIUM');
  }
  if (collection === 'sale') clauses.push('p.discount_percent >= 25');

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  let orderBy = 'ORDER BY p.is_featured DESC, (CASE WHEN p.image_url IS NOT NULL THEN 0 ELSE 1 END) ASC, p.review_count DESC';
  if (sort === 'price_asc') orderBy = 'ORDER BY p.price ASC';
  else if (sort === 'price_desc') orderBy = 'ORDER BY p.price DESC';
  else if (sort === 'popularity') orderBy = 'ORDER BY p.review_count DESC, p.rating DESC';
  else if (sort === 'rating') orderBy = 'ORDER BY p.rating DESC, p.review_count DESC';
  else if (sort === 'newest') orderBy = 'ORDER BY p.is_new_arrival DESC, (CASE WHEN p.image_url IS NOT NULL THEN 0 ELSE 1 END) ASC, p.id DESC';

  const country = typeof req.query.country === 'string' ? req.query.country.trim().toUpperCase() : '';
  const rows = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name as category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${where}
       ${orderBy}`
    )
    .all(...params) as Record<string, unknown>[];

  const groupedRules = getAllProductCountryRulesGrouped();
  const serialized = rows
    .filter((r) => {
      if (!country) return true;
      const rule = groupedRules.get(Number(r.id))?.[country];
      return !rule || rule.available !== 0;
    })
    .map((r) => serializeProduct(r, groupedRules.get(Number(r.id)) || {}));

  res.json({ products: serialized, total: serialized.length });
});

app.get('/api/products/suggest', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  if (!q) {
    res.json({ suggestions: [] });
    return;
  }
  const like = `%${q}%`;
  const rows = db
    .prepare(
      `SELECT p.id, p.slug, p.name, p.price, p.sub_category, p.image_url, p.image_position, p.visual_kind, p.visual_accent, p.visual_bg, c.name as category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_hidden = 0 AND (LOWER(p.name) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(p.sub_category) LIKE ? OR LOWER(p.brand) LIKE ?)
       ORDER BY (CASE WHEN p.image_url IS NOT NULL THEN 0 ELSE 1 END) ASC, p.review_count DESC
       LIMIT 6`
    )
    .all(like, like, like, like);
  res.json({ suggestions: rows });
});

app.get('/api/reviews/highlights', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT r.*, p.name as product_name, p.slug as product_slug
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       WHERE r.rating >= 5
       ORDER BY r.id ASC
       LIMIT 6`
    )
    .all();
  res.json({ reviews: rows });
});

app.get('/api/products/:slug', (req, res) => {
  const row = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name as category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ?`
    )
    .get(req.params.slug) as Record<string, unknown> | undefined;

  if (!row || (Boolean(row.is_hidden) && (req as AuthedRequest).user?.role !== 'admin')) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const product = serializeProduct(row);
  const reviews = db
    .prepare(`SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC, id DESC`)
    .all(row.id);
  const related = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name as category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_hidden = 0 AND p.category_id = ? AND p.id != ?
       ORDER BY (CASE WHEN p.os_type != '' AND p.os_type = ? THEN 0 ELSE 1 END) ASC, ABS(p.price - ?) ASC, p.rating DESC
       LIMIT 8`
    )
    .all(row.category_id, row.id, row.os_type || '', Number(row.price || 0)) as Record<string, unknown>[];

  const allRules = getAllProductCountryRulesGrouped();
  const offers = db.prepare(`SELECT * FROM coupons WHERE active = 1 ORDER BY min_order ASC`).all();

  res.json({
    product,
    reviews,
    related: related.map((r) => serializeProduct(r, allRules.get(Number(r.id)))),
    offers,
  });
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(80),
  comment: z.string().trim().min(6).max(600),
  author_name: z.string().trim().min(2).max(60).optional(),
});

app.post('/api/products/:slug/reviews', rateLimit(15, 60_000), (req: AuthedRequest, res) => {
  const prod = db.prepare(`SELECT id FROM products WHERE slug = ?`).get(req.params.slug) as { id: number } | undefined;
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review input.' });
    return;
  }
  const authorName = req.user?.name || parsed.data.author_name || 'Verified Shopper';
  db.prepare(
    `INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, verified)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    prod.id,
    req.user?.id ?? null,
    authorName,
    parsed.data.rating,
    parsed.data.title,
    parsed.data.comment,
    req.user ? 1 : 0
  );

  // Recalculate product rating summary
  const stats = db
    .prepare(`SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ?`)
    .get(prod.id) as { avg_rating: number; cnt: number };
  db.prepare(`UPDATE products SET rating = ?, review_count = MAX(review_count + 1, ?) WHERE id = ?`).run(
    Number(stats.avg_rating.toFixed(1)),
    stats.cnt,
    prod.id
  );

  const reviews = db
    .prepare(`SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC, id DESC`)
    .all(prod.id);
  res.status(201).json({ reviews });
});

// ---------- AUTH ----------
const locationSchema = z
  .object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().min(0).max(100000).optional(),
    capturedAt: z.string().max(60),
    consentGiven: z.boolean(),
    label: z.string().max(200).optional(),
  })
  .nullable()
  .optional();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  phone: z.string().trim().max(28).optional().default(''),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  country: z.string().trim().max(80).optional().default('India'),
  country_code: z.string().trim().max(10).optional().default('IN'),
  dial_code: z.string().trim().max(10).optional().default('+91'),
  state: z.string().trim().max(80).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  postal_code: z.string().trim().max(20).optional().default(''),
  address: z.string().trim().max(300).optional().default(''),
  location: locationSchema,
});

app.post('/api/auth/register', rateLimit(15, 60_000), (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const exists = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.password);
  const locationJson =
    parsed.data.location && parsed.data.location.consentGiven
      ? JSON.stringify(parsed.data.location)
      : null;

  const result = db
    .prepare(
      `INSERT INTO users (
        name, email, phone, password_hash, password_salt, role,
        country, country_code, dial_code, state, city, postal_code, address, location_json
      ) VALUES (?, ?, ?, ?, ?, 'customer', ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      parsed.data.name,
      email,
      parsed.data.phone,
      hash,
      salt,
      parsed.data.country,
      parsed.data.country_code,
      parsed.data.dial_code,
      parsed.data.state,
      parsed.data.city,
      parsed.data.postal_code,
      parsed.data.address,
      locationJson
    );

  const userId = Number(result.lastInsertRowid);
  const session = createSession(userId);
  setSessionCookie(res, session.token, session.expiresAt);
  const row = db
    .prepare(
      `SELECT id, name, email, phone, photo_url, email_verified, auth_provider, role,
              country, country_code, dial_code, state, city, postal_code, address, location_json, created_at
       FROM users WHERE id = ?`
    )
    .get(userId) as Record<string, unknown>;
  res.status(201).json({ user: serializeUserRow(row), token: session.token });
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

app.post('/api/auth/login', rateLimit(20, 60_000), (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  if (!checkRateBucket(`login-email:${email}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many sign-in attempts for this email. Please wait a minute.' });
    return;
  }
  const row = db
    .prepare(
      `SELECT id, name, email, phone, photo_url, email_verified, auth_provider, role,
              country, country_code, dial_code, state, city, postal_code, address, location_json,
              password_hash, password_salt, created_at
       FROM users WHERE email = ?`
    )
    .get(email) as (Record<string, unknown> & { id: number; password_hash: string; password_salt: string }) | undefined;

  if (!row || !verifyPassword(parsed.data.password, row.password_hash, row.password_salt)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const session = createSession(row.id);
  setSessionCookie(res, session.token, session.expiresAt);
  res.json({
    user: serializeUserRow(row),
    token: session.token,
  });
});

// Public capability probe for Auth UI (never exposes secrets)
app.get('/api/auth/providers', (_req, res) => {
  const emailStatus = getEmailOtpProviderStatus();
  res.json({
    google: true,
    emailOtp: emailStatus.configured,
    emailOtpProvider: emailStatus.provider,
    otpExpirySeconds: 300,
    otpResendCooldownSeconds: 60,
    otpMaxAttempts: 5,
  });
});

const USER_SELECT_COLS = `id, name, email, phone, photo_url, email_verified, auth_provider, role,
  country, country_code, dial_code, state, city, postal_code, address, location_json, created_at`;

const OTP_EXPIRY_MS = 5 * 60_000;
const OTP_RESEND_COOLDOWN_MS = 60_000;
const OTP_MAX_ATTEMPTS = 5;

function findOrCreateLinkedUser(params: {
  provider: 'google' | 'email_otp';
  providerUid: string;
  email: string;
  name?: string;
  photoURL?: string;
  country?: string;
  countryCode?: string;
  dialCode?: string;
}): { userRow: Record<string, unknown>; isNew: boolean } {
  const cleanEmail = params.email.trim().toLowerCase();
  const displayName = (params.name || cleanEmail.split('@')[0] || 'Customer').trim().slice(0, 80);
  const photoUrl = (params.photoURL || '').trim().slice(0, 500);

  return db.transaction(() => {
    // 1. Existing identity link takes priority
    const linked = db
      .prepare(`SELECT user_id FROM user_identities WHERE provider = ? AND provider_uid = ?`)
      .get(params.provider, params.providerUid) as { user_id: number } | undefined;

    if (linked) {
      const existingById = db
        .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE id = ?`)
        .get(linked.user_id) as Record<string, unknown> | undefined;
      if (existingById) {
        // Safely refresh verified flag and photo without EVER downgrading role
        const nextPhoto = photoUrl || String(existingById.photo_url || '');
        const nextRole =
          isAdminEmail(String(existingById.email)) || String(existingById.role) === 'admin'
            ? 'admin'
            : String(existingById.role || 'customer');
        db.prepare(`UPDATE users SET email_verified = 1, photo_url = ?, role = ? WHERE id = ?`).run(
          nextPhoto,
          nextRole,
          linked.user_id
        );
        const refreshed = db
          .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE id = ?`)
          .get(linked.user_id) as Record<string, unknown>;
        return { userRow: refreshed, isNew: false };
      }
    }

    // 2. Link to existing account with matching verified email (no duplicate account, preserve role!)
    const existingByEmail = db
      .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE LOWER(email) = ?`)
      .get(cleanEmail) as (Record<string, unknown> & { id: number; role: string; photo_url: string }) | undefined;

    if (existingByEmail) {
      const preservedRole =
        isAdminEmail(cleanEmail) || existingByEmail.role === 'admin' ? 'admin' : existingByEmail.role;
      const nextPhoto = photoUrl || existingByEmail.photo_url || '';
      db.prepare(`UPDATE users SET email_verified = 1, photo_url = ?, role = ? WHERE id = ?`).run(
        nextPhoto,
        preservedRole,
        existingByEmail.id
      );
      db.prepare(
        `INSERT OR IGNORE INTO user_identities (user_id, provider, provider_uid, email)
         VALUES (?, ?, ?, ?)`
      ).run(existingByEmail.id, params.provider, params.providerUid, cleanEmail);
      const refreshed = db
        .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE id = ?`)
        .get(existingByEmail.id) as Record<string, unknown>;
      return { userRow: refreshed, isNew: false };
    }

    // 3. Create new verified customer account (or admin only if in ADMIN_EMAILS)
    const initialRole = isAdminEmail(cleanEmail) ? 'admin' : 'customer';
    const randomUnusablePass = crypto.randomBytes(32).toString('hex');
    const { hash, salt } = hashPassword(randomUnusablePass);
    const inserted = db
      .prepare(
        `INSERT INTO users (
          name, email, phone, password_hash, password_salt, role,
          country, country_code, dial_code, email_verified, photo_url, auth_provider
        ) VALUES (?, ?, '', ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(
        displayName,
        cleanEmail,
        hash,
        salt,
        initialRole,
        params.country || 'India',
        params.countryCode || 'IN',
        params.dialCode || '+91',
        photoUrl,
        params.provider
      );
    const newId = Number(inserted.lastInsertRowid);
    db.prepare(
      `INSERT INTO user_identities (user_id, provider, provider_uid, email)
       VALUES (?, ?, ?, ?)`
    ).run(newId, params.provider, params.providerUid, cleanEmail);
    const created = db
      .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE id = ?`)
      .get(newId) as Record<string, unknown>;
    return { userRow: created, isNew: true };
  })();
}

// Server-verified Firebase Google OAuth sign-in
const googleAuthSchema = z.object({
  idToken: z.string().min(50).max(4096),
  country: z.string().trim().max(80).optional(),
  country_code: z.string().trim().max(10).optional(),
  dial_code: z.string().trim().max(10).optional(),
});

app.post('/api/auth/google', rateLimit(20, 60_000), async (req, res) => {
  const parsed = googleAuthSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid Google sign-in token is required.' });
    return;
  }
  try {
    const identity = await verifyFirebaseGoogleIdToken(parsed.data.idToken);
    const { userRow, isNew } = findOrCreateLinkedUser({
      provider: 'google',
      providerUid: identity.uid,
      email: identity.email,
      name: identity.name,
      photoURL: identity.picture,
      country: parsed.data.country,
      countryCode: parsed.data.country_code,
      dialCode: parsed.data.dial_code,
    });
    const session = createSession(Number(userRow.id));
    setSessionCookie(res, session.token, session.expiresAt);
    res.json({ user: serializeUserRow(userRow), token: session.token, isNew });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to verify Google sign-in.';
    res.status(401).json({ error: message });
  }
});

function issueEmailOtpRecord(email: string, purpose: 'login' | 'password_reset') {
  const targetHash = hashOtpTarget('email', email);
  const now = Date.now();
  const latest = db
    .prepare(
      `SELECT id, resend_after FROM auth_otps
       WHERE target_hash = ? AND channel = 'email' AND purpose = ?
       ORDER BY id DESC LIMIT 1`
    )
    .get(targetHash, purpose) as { id: number; resend_after: string } | undefined;

  if (latest) {
    const waitMs = new Date(latest.resend_after).getTime() - now;
    if (waitMs > 0) {
      return {
        ok: false as const,
        retryAfterSeconds: Math.ceil(waitMs / 1000),
      };
    }
  }

  const code = generateNumericOtp();
  const codeHash = hashOtpValue('email', purpose, email, code);
  const expiresAt = new Date(now + OTP_EXPIRY_MS).toISOString();
  const resendAfter = new Date(now + OTP_RESEND_COOLDOWN_MS).toISOString();

  // Invalidate prior unused OTPs for this target & purpose
  db.prepare(
    `UPDATE auth_otps SET consumed_at = datetime('now')
     WHERE target_hash = ? AND channel = 'email' AND purpose = ? AND consumed_at IS NULL`
  ).run(targetHash, purpose);

  const inserted = db
    .prepare(
      `INSERT INTO auth_otps (target_hash, channel, purpose, code_hash, expires_at, attempts, resend_after)
       VALUES (?, 'email', ?, ?, ?, 0, ?)`
    )
    .run(targetHash, purpose, codeHash, expiresAt, resendAfter);

  return {
    ok: true as const,
    otpId: Number(inserted.lastInsertRowid),
    code,
    expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
    resendAfterSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
  };
}

function verifyEmailOtpRecord(
  email: string,
  purpose: 'login' | 'password_reset',
  code: string
): { ok: true } | { ok: false; status: number; error: string } {
  const targetHash = hashOtpTarget('email', email);
  const row = db
    .prepare(
      `SELECT id, code_hash, expires_at, attempts, consumed_at
       FROM auth_otps
       WHERE target_hash = ? AND channel = 'email' AND purpose = ? AND consumed_at IS NULL
       ORDER BY id DESC LIMIT 1`
    )
    .get(targetHash, purpose) as
    | { id: number; code_hash: string; expires_at: string; attempts: number; consumed_at: string | null }
    | undefined;

  if (!row) {
    return { ok: false, status: 400, error: 'No active OTP found. Please request a new code.' };
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare(`UPDATE auth_otps SET consumed_at = datetime('now') WHERE id = ?`).run(row.id);
    return { ok: false, status: 400, error: 'OTP has expired. Please request a new code.' };
  }
  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    db.prepare(`UPDATE auth_otps SET consumed_at = datetime('now') WHERE id = ?`).run(row.id);
    return {
      ok: false,
      status: 429,
      error: 'Maximum 5 incorrect attempts reached. Please request a new OTP.',
    };
  }

  const candidateHash = hashOtpValue('email', purpose, email, code);
  if (!timingSafeHashEquals(candidateHash, row.code_hash)) {
    const nextAttempts = row.attempts + 1;
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      db.prepare(`UPDATE auth_otps SET attempts = ?, consumed_at = datetime('now') WHERE id = ?`).run(
        nextAttempts,
        row.id
      );
      return {
        ok: false,
        status: 429,
        error: 'Incorrect OTP. Maximum 5 attempts reached—please request a new OTP.',
      };
    }
    db.prepare(`UPDATE auth_otps SET attempts = ? WHERE id = ?`).run(nextAttempts, row.id);
    const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
    return {
      ok: false,
      status: 400,
      error: `Invalid OTP code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    };
  }

  db.prepare(`UPDATE auth_otps SET consumed_at = datetime('now') WHERE id = ?`).run(row.id);
  return { ok: true };
}

// Email OTP Send (requires real Brevo or Resend credentials — never returns fake OTP)
const emailOtpSendSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(120),
});

app.post('/api/auth/otp/email/send', rateLimit(10, 60_000), async (req, res) => {
  const parsed = emailOtpSendSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Enter a valid email address.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  if (!checkRateBucket(`otp-email-hourly:${email}`, 5, 60 * 60_000)) {
    res.status(429).json({
      error: 'Too many OTP requests for this email. Please wait before trying again.',
    });
    return;
  }

  const status = getEmailOtpProviderStatus();
  if (!status.configured) {
    res.status(503).json({
      error:
        'Email OTP delivery is not configured on the server yet. Please ask the store owner to add BREVO_API_KEY and MAIL_FROM, or sign in with Google.',
      code: 'EMAIL_PROVIDER_NOT_CONFIGURED',
    });
    return;
  }

  const issued = issueEmailOtpRecord(email, 'login');
  if (!issued.ok) {
    res.status(429).json({
      error: `Please wait ${issued.retryAfterSeconds}s before requesting another OTP.`,
      retryAfterSeconds: issued.retryAfterSeconds,
    });
    return;
  }

  try {
    await sendEmailOtpMessage({ toEmail: email, code: issued.code, purpose: 'login' });
    res.json({
      message: 'A 6-digit verification code has been sent to your email.',
      expiresInSeconds: issued.expiresInSeconds,
      resendAfterSeconds: issued.resendAfterSeconds,
    });
  } catch {
    // Delete unsent record so user is not blocked for 60s on provider outage
    db.prepare(`DELETE FROM auth_otps WHERE id = ?`).run(issued.otpId);
    res.status(502).json({
      error: 'Unable to send OTP email right now. Please try again in a moment or use Google Sign-In.',
    });
  }
});

// Email OTP Verify
const emailOtpVerifySchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP code.'),
  country: z.string().trim().max(80).optional(),
  country_code: z.string().trim().max(10).optional(),
  dial_code: z.string().trim().max(10).optional(),
});

app.post('/api/auth/otp/email/verify', rateLimit(20, 60_000), (req, res) => {
  const parsed = emailOtpVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Enter a valid email and 6-digit OTP.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const check = verifyEmailOtpRecord(email, 'login', parsed.data.code);
  if (!check.ok) {
    res.status(check.status).json({ error: check.error });
    return;
  }

  const { userRow, isNew } = findOrCreateLinkedUser({
    provider: 'email_otp',
    providerUid: email,
    email,
    country: parsed.data.country,
    countryCode: parsed.data.country_code,
    dialCode: parsed.data.dial_code,
  });
  const session = createSession(Number(userRow.id));
  setSessionCookie(res, session.token, session.expiresAt);
  res.json({ user: serializeUserRow(userRow), token: session.token, isNew });
});

app.post('/api/auth/logout', (req: AuthedRequest, res) => {
  if (req.sessionToken) deleteSession(req.sessionToken);
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req: AuthedRequest, res) => {
  res.json({ user: req.user ?? null });
});

const forgotSchema = z.object({ email: z.string().trim().email() });
app.post('/api/auth/forgot-password', rateLimit(10, 60_000), async (req, res) => {
  const parsed = forgotSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const status = getEmailOtpProviderStatus();
  if (!status.configured) {
    res.status(503).json({
      error:
        'Password reset email service is not configured yet. Please sign in with Continue with Google or contact support.',
      code: 'EMAIL_PROVIDER_NOT_CONFIGURED',
    });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const user = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(email) as
    | { id: number }
    | undefined;
  // Same response whether user exists or not (prevents account enumeration)
  if (!user) {
    res.json({
      message: 'If an account matches this email, a 6-digit reset code has been sent.',
      expiresInSeconds: 300,
      resendAfterSeconds: 60,
    });
    return;
  }
  const issued = issueEmailOtpRecord(email, 'password_reset');
  if (!issued.ok) {
    res.status(429).json({
      error: `Please wait ${issued.retryAfterSeconds}s before requesting another reset code.`,
      retryAfterSeconds: issued.retryAfterSeconds,
    });
    return;
  }
  try {
    await sendEmailOtpMessage({ toEmail: email, code: issued.code, purpose: 'password_reset' });
    res.json({
      message: 'If an account matches this email, a 6-digit reset code has been sent.',
      expiresInSeconds: issued.expiresInSeconds,
      resendAfterSeconds: issued.resendAfterSeconds,
    });
  } catch {
    db.prepare(`DELETE FROM auth_otps WHERE id = ?`).run(issued.otpId);
    res.status(502).json({ error: 'Unable to send reset code email right now.' });
  }
});

const resetSchema = z.object({
  email: z.string().trim().email(),
  code: z.string().trim().min(4).max(16),
  new_password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
});
app.post('/api/auth/reset-password', rateLimit(10, 60_000), (req, res) => {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reset input.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const user = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(email) as
    | { id: number }
    | undefined;
  if (!user) {
    res.status(400).json({ error: 'Invalid reset code or email.' });
    return;
  }

  let verified = false;
  if (/^\d{6}$/.test(parsed.data.code.trim())) {
    const otpCheck = verifyEmailOtpRecord(email, 'password_reset', parsed.data.code.trim());
    if (!otpCheck.ok) {
      res.status(otpCheck.status).json({ error: otpCheck.error });
      return;
    }
    verified = true;
  } else {
    const row = db
      .prepare(
        `SELECT token_hash, expires_at, used FROM password_resets
         WHERE token_hash = ? AND user_id = ? AND used = 0`
      )
      .get(hashToken(parsed.data.code.trim().toUpperCase()), user.id) as
      | { token_hash: string; expires_at: string; used: number }
      | undefined;
    if (!row || new Date(row.expires_at).getTime() < Date.now()) {
      res.status(400).json({ error: 'Reset code is invalid or expired.' });
      return;
    }
    db.prepare(`UPDATE password_resets SET used = 1 WHERE token_hash = ?`).run(row.token_hash);
    verified = true;
  }

  if (!verified) {
    res.status(400).json({ error: 'Invalid reset code or email.' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.new_password);
  db.prepare(`UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?`).run(hash, salt, user.id);
  // Revoke all old sessions after password reset
  db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(user.id);
  res.json({ message: 'Password updated successfully. You can now sign in.' });
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(28).optional().default(''),
  country: z.string().trim().max(80).optional(),
  country_code: z.string().trim().max(10).optional(),
  dial_code: z.string().trim().max(10).optional(),
  state: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  postal_code: z.string().trim().max(20).optional(),
  address: z.string().trim().max(300).optional(),
  location: locationSchema,
});
app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    return;
  }
  const d = parsed.data;
  const locationJson =
    d.location === undefined
      ? req.user!.location
        ? JSON.stringify(req.user!.location)
        : null
      : d.location && d.location.consentGiven
      ? JSON.stringify(d.location)
      : null;

  db.prepare(
    `UPDATE users SET name = ?, phone = ?, country = ?, country_code = ?, dial_code = ?,
                      state = ?, city = ?, postal_code = ?, address = ?, location_json = ?
     WHERE id = ?`
  ).run(
    d.name,
    d.phone,
    d.country ?? req.user!.country,
    d.country_code ?? req.user!.country_code,
    d.dial_code ?? req.user!.dial_code,
    d.state ?? req.user!.state,
    d.city ?? req.user!.city,
    d.postal_code ?? req.user!.postal_code,
    d.address ?? req.user!.address,
    locationJson,
    req.user!.id
  );
  const updated = db
    .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE id = ?`)
    .get(req.user!.id) as Record<string, unknown>;
  res.json({ user: serializeUserRow(updated) });
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(6).max(128),
});
app.put('/api/auth/password', requireAuth, (req: AuthedRequest, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password input.' });
    return;
  }
  const row = db
    .prepare(`SELECT password_hash, password_salt FROM users WHERE id = ?`)
    .get(req.user!.id) as { password_hash: string; password_salt: string };
  if (!verifyPassword(parsed.data.current_password, row.password_hash, row.password_salt)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.new_password);
  db.prepare(`UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?`).run(hash, salt, req.user!.id);
  // Keep current session valid while revoking all other sessions
  if (req.sessionToken) {
    db.prepare(`DELETE FROM sessions WHERE user_id = ? AND token_hash != ?`).run(
      req.user!.id,
      hashToken(req.sessionToken)
    );
  }
  res.json({ message: 'Password updated successfully.' });
});

// ---------- CART (PERSISTENT FOR AUTH USERS) ----------
function getUserCart(userId: number) {
  const rows = db
    .prepare(
      `SELECT ci.id, ci.quantity, ci.selected_color, ci.selected_size,
              p.id as product_id, p.slug, p.sku, p.name, p.price, p.original_price,
              p.discount_percent, p.stock, p.image_url, p.image_position,
              p.visual_kind, p.visual_accent, p.visual_bg, c.name as category_name
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE ci.user_id = ?
       ORDER BY ci.id DESC`
    )
    .all(userId) as Record<string, unknown>[];
  return rows;
}

app.get('/api/cart', requireAuth, (req: AuthedRequest, res) => {
  res.json({ items: getUserCart(req.user!.id) });
});

const cartAddSchema = z.object({
  product_id: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20).default(1),
  selected_color: z.string().trim().max(40).optional().default(''),
  selected_size: z.string().trim().max(30).optional().default(''),
});

app.post('/api/cart', requireAuth, (req: AuthedRequest, res) => {
  const parsed = cartAddSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cart item.' });
    return;
  }
  const prod = db.prepare(`SELECT id, stock FROM products WHERE id = ?`).get(parsed.data.product_id) as
    | { id: number; stock: number }
    | undefined;
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = db
    .prepare(
      `SELECT id, quantity FROM cart_items
       WHERE user_id = ? AND product_id = ? AND selected_color = ? AND selected_size = ?`
    )
    .get(req.user!.id, prod.id, parsed.data.selected_color, parsed.data.selected_size) as
    | { id: number; quantity: number }
    | undefined;

  if (existing) {
    const nextQty = Math.min(prod.stock, Math.min(20, existing.quantity + parsed.data.quantity));
    db.prepare(`UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?`).run(nextQty, existing.id, req.user!.id);
  } else {
    const qty = Math.min(prod.stock, parsed.data.quantity);
    if (qty < 1) {
      res.status(400).json({ error: 'This product is currently out of stock.' });
      return;
    }
    db.prepare(
      `INSERT INTO cart_items (user_id, product_id, quantity, selected_color, selected_size)
       VALUES (?, ?, ?, ?, ?)`
    ).run(req.user!.id, prod.id, qty, parsed.data.selected_color, parsed.data.selected_size);
  }
  res.json({ items: getUserCart(req.user!.id) });
});

app.post('/api/cart/sync', requireAuth, (req: AuthedRequest, res) => {
  const syncSchema = z.object({ items: z.array(cartAddSchema).max(50) });
  const parsed = syncSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cart sync payload.' });
    return;
  }
  const tx = db.transaction(() => {
    for (const item of parsed.data.items) {
      const prod = db.prepare(`SELECT id, stock FROM products WHERE id = ?`).get(item.product_id) as
        | { id: number; stock: number }
        | undefined;
      if (!prod || prod.stock < 1) continue;
      const existing = db
        .prepare(
          `SELECT id, quantity FROM cart_items
           WHERE user_id = ? AND product_id = ? AND selected_color = ? AND selected_size = ?`
        )
        .get(req.user!.id, prod.id, item.selected_color, item.selected_size) as
        | { id: number; quantity: number }
        | undefined;
      if (existing) {
        db.prepare(`UPDATE cart_items SET quantity = ? WHERE id = ?`).run(
          Math.min(prod.stock, Math.max(existing.quantity, item.quantity)),
          existing.id
        );
      } else {
        db.prepare(
          `INSERT INTO cart_items (user_id, product_id, quantity, selected_color, selected_size)
           VALUES (?, ?, ?, ?, ?)`
        ).run(req.user!.id, prod.id, Math.min(prod.stock, item.quantity), item.selected_color, item.selected_size);
      }
    }
  });
  tx();
  res.json({ items: getUserCart(req.user!.id) });
});

app.patch('/api/cart/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const qty = Number(req.body?.quantity);
  if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 20) {
    res.status(400).json({ error: 'Quantity must be between 1 and 20.' });
    return;
  }
  const item = db
    .prepare(
      `SELECT ci.id, p.stock FROM cart_items ci JOIN products p ON p.id = ci.product_id WHERE ci.id = ? AND ci.user_id = ?`
    )
    .get(id, req.user!.id) as { id: number; stock: number } | undefined;
  if (!item) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }
  const bounded = Math.min(item.stock, qty);
  db.prepare(`UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?`).run(bounded, id, req.user!.id);
  res.json({ items: getUserCart(req.user!.id) });
});

app.delete('/api/cart/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM cart_items WHERE id = ? AND user_id = ?`).run(id, req.user!.id);
  res.json({ items: getUserCart(req.user!.id) });
});

// ---------- WISHLIST ----------
app.get('/api/wishlist', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name as category_name
       FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`
    )
    .all(req.user!.id) as Record<string, unknown>[];
  const allRules = getAllProductCountryRulesGrouped();
  res.json({ items: rows.map((r) => serializeProduct(r, allRules.get(Number(r.id)))) });
});

app.post('/api/wishlist/toggle', requireAuth, (req: AuthedRequest, res) => {
  const productId = Number(req.body?.product_id);
  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  const existing = db
    .prepare(`SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?`)
    .get(req.user!.id, productId) as { id: number } | undefined;
  let added = false;
  if (existing) {
    db.prepare(`DELETE FROM wishlist_items WHERE id = ?`).run(existing.id);
  } else {
    const prod = db.prepare(`SELECT id FROM products WHERE id = ?`).get(productId);
    if (!prod) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    db.prepare(`INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)`).run(req.user!.id, productId);
    added = true;
  }
  const ids = (
    db.prepare(`SELECT product_id FROM wishlist_items WHERE user_id = ?`).all(req.user!.id) as { product_id: number }[]
  ).map((r) => r.product_id);
  res.json({ added, product_ids: ids });
});

// ---------- ADDRESSES ----------
const addressSchema = z.object({
  label: z.string().trim().min(1).max(30).default('Home'),
  full_name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(28),
  street: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pin_code: z.string().trim().regex(/^[A-Za-z0-9\s\-]{2,15}$/, 'Enter a valid postal / ZIP code.'),
  is_default: z.boolean().optional().default(false),
});

app.get('/api/addresses', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(`SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`)
    .all(req.user!.id);
  res.json({ addresses: rows });
});

app.post('/api/addresses', requireAuth, (req: AuthedRequest, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid address.' });
    return;
  }
  const tx = db.transaction(() => {
    if (parsed.data.is_default) {
      db.prepare(`UPDATE addresses SET is_default = 0 WHERE user_id = ?`).run(req.user!.id);
    }
    db.prepare(
      `INSERT INTO addresses (user_id, label, full_name, phone, street, city, state, pin_code, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      req.user!.id,
      parsed.data.label,
      parsed.data.full_name,
      parsed.data.phone,
      parsed.data.street,
      parsed.data.city,
      parsed.data.state,
      parsed.data.pin_code,
      parsed.data.is_default ? 1 : 0
    );
  });
  tx();
  const rows = db
    .prepare(`SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`)
    .all(req.user!.id);
  res.status(201).json({ addresses: rows });
});

app.patch('/api/addresses/:id/default', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const tx = db.transaction(() => {
    db.prepare(`UPDATE addresses SET is_default = 0 WHERE user_id = ?`).run(req.user!.id);
    db.prepare(`UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?`).run(id, req.user!.id);
  });
  tx();
  const rows = db
    .prepare(`SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`)
    .all(req.user!.id);
  res.json({ addresses: rows });
});

app.delete('/api/addresses/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM addresses WHERE id = ? AND user_id = ?`).run(id, req.user!.id);
  const rows = db
    .prepare(`SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`)
    .all(req.user!.id);
  res.json({ addresses: rows });
});

// ---------- COUPON VALIDATION ----------
app.post('/api/coupons/apply', (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const subtotal = Number(req.body?.subtotal) || 0;
  if (!code) {
    res.status(400).json({ error: 'Please enter a coupon code.' });
    return;
  }
  const coupon = db.prepare(`SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1`).get(code) as
    | {
        code: string;
        description: string;
        discount_type: string;
        discount_value: number;
        min_order: number;
        max_discount: number;
      }
    | undefined;
  if (!coupon) {
    res.status(404).json({ error: 'Coupon code is invalid or expired.' });
    return;
  }
  if (subtotal < coupon.min_order) {
    res.status(400).json({
      error: `Minimum order of ₹${coupon.min_order.toLocaleString('en-IN')} required for ${coupon.code}.`,
    });
    return;
  }
  res.json({ coupon });
});

// ---------- ORDERS & SIMULATED CHECKOUT ----------
const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, 'Enter full name.').max(80),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{7,25}$/, 'Enter a valid international phone number.'),
  email: z.string().trim().email('Enter a valid email address.'),
  country: z.string().trim().min(2).max(80).optional().default('India'),
  country_code: z.string().trim().min(2).max(10).optional().default('IN'),
  currency: z.string().trim().min(3).max(6).optional(),
  street: z.string().trim().min(5, 'Enter complete delivery address.').max(250),
  city: z.string().trim().min(2, 'Enter city.').max(80),
  state: z.string().trim().min(2, 'Enter state / province.').max(80),
  pin_code: z.string().trim().regex(/^[A-Za-z0-9\s\-]{2,15}$/, 'Enter a valid postal / ZIP code.'),
  location: locationSchema,
  notes: z.string().trim().max(300).optional().default(''),
  payment_method: z.enum(['cod', 'upi', 'card']),
  coupon_code: z.string().trim().max(30).optional().nullable(),
  save_address: z.boolean().optional().default(false),
  idempotency_key: z.string().trim().min(8).max(80).optional(),
  items: z
    .array(
      z.object({
        product_id: z.number().int().positive(),
        quantity: z.number().int().min(1).max(20),
        selected_color: z.string().trim().max(40).optional().default(''),
        selected_size: z.string().trim().max(30).optional().default(''),
      })
    )
    .min(1, 'Your cart is empty.'),
});

app.post('/api/orders', requireAuth, rateLimit(20, 60_000), (req: AuthedRequest, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please check checkout fields.' });
    return;
  }
  const data = parsed.data;
  const country = getCountryByCode(data.country_code);
  if (!country.supported || data.country_code === 'OTHER') {
    res.status(400).json({
      error: 'Delivery is currently unavailable to the selected country. Please choose a supported destination.',
    });
    return;
  }

  // Prevent duplicate orders from double-taps or network retries
  if (data.idempotency_key) {
    const prevOrder = db
      .prepare(`SELECT * FROM orders WHERE idempotency_key = ? AND user_id = ?`)
      .get(data.idempotency_key, req.user!.id) as Record<string, unknown> | undefined;
    if (prevOrder) {
      const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(prevOrder.id);
      const payment = db.prepare(`SELECT * FROM payments WHERE order_id = ?`).get(prevOrder.id);
      res.status(200).json({ order: { ...serializeOrderRow(prevOrder), items, payment }, deduplicated: true });
      return;
    }
  }

  try {
    const orderRecord = db.transaction(() => {
      const verifiedItems: {
        product_id: number;
        name: string;
        sku: string;
        price: number;
        original_price: number;
        quantity: number;
        selected_color: string;
        selected_size: string;
        image_url: string | null;
        image_position: string;
        visual_kind: string;
        visual_accent: string;
        visual_bg: string;
      }[] = [];

      for (const reqItem of data.items) {
        const prod = db.prepare(`SELECT * FROM products WHERE id = ?`).get(reqItem.product_id) as
          | {
              id: number;
              name: string;
              sku: string;
              price: number;
              original_price: number;
              stock: number;
              image_url: string | null;
              image_position: string;
              visual_kind: string;
              visual_accent: string;
              visual_bg: string;
            }
          | undefined;
        if (!prod) throw new Error(`A product in your cart is no longer available.`);
        if (prod.stock < reqItem.quantity) {
          throw new Error(`Only ${prod.stock} left in stock for ${prod.name}.`);
        }
        verifiedItems.push({
          product_id: prod.id,
          name: prod.name,
          sku: prod.sku,
          price: prod.price,
          original_price: prod.original_price,
          quantity: reqItem.quantity,
          selected_color: reqItem.selected_color,
          selected_size: reqItem.selected_size,
          image_url: prod.image_url,
          image_position: prod.image_position || 'center',
          visual_kind: prod.visual_kind,
          visual_accent: prod.visual_accent,
          visual_bg: prod.visual_bg,
        });
      }

      const pricing = computePricing(verifiedItems, data.coupon_code, data.country_code);
      const orderNum = `LUX-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
      const deliveryWindowDays = country.code === 'IN' ? 4 : 8;
      const estDate = new Date(Date.now() + deliveryWindowDays * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      const paymentStatus = data.payment_method === 'cod' ? 'Pay on Delivery' : 'Pending Verification';
      const locationJson =
        data.location && data.location.consentGiven ? JSON.stringify(data.location) : null;

      const insertOrder = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, customer_name, phone, email,
            country, country_code, currency, location_json,
            street, city, state, pin_code, notes,
            payment_method, payment_status,
            subtotal, product_savings, coupon_code, coupon_discount,
            delivery_charge, total_amount, status, estimated_delivery, idempotency_key
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Order Placed', ?, ?)`
        )
        .run(
          orderNum,
          req.user!.id,
          data.customer_name,
          data.phone,
          data.email,
          country.name,
          country.code,
          country.currency,
          locationJson,
          data.street,
          data.city,
          data.state,
          data.pin_code,
          data.notes,
          data.payment_method,
          paymentStatus,
          pricing.subtotal,
          pricing.product_savings,
          pricing.coupon_code,
          pricing.coupon_discount,
          pricing.delivery_charge,
          pricing.total_amount,
          estDate,
          data.idempotency_key ?? null
        );

      const orderId = Number(insertOrder.lastInsertRowid);
      const insertItem = db.prepare(
        `INSERT INTO order_items (
          order_id, product_id, product_name, sku, image_url, image_position,
          visual_kind, visual_accent, visual_bg, selected_color, selected_size,
          quantity, unit_price, original_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const decrementStock = db.prepare(`UPDATE products SET stock = stock - ? WHERE id = ?`);

      for (const item of verifiedItems) {
        insertItem.run(
          orderId,
          item.product_id,
          item.name,
          item.sku,
          item.image_url,
          item.image_position,
          item.visual_kind,
          item.visual_accent,
          item.visual_bg,
          item.selected_color,
          item.selected_size,
          item.quantity,
          item.price,
          item.original_price
        );
        decrementStock.run(item.quantity, item.product_id);
      }

      const txnRef = `TXN-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
      db.prepare(
        `INSERT INTO payments (order_id, transaction_ref, method, amount, status, demo_note)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        orderId,
        txnRef,
        data.payment_method,
        pricing.total_amount,
        paymentStatus,
        'Simulated college project transaction — no real banking details processed.'
      );

      if (data.save_address) {
        db.prepare(
          `INSERT INTO addresses (user_id, label, full_name, phone, street, city, state, pin_code, is_default)
           VALUES (?, 'Shipping', ?, ?, ?, ?, ?, ?, 0)`
        ).run(req.user!.id, data.customer_name, data.phone, data.street, data.city, data.state, data.pin_code);
      }

      // Clear server-side cart for this user
      db.prepare(`DELETE FROM cart_items WHERE user_id = ?`).run(req.user!.id);

      const order = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(orderId) as Record<string, unknown>;
      const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(orderId);
      const payment = db.prepare(`SELECT * FROM payments WHERE order_id = ?`).get(orderId);
      return { ...serializeOrderRow(order), items, payment };
    })();

    res.status(201).json({ order: orderRecord });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to place order.' });
  }
});

app.get('/api/orders', requireAuth, (req: AuthedRequest, res) => {
  const orders = db
    .prepare(`SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC`)
    .all(req.user!.id) as Record<string, unknown>[];
  const findItems = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`);
  const findPayment = db.prepare(`SELECT * FROM payments WHERE order_id = ?`);
  const hydrated = orders.map((o) => ({
    ...serializeOrderRow(o),
    items: findItems.all(o.id),
    payment: findPayment.get(o.id) ?? null,
  }));
  res.json({ orders: hydrated });
});

app.get('/api/orders/:orderNumber', requireAuth, (req: AuthedRequest, res) => {
  const order = db
    .prepare(`SELECT * FROM orders WHERE order_number = ? AND user_id = ?`)
    .get(req.params.orderNumber, req.user!.id) as Record<string, unknown> | undefined;
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(order.id);
  const payment = db.prepare(`SELECT * FROM payments WHERE order_id = ?`).get(order.id);
  res.json({ order: { ...serializeOrderRow(order), items, payment } });
});

app.post('/api/orders/:id/cancel', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const order = db
    .prepare(`SELECT * FROM orders WHERE id = ? AND user_id = ?`)
    .get(id, req.user!.id) as { id: number; status: string } | undefined;
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (!['Order Placed', 'Confirmed', 'Order Confirmed', 'Processing'].includes(order.status)) {
    res.status(400).json({ error: 'Orders that have shipped cannot be cancelled.' });
    return;
  }
  const tx = db.transaction(() => {
    db.prepare(`UPDATE orders SET status = 'Cancelled' WHERE id = ?`).run(order.id);
    const items = db
      .prepare(`SELECT product_id, quantity FROM order_items WHERE order_id = ?`)
      .all(order.id) as { product_id: number | null; quantity: number }[];
    const restock = db.prepare(`UPDATE products SET stock = stock + ? WHERE id = ?`);
    for (const i of items) {
      if (i.product_id) restock.run(i.quantity, i.product_id);
    }
  });
  tx();
  const updated = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(order.id) as Record<string, unknown>;
  const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(order.id);
  res.json({ order: { ...serializeOrderRow(updated), items } });
});

// ---------- NEWSLETTER & CONTACT ----------
app.post('/api/newsletter', rateLimit(10, 60_000), (req, res) => {
  const parsed = z.object({ email: z.string().trim().email('Enter a valid email address.') }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email.' });
    return;
  }
  db.prepare(`INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)`).run(parsed.data.email.toLowerCase());
  res.status(201).json({ message: 'Thank you for subscribing to LUXORA updates.' });
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  subject: z.string().trim().min(2).max(120),
  message: z.string().trim().min(8).max(1000),
});
app.post('/api/contact', rateLimit(10, 60_000), (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete all fields.' });
    return;
  }
  db.prepare(`INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)`).run(
    parsed.data.name,
    parsed.data.email.toLowerCase(),
    parsed.data.subject,
    parsed.data.message
  );
  res.status(201).json({ message: 'Message received. Our team will respond within 24 hours.' });
});

registerAdminRoutes(app, serializeProduct, serializeOrderRow, serializeUserRow);

// Return JSON 404 for unknown /api/* routes instead of SPA HTML
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Error handler for API
app.use('/api', (err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

// ---------- VITE DEV / STATIC PROD ----------
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function start() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) res.sendFile(indexFile);
      else res.status(404).send('Build output not found.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUXORA server running on http://localhost:${PORT}`);
  });
}

start();
