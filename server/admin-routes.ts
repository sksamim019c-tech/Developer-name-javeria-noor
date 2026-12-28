import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Express, Request, Response } from 'express';
import { z } from 'zod';
import { createSafeBackup, db, getDatabaseStats } from './db.ts';
import {
  canBootstrapAdmin,
  createSession,
  hashPassword,
  isAdminEmail,
  isUserAdmin,
  requireAdmin,
  setSessionCookie,
  verifyPassword,
  type AuthedRequest,
} from './auth.ts';

const uploadsDir = path.resolve(process.cwd(), 'data', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const VALID_ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getStoreSettings() {
  const rows = db.prepare(`SELECT key, value FROM store_settings`).all() as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  const rawSpeed = map.animation_speed;
  const animation_speed: 'subtle' | 'normal' | 'reduced' =
    rawSpeed === 'subtle' || rawSpeed === 'reduced' ? rawSpeed : 'normal';
  return {
    enable_similar_products: map.enable_similar_products !== 'false',
    enable_more_offers: map.enable_more_offers !== 'false',
    enable_animations: map.enable_animations !== 'false',
    enable_country_bar: map.enable_country_bar !== 'false',
    animation_speed,
    mobile_offers_headline: map.mobile_offers_headline || 'Genuine Bank, Exchange & No-Cost EMI Deals',
  };
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function isSafeImageUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

const adminProductSchema = z.object({
  name: z.string().trim().min(2).max(140),
  sku: z.string().trim().min(2).max(40).optional(),
  category_slug: z.string().trim().min(1).max(60),
  sub_category: z.string().trim().max(80).optional().default(''),
  brand: z.string().trim().max(60).optional().default(''),
  os_type: z.enum(['android', 'ios', '']).optional().default(''),
  ram_gb: z.number().int().min(0).max(64).optional().default(0),
  storage_gb: z.number().int().min(0).max(4096).optional().default(0),
  short_description: z.string().trim().min(4).max(260),
  description: z.string().trim().min(4).max(2000),
  original_price: z.number().positive(),
  price: z.number().positive(),
  stock: z.number().int().min(0).max(100000),
  colors: z
    .array(z.object({ name: z.string().trim().min(1).max(40), hex: z.string().trim().min(4).max(20) }))
    .optional()
    .default([]),
  sizes: z.array(z.string().trim().min(1).max(40)).optional().default([]),
  specs: z.record(z.string(), z.string()).optional().default({}),
  image_url: z.string().trim().max(500).nullable().optional(),
  gallery: z.array(z.string().trim().max(500)).max(12).optional().default([]),
  frames_360: z.array(z.string().trim().max(500)).max(36).optional().default([]),
  model_3d_url: z.string().trim().max(500).nullable().optional(),
  offer_terms: z.string().trim().max(400).optional().default(''),
  badge: z.string().trim().max(40).nullable().optional(),
  is_featured: z.boolean().optional().default(false),
  is_bestseller: z.boolean().optional().default(false),
  is_new_arrival: z.boolean().optional().default(false),
  is_hidden: z.boolean().optional().default(false),
});

const ADMIN_RATE_BUCKETS = new Map<string, { count: number; resetAt: number }>();

function checkAdminRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (ADMIN_RATE_BUCKETS.size > 500) {
    for (const [k, v] of ADMIN_RATE_BUCKETS) {
      if (v.resetAt <= now) ADMIN_RATE_BUCKETS.delete(k);
    }
  }
  const existing = ADMIN_RATE_BUCKETS.get(key);
  if (!existing || existing.resetAt <= now) {
    ADMIN_RATE_BUCKETS.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) return false;
  existing.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function verifyAdminEnvPasswordHash(password: string): boolean {
  const raw = (process.env.ADMIN_PASSWORD_HASH || '').trim().replace(/^['"]|['"]$/g, '');
  if (!raw) return false;
  const parts = raw.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  if (!salt || !/^[0-9a-fA-F]{128}$/.test(hashHex)) return false;
  return verifyPassword(password, hashHex.toLowerCase(), salt);
}

const ADMIN_USER_SELECT = `
  id, name, email, phone, photo_url, email_verified, auth_provider, role,
  country, country_code, dial_code, state, city, postal_code, address, location_json,
  password_hash, password_salt, created_at
`;

export function registerAdminRoutes(
  app: Express,
  serializeProduct: (row: Record<string, unknown>) => unknown,
  serializeOrderRow: (row: Record<string, unknown>) => Record<string, unknown>,
  serializeUserRow: (row: Record<string, unknown>) => Record<string, unknown>
) {
  // Public storefront settings
  app.get('/api/settings', (_req: Request, res: Response) => {
    res.json({ settings: getStoreSettings() });
  });

  // Dedicated Admin Email + Password Login (strictly limited to authorized admins; never elevates regular customers)
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkAdminRateLimit(`admin-login:ip:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute and try again.' });
      return;
    }

    const parsed = z
      .object({
        email: z.string().trim().email(),
        password: z.string().min(1).max(256),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid admin email and password.' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    if (!checkAdminRateLimit(`admin-login:email:${email}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many login attempts for this email. Please wait a minute and try again.' });
      return;
    }

    const isAllowlistedAdmin = isAdminEmail(email);
    let row = db
      .prepare(`SELECT ${ADMIN_USER_SELECT} FROM users WHERE LOWER(email) = ?`)
      .get(email) as
      | (Record<string, unknown> & {
          id: number;
          email: string;
          role: string;
          password_hash: string;
          password_salt: string;
        })
      | undefined;

    const dbPasswordOk = Boolean(
      row && row.password_hash && row.password_salt && verifyPassword(parsed.data.password, row.password_hash, row.password_salt)
    );
    const envPasswordOk = Boolean(isAllowlistedAdmin && verifyAdminEnvPasswordHash(parsed.data.password));

    if (!dbPasswordOk && !envPasswordOk) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    if (row && !envPasswordOk && row.role !== 'admin' && !isAllowlistedAdmin) {
      res.status(403).json({ error: 'This account is a customer account and does not have admin access.' });
      return;
    }

    if (!row && envPasswordOk) {
      const { hash, salt } = hashPassword(parsed.data.password);
      const insertResult = db
        .prepare(
          `INSERT INTO users (name, email, phone, password_hash, password_salt, role, email_verified, auth_provider)
           VALUES (?, ?, '', ?, ?, 'admin', 1, 'password')`
        )
        .run('LUXORA Admin', email, hash, salt);
      row = db
        .prepare(`SELECT ${ADMIN_USER_SELECT} FROM users WHERE id = ?`)
        .get(Number(insertResult.lastInsertRowid)) as
        | (Record<string, unknown> & {
            id: number;
            email: string;
            role: string;
            password_hash: string;
            password_salt: string;
          })
        | undefined;
    } else if (row && isAllowlistedAdmin && (row.role !== 'admin' || envPasswordOk)) {
      db.prepare(`UPDATE users SET role = 'admin', email_verified = 1 WHERE id = ?`).run(row.id);
      row = db
        .prepare(`SELECT ${ADMIN_USER_SELECT} FROM users WHERE id = ?`)
        .get(row.id) as
        | (Record<string, unknown> & {
            id: number;
            email: string;
            role: string;
            password_hash: string;
            password_salt: string;
          })
        | undefined;
    }

    if (!row) {
      res.status(500).json({ error: 'Unable to initialize admin session.' });
      return;
    }

    const effectiveRole = isAdminEmail(row.email) ? 'admin' : row.role;
    const session = createSession(row.id);
    setSessionCookie(res, session.token, session.expiresAt);
    res.json({
      user: { ...serializeUserRow(row), role: effectiveRole },
      token: session.token,
    });
  });

  // One-time locked first-run Admin setup (strictly disabled once ADMIN_EMAILS is set or any admin exists)
  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkAdminRateLimit(`admin-bootstrap:ip:${ip}`, 5, 60_000)) {
      res.status(429).json({ error: 'Too many setup attempts. Please wait a minute and try again.' });
      return;
    }
    if (!canBootstrapAdmin()) {
      res.status(403).json({ error: 'Admin setup is already completed or locked by server configuration.' });
      return;
    }
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        email: z.string().trim().email().max(120),
        password: z.string().min(8, 'Admin password must be at least 8 characters.').max(128),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin setup input.' });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const { hash, salt } = hashPassword(parsed.data.password);
    try {
      const userId = db.transaction(() => {
        if (!canBootstrapAdmin()) {
          throw new Error('LOCKED');
        }
        const existing = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(email) as { id: number } | undefined;
        if (existing) {
          throw new Error('EMAIL_EXISTS');
        }
        const r = db
          .prepare(
            `INSERT INTO users (name, email, phone, password_hash, password_salt, role, email_verified, auth_provider)
             VALUES (?, ?, '', ?, ?, 'admin', 1, 'password')`
          )
          .run(parsed.data.name, email, hash, salt);
        return Number(r.lastInsertRowid);
      })();
      const session = createSession(userId);
      setSessionCookie(res, session.token, session.expiresAt);
      const row = db
        .prepare(`SELECT ${ADMIN_USER_SELECT} FROM users WHERE id = ?`)
        .get(userId) as Record<string, unknown>;
      res.status(201).json({ user: serializeUserRow(row), token: session.token });
    } catch (err) {
      if (err instanceof Error && err.message === 'LOCKED') {
        res.status(403).json({ error: 'Admin setup is already completed.' });
        return;
      }
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to complete admin setup.' });
    }
  });

  // Admin session check
  app.get('/api/admin/me', (req: AuthedRequest, res: Response) => {
    const admin = isUserAdmin(req.user);
    res.json({
      authorized: admin,
      user: req.user ?? null,
      adminConfigured: Boolean((process.env.ADMIN_EMAILS || '').trim()),
      canBootstrap: canBootstrapAdmin(),
    });
  });

  // Overview stats
  app.get('/api/admin/overview', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const totalProducts = (db.prepare(`SELECT COUNT(*) as c FROM products`).get() as { c: number }).c;
    const hiddenProducts = (db.prepare(`SELECT COUNT(*) as c FROM products WHERE is_hidden = 1`).get() as { c: number }).c;
    const mobileProducts = (db.prepare(`SELECT COUNT(*) as c FROM products p JOIN categories c ON c.id = p.category_id WHERE c.slug = 'mobiles'`).get() as { c: number }).c;
    const totalOrders = (db.prepare(`SELECT COUNT(*) as c FROM orders`).get() as { c: number }).c;
    const totalCustomers = (db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'customer'`).get() as { c: number }).c;
    const pendingPayments = (db.prepare(`SELECT COUNT(*) as c FROM payments WHERE status IN ('Pending Verification', 'Pending', 'Pay on Delivery')`).get() as { c: number }).c;
    const totalCategories = (db.prepare(`SELECT COUNT(*) as c FROM categories`).get() as { c: number }).c;
    const activeOffers = (db.prepare(`SELECT COUNT(*) as c FROM coupons WHERE active = 1`).get() as { c: number }).c;
    const revenue = (db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as s FROM orders WHERE status != 'Cancelled'`).get() as { s: number }).s;
    const categories = db.prepare(`SELECT id, slug, name, icon, description, sort_order FROM categories ORDER BY sort_order ASC`).all();
    res.json({
      stats: {
        totalProducts,
        hiddenProducts,
        mobileProducts,
        totalOrders,
        totalCustomers,
        pendingPayments,
        totalCategories,
        activeOffers,
        revenue,
      },
      categories,
      settings: getStoreSettings(),
    });
  });

  // All products (including hidden)
  app.get('/api/admin/products', requireAdmin, (req: AuthedRequest, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (category && category !== 'all') {
      clauses.push('c.slug = ?');
      params.push(category);
    }
    if (q) {
      clauses.push('(LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.brand) LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT p.*, c.slug as category_slug, c.name as category_name
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ${where}
         ORDER BY p.id DESC`
      )
      .all(...params) as Record<string, unknown>[];
    res.json({ products: rows.map(serializeProduct) });
  });

  // Create product / phone
  app.post('/api/admin/products', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = adminProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product details.' });
      return;
    }
    const d = parsed.data;
    if (!isSafeImageUrl(d.image_url) || !d.gallery.every(isSafeImageUrl) || !d.frames_360.every(isSafeImageUrl) || !isSafeImageUrl(d.model_3d_url)) {
      res.status(400).json({ error: 'Only uploaded images, local assets, or http(s) URLs are allowed.' });
      return;
    }
    const cat = db.prepare(`SELECT id FROM categories WHERE slug = ?`).get(d.category_slug) as { id: number } | undefined;
    if (!cat) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }
    const discountPercent =
      d.original_price > d.price ? Math.round(((d.original_price - d.price) / d.original_price) * 100) : 0;
    const sku = d.sku || `LUX-ADM-${crypto.randomInt(10000, 99999)}`;
    const baseSlug = slugify(d.name);
    const existingSlug = db.prepare(`SELECT id FROM products WHERE slug = ?`).get(baseSlug);
    const slug = existingSlug ? `${baseSlug}-${crypto.randomInt(100, 999)}` : baseSlug;
    const visualKind = d.category_slug === 'mobiles' ? 'phone' : 'fashion';

    const specs = { ...d.specs };
    if (d.brand && !specs.Brand) specs.Brand = d.brand;
    if (d.ram_gb > 0 && !specs.RAM) specs.RAM = `${d.ram_gb} GB`;
    if (d.storage_gb > 0 && !specs.Storage) {
      specs.Storage = d.storage_gb >= 1024 ? `${d.storage_gb / 1024} TB` : `${d.storage_gb} GB`;
    }

    try {
      const result = db
        .prepare(
          `INSERT INTO products (
            sku, slug, name, category_id, sub_category, gender, collection_tags_json,
            short_description, description, original_price, price, discount_percent,
            rating, review_count, stock, colors_json, sizes_json, specs_json,
            image_url, image_position, visual_kind, visual_accent, visual_bg,
            badge, is_featured, is_bestseller, is_new_arrival,
            brand, os_type, ram_gb, storage_gb, gallery_json, frames_360_json,
            model_3d_url, is_hidden, offer_terms
          ) VALUES (?, ?, ?, ?, ?, 'Unisex', ?, ?, ?, ?, ?, ?, 4.8, 0, ?, ?, ?, ?, ?, 'center', ?, '#5B3A9E', '#F3F0FA', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          sku,
          slug,
          d.name,
          cat.id,
          d.sub_category || (d.os_type === 'ios' ? 'iPhone' : d.os_type === 'android' ? 'Android' : ''),
          JSON.stringify([d.is_new_arrival ? 'new' : '', d.os_type].filter(Boolean)),
          d.short_description,
          d.description,
          d.original_price,
          d.price,
          discountPercent,
          d.stock,
          JSON.stringify(d.colors),
          JSON.stringify(d.sizes.length ? d.sizes : d.ram_gb && d.storage_gb ? [`${d.ram_gb}GB / ${d.storage_gb}GB`] : ['Standard']),
          JSON.stringify(specs),
          d.image_url || d.gallery[0] || null,
          visualKind,
          d.badge || null,
          d.is_featured ? 1 : 0,
          d.is_bestseller ? 1 : 0,
          d.is_new_arrival ? 1 : 0,
          d.brand,
          d.os_type,
          d.ram_gb,
          d.storage_gb,
          JSON.stringify(d.gallery),
          JSON.stringify(d.frames_360),
          d.model_3d_url || null,
          d.is_hidden ? 1 : 0,
          d.offer_terms
        );

      const created = db
        .prepare(
          `SELECT p.*, c.slug as category_slug, c.name as category_name
           FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
        )
        .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
      res.status(201).json({ product: serializeProduct(created) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create product.' });
    }
  });

  // Update product / phone (price, stock, photos, 360°, featured, hidden, offers)
  app.patch('/api/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare(`SELECT * FROM products WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const parsed = adminProductSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
      return;
    }
    const d = parsed.data;
    if (
      (d.image_url !== undefined && !isSafeImageUrl(d.image_url)) ||
      (d.gallery && !d.gallery.every(isSafeImageUrl)) ||
      (d.frames_360 && !d.frames_360.every(isSafeImageUrl)) ||
      (d.model_3d_url !== undefined && !isSafeImageUrl(d.model_3d_url))
    ) {
      res.status(400).json({ error: 'Only uploaded images, local assets, or http(s) URLs are allowed.' });
      return;
    }

    const origPrice = d.original_price ?? Number(existing.original_price);
    const salePrice = d.price ?? Number(existing.price);
    const discountPercent = origPrice > salePrice ? Math.round(((origPrice - salePrice) / origPrice) * 100) : 0;

    let catId = Number(existing.category_id);
    if (d.category_slug) {
      const cat = db.prepare(`SELECT id FROM categories WHERE slug = ?`).get(d.category_slug) as { id: number } | undefined;
      if (cat) catId = cat.id;
    }

    const mergedSpecs = d.specs
      ? d.specs
      : safeJsonParse<Record<string, string>>((existing.specs_json as string) || '{}', {});

    db.prepare(
      `UPDATE products SET
        name = ?, category_id = ?, sub_category = ?, brand = ?, os_type = ?,
        ram_gb = ?, storage_gb = ?, short_description = ?, description = ?,
        original_price = ?, price = ?, discount_percent = ?, stock = ?,
        colors_json = ?, sizes_json = ?, specs_json = ?,
        image_url = ?, gallery_json = ?, frames_360_json = ?, model_3d_url = ?,
        offer_terms = ?, badge = ?, is_featured = ?, is_bestseller = ?,
        is_new_arrival = ?, is_hidden = ?
       WHERE id = ?`
    ).run(
      d.name ?? existing.name,
      catId,
      d.sub_category ?? existing.sub_category,
      d.brand ?? existing.brand,
      d.os_type ?? existing.os_type,
      d.ram_gb ?? existing.ram_gb,
      d.storage_gb ?? existing.storage_gb,
      d.short_description ?? existing.short_description,
      d.description ?? existing.description,
      origPrice,
      salePrice,
      discountPercent,
      d.stock ?? existing.stock,
      d.colors ? JSON.stringify(d.colors) : existing.colors_json,
      d.sizes ? JSON.stringify(d.sizes) : existing.sizes_json,
      JSON.stringify(mergedSpecs),
      d.image_url !== undefined ? d.image_url : existing.image_url,
      d.gallery ? JSON.stringify(d.gallery) : existing.gallery_json,
      d.frames_360 ? JSON.stringify(d.frames_360) : existing.frames_360_json,
      d.model_3d_url !== undefined ? d.model_3d_url : existing.model_3d_url,
      d.offer_terms !== undefined ? d.offer_terms : existing.offer_terms,
      d.badge !== undefined ? d.badge : existing.badge,
      d.is_featured !== undefined ? (d.is_featured ? 1 : 0) : existing.is_featured,
      d.is_bestseller !== undefined ? (d.is_bestseller ? 1 : 0) : existing.is_bestseller,
      d.is_new_arrival !== undefined ? (d.is_new_arrival ? 1 : 0) : existing.is_new_arrival,
      d.is_hidden !== undefined ? (d.is_hidden ? 1 : 0) : existing.is_hidden,
      id
    );

    const updated = db
      .prepare(
        `SELECT p.*, c.slug as category_slug, c.name as category_name
         FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
      )
      .get(id) as Record<string, unknown>;
    res.json({ product: serializeProduct(updated) });
  });

  // Delete product (admin only)
  app.delete('/api/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
    res.json({ ok: true });
  });

  // Safe local photo upload (no paid storage!)
  app.post('/api/admin/upload', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({
        filename: z.string().trim().min(1).max(120),
        dataUrl: z.string().min(20),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }
    const match = parsed.data.dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }
    const mime = match[1].toLowerCase();
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be 4 MB or smaller.' });
      return;
    }
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const fileName = `img_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const fullPath = path.resolve(uploadsDir, fileName);
    if (!fullPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(fullPath, buf);
    res.status(201).json({ url: `/uploads/${fileName}` });
  });

  // Orders management
  app.get('/api/admin/orders', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const rows = db.prepare(`SELECT * FROM orders ORDER BY id DESC LIMIT 200`).all() as Record<string, unknown>[];
    const findItems = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`);
    const findPayment = db.prepare(`SELECT * FROM payments WHERE order_id = ?`);
    res.json({
      orders: rows.map((o) => ({
        ...serializeOrderRow(o),
        items: findItems.all(o.id),
        payment: findPayment.get(o.id) ?? null,
      })),
    });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const parsed = z.object({ status: z.enum(VALID_ORDER_STATUSES) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const order = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).run(parsed.data.status, id);
    const updated = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as Record<string, unknown>;
    const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(id);
    res.json({ order: { ...serializeOrderRow(updated), items } });
  });

  // Banners management
  app.get('/api/admin/banners', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({ banners: db.prepare(`SELECT * FROM banners ORDER BY sort_order ASC`).all() });
  });

  app.patch('/api/admin/banners/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        kicker: z.string().trim().min(1).max(60).optional(),
        title: z.string().trim().min(1).max(80).optional(),
        accent_title: z.string().trim().min(1).max(80).optional(),
        subtitle: z.string().trim().min(1).max(200).optional(),
        cta_label: z.string().trim().min(1).max(40).optional(),
        image_url: z.string().trim().max(500).optional(),
        price_note: z.string().trim().max(80).nullable().optional(),
        active: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid banner update.' });
      return;
    }
    const existing = db.prepare(`SELECT * FROM banners WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Banner not found.' });
      return;
    }
    const d = parsed.data;
    if (d.image_url !== undefined && !isSafeImageUrl(d.image_url)) {
      res.status(400).json({ error: 'Invalid banner image URL.' });
      return;
    }
    db.prepare(
      `UPDATE banners SET kicker = ?, title = ?, accent_title = ?, subtitle = ?, cta_label = ?, image_url = ?, price_note = ?, active = ? WHERE id = ?`
    ).run(
      d.kicker ?? existing.kicker,
      d.title ?? existing.title,
      d.accent_title ?? existing.accent_title,
      d.subtitle ?? existing.subtitle,
      d.cta_label ?? existing.cta_label,
      d.image_url ?? existing.image_url,
      d.price_note !== undefined ? d.price_note : existing.price_note,
      d.active !== undefined ? (d.active ? 1 : 0) : existing.active,
      id
    );
    res.json({ banner: db.prepare(`SELECT * FROM banners WHERE id = ?`).get(id) });
  });

  // Coupons / Offers management
  app.get('/api/admin/coupons', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({ coupons: db.prepare(`SELECT * FROM coupons ORDER BY min_order ASC`).all() });
  });

  app.post('/api/admin/coupons', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({
        code: z.string().trim().min(3).max(24).toUpperCase(),
        description: z.string().trim().min(3).max(160),
        discount_type: z.enum(['percent', 'flat', 'shipping']),
        discount_value: z.number().min(0),
        min_order: z.number().min(0).default(0),
        max_discount: z.number().min(0).default(0),
        country_codes: z.string().trim().max(120).default('ALL'),
        active: z.boolean().default(true),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid offer details.' });
      return;
    }
    const c = parsed.data;
    const normCountries = c.country_codes ? c.country_codes.toUpperCase() : 'ALL';
    db.prepare(
      `INSERT OR REPLACE INTO coupons (code, description, discount_type, discount_value, min_order, max_discount, country_codes, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(c.code, c.description, c.discount_type, c.discount_value, c.min_order, c.max_discount, normCountries, c.active ? 1 : 0);
    res.status(201).json({ coupon: db.prepare(`SELECT * FROM coupons WHERE code = ?`).get(c.code) });
  });

  app.patch('/api/admin/coupons/:code', requireAdmin, (req: AuthedRequest, res: Response) => {
    const code = req.params.code.toUpperCase();
    const parsed = z
      .object({
        active: z.boolean().optional(),
        country_codes: z.string().trim().max(120).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid coupon update.' });
      return;
    }
    const existing = db.prepare(`SELECT * FROM coupons WHERE UPPER(code) = ?`).get(code) as
      | { active: number; country_codes: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    const nextActive = parsed.data.active !== undefined ? (parsed.data.active ? 1 : 0) : existing.active;
    const nextCountries = parsed.data.country_codes ? parsed.data.country_codes.toUpperCase() : existing.country_codes || 'ALL';
    db.prepare(`UPDATE coupons SET active = ?, country_codes = ? WHERE UPPER(code) = ?`).run(
      nextActive,
      nextCountries,
      code
    );
    res.json({ coupon: db.prepare(`SELECT * FROM coupons WHERE UPPER(code) = ?`).get(code) });
  });

  // Country-wise pricing, shipping, delivery time, offers & availability
  app.get('/api/admin/countries', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({
      countries: db.prepare(`SELECT * FROM country_configs ORDER BY sort_order ASC, name ASC`).all(),
    });
  });

  app.patch('/api/admin/countries/:code', requireAdmin, (req: AuthedRequest, res: Response) => {
    const code = req.params.code.trim().toUpperCase();
    const existing = db.prepare(`SELECT * FROM country_configs WHERE UPPER(code) = ?`).get(code) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Country not found.' });
      return;
    }
    const parsed = z
      .object({
        rate_from_inr: z.number().positive().max(10000).optional(),
        shipping_inr: z.number().min(0).max(100000).optional(),
        free_shipping_above_inr: z.number().min(0).max(1000000).optional(),
        delivery_days: z.string().trim().min(2).max(60).optional(),
        timezone: z.string().trim().min(2).max(60).optional(),
        offer_headline: z.string().trim().max(180).optional(),
        offer_code: z.string().trim().max(24).optional(),
        available: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid country settings.' });
      return;
    }
    const d = parsed.data;
    db.prepare(
      `UPDATE country_configs SET
        rate_from_inr = ?, shipping_inr = ?, free_shipping_above_inr = ?,
        delivery_days = ?, timezone = ?, offer_headline = ?, offer_code = ?,
        available = ?, updated_at = datetime('now')
       WHERE UPPER(code) = ?`
    ).run(
      d.rate_from_inr ?? existing.rate_from_inr,
      d.shipping_inr ?? existing.shipping_inr,
      d.free_shipping_above_inr ?? existing.free_shipping_above_inr,
      d.delivery_days ?? existing.delivery_days,
      d.timezone ?? existing.timezone,
      d.offer_headline !== undefined ? d.offer_headline : existing.offer_headline,
      d.offer_code !== undefined ? d.offer_code.toUpperCase() : existing.offer_code,
      d.available !== undefined ? (d.available ? 1 : 0) : existing.available,
      code
    );
    res.json({
      country: db.prepare(`SELECT * FROM country_configs WHERE UPPER(code) = ?`).get(code),
    });
  });

  // Per-product country overrides (custom local price, availability & offer note)
  app.get('/api/admin/products/:id/country-rules', requireAdmin, (req: AuthedRequest, res: Response) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const rules = db
      .prepare(`SELECT * FROM product_country_rules WHERE product_id = ? ORDER BY country_code ASC`)
      .all(productId);
    res.json({ rules });
  });

  app.put('/api/admin/products/:id/country-rules', requireAdmin, (req: AuthedRequest, res: Response) => {
    const productId = Number(req.params.id);
    const exists = db.prepare(`SELECT id FROM products WHERE id = ?`).get(productId);
    if (!exists) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const parsed = z
      .object({
        country_code: z.string().trim().min(2).max(5).toUpperCase(),
        local_price: z.number().positive().nullable().optional(),
        local_original_price: z.number().positive().nullable().optional(),
        available: z.boolean().default(true),
        offer_note: z.string().trim().max(180).optional().default(''),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid country rule.' });
      return;
    }
    const r = parsed.data;
    db.prepare(
      `INSERT INTO product_country_rules (product_id, country_code, local_price, local_original_price, available, offer_note)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(product_id, country_code) DO UPDATE SET
         local_price = excluded.local_price,
         local_original_price = excluded.local_original_price,
         available = excluded.available,
         offer_note = excluded.offer_note`
    ).run(
      productId,
      r.country_code,
      r.local_price ?? null,
      r.local_original_price ?? null,
      r.available ? 1 : 0,
      r.offer_note
    );
    res.json({
      rules: db
        .prepare(`SELECT * FROM product_country_rules WHERE product_id = ? ORDER BY country_code ASC`)
        .all(productId),
    });
  });

  // Storefront toggles (similar products, offers, country bar, animations)
  app.patch('/api/admin/settings', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({
        enable_similar_products: z.boolean().optional(),
        enable_more_offers: z.boolean().optional(),
        enable_animations: z.boolean().optional(),
        enable_country_bar: z.boolean().optional(),
        animation_speed: z.enum(['subtle', 'normal', 'reduced']).optional(),
        mobile_offers_headline: z.string().trim().min(2).max(160).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }
    const upsert = db.prepare(
      `INSERT INTO store_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    );
    const d = parsed.data;
    if (d.enable_similar_products !== undefined) upsert.run('enable_similar_products', String(d.enable_similar_products));
    if (d.enable_more_offers !== undefined) upsert.run('enable_more_offers', String(d.enable_more_offers));
    if (d.enable_animations !== undefined) upsert.run('enable_animations', String(d.enable_animations));
    if (d.enable_country_bar !== undefined) upsert.run('enable_country_bar', String(d.enable_country_bar));
    if (d.animation_speed !== undefined) upsert.run('animation_speed', d.animation_speed);
    if (d.mobile_offers_headline !== undefined) upsert.run('mobile_offers_headline', d.mobile_offers_headline);
    res.json({ settings: getStoreSettings() });
  });

  // ---------- CUSTOMERS MANAGEMENT (NO PASSWORD HASHES EXPOSED) ----------
  app.get('/api/admin/customers', requireAdmin, (req: AuthedRequest, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (q) {
      clauses.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.phone) LIKE ? OR LOWER(u.city) LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.role, u.country, u.country_code,
                u.city, u.state, u.created_at,
                COUNT(o.id) as order_count,
                COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent
         FROM users u
         LEFT JOIN orders o ON o.user_id = u.id
         ${where}
         GROUP BY u.id
         ORDER BY u.id DESC
         LIMIT 250`
      )
      .all(...params);
    res.json({ customers: rows });
  });

  app.get('/api/admin/customers/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid customer ID.' });
      return;
    }
    const userRow = db
      .prepare(
        `SELECT id, name, email, phone, role, country, country_code, dial_code,
                state, city, postal_code, address, location_json, created_at
         FROM users WHERE id = ?`
      )
      .get(id) as Record<string, unknown> | undefined;
    if (!userRow) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const orders = db
      .prepare(`SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 50`)
      .all(id) as Record<string, unknown>[];
    res.json({
      customer: serializeUserRow(userRow),
      orders: orders.map((o) => serializeOrderRow(o)),
    });
  });

  app.patch('/api/admin/customers/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid customer ID.' });
      return;
    }
    const existing = db
      .prepare(`SELECT id, name, phone, role FROM users WHERE id = ?`)
      .get(id) as { id: number; name: string; phone: string; role: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80).optional(),
        phone: z.string().trim().max(28).optional(),
        role: z.enum(['customer', 'admin']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid customer update.' });
      return;
    }
    if (id === req.user?.id && parsed.data.role === 'customer') {
      res.status(400).json({ error: 'You cannot remove your own admin role.' });
      return;
    }
    db.prepare(`UPDATE users SET name = ?, phone = ?, role = ? WHERE id = ?`).run(
      parsed.data.name ?? existing.name,
      parsed.data.phone ?? existing.phone,
      parsed.data.role ?? existing.role,
      id
    );
    const updated = db
      .prepare(
        `SELECT id, name, email, phone, role, country, country_code, dial_code,
                state, city, postal_code, address, location_json, created_at
         FROM users WHERE id = ?`
      )
      .get(id) as Record<string, unknown>;
    res.json({ customer: serializeUserRow(updated) });
  });

  // ---------- CATEGORIES MANAGEMENT ----------
  app.get('/api/admin/categories', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT c.*, COUNT(p.id) as product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.id ASC`
      )
      .all();
    res.json({ categories: rows });
  });

  app.post('/api/admin/categories', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        slug: z.string().trim().min(2).max(60).optional(),
        icon: z.string().trim().min(1).max(40).optional().default('Tag'),
        description: z.string().trim().max(240).optional().default(''),
        sort_order: z.number().int().min(0).max(999).optional().default(50),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category payload.' });
      return;
    }
    const slug = slugify(parsed.data.slug || parsed.data.name);
    if (!slug) {
      res.status(400).json({ error: 'Category slug is invalid.' });
      return;
    }
    const exists = db.prepare(`SELECT id FROM categories WHERE slug = ?`).get(slug);
    if (exists) {
      res.status(409).json({ error: 'A category with this slug already exists.' });
      return;
    }
    const r = db
      .prepare(`INSERT INTO categories (slug, name, icon, description, sort_order) VALUES (?, ?, ?, ?, ?)`)
      .run(slug, parsed.data.name, parsed.data.icon, parsed.data.description, parsed.data.sort_order);
    const created = db
      .prepare(`SELECT c.*, 0 as product_count FROM categories c WHERE c.id = ?`)
      .get(Number(r.lastInsertRowid));
    res.status(201).json({ category: created });
  });

  app.patch('/api/admin/categories/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid category ID.' });
      return;
    }
    const existing = db.prepare(`SELECT * FROM categories WHERE id = ?`).get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80).optional(),
        icon: z.string().trim().min(1).max(40).optional(),
        description: z.string().trim().max(240).optional(),
        sort_order: z.number().int().min(0).max(999).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category update.' });
      return;
    }
    db.prepare(`UPDATE categories SET name = ?, icon = ?, description = ?, sort_order = ? WHERE id = ?`).run(
      parsed.data.name ?? existing.name,
      parsed.data.icon ?? existing.icon,
      parsed.data.description ?? existing.description,
      parsed.data.sort_order ?? existing.sort_order,
      id
    );
    const updated = db
      .prepare(
        `SELECT c.*, COUNT(p.id) as product_count
         FROM categories c LEFT JOIN products p ON p.category_id = c.id
         WHERE c.id = ? GROUP BY c.id`
      )
      .get(id);
    res.json({ category: updated });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid category ID.' });
      return;
    }
    const prodCount = (db.prepare(`SELECT COUNT(*) as c FROM products WHERE category_id = ?`).get(id) as { c: number }).c;
    if (prodCount > 0) {
      res.status(409).json({
        error: `Cannot delete category with ${prodCount} existing product(s). Move or hide products first.`,
      });
      return;
    }
    db.prepare(`DELETE FROM categories WHERE id = ?`).run(id);
    res.json({ ok: true });
  });

  // ---------- PAYMENTS MANAGEMENT (ATOMIC SYNC WITH ORDERS) ----------
  const VALID_PAYMENT_STATUSES = [
    'Pay on Delivery',
    'Pending Verification',
    'Pending',
    'Paid',
    'Approved',
    'Rejected',
    'Refunded',
  ] as const;

  app.get('/api/admin/payments', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT pay.id, pay.order_id, pay.transaction_ref, pay.method, pay.amount,
                pay.status, pay.demo_note, pay.created_at,
                o.order_number, o.customer_name, o.email, o.currency, o.status as order_status
         FROM payments pay
         JOIN orders o ON o.id = pay.order_id
         ORDER BY pay.id DESC
         LIMIT 250`
      )
      .all();
    res.json({ payments: rows });
  });

  app.patch('/api/admin/payments/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid payment ID.' });
      return;
    }
    const parsed = z
      .object({
        status: z.enum(VALID_PAYMENT_STATUSES),
        note: z.string().trim().max(300).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payment status.' });
      return;
    }
    const payment = db.prepare(`SELECT * FROM payments WHERE id = ?`).get(id) as
      | { id: number; order_id: number; demo_note: string }
      | undefined;
    if (!payment) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }
    db.transaction(() => {
      db.prepare(`UPDATE payments SET status = ?, demo_note = ? WHERE id = ?`).run(
        parsed.data.status,
        parsed.data.note !== undefined ? parsed.data.note : payment.demo_note,
        id
      );
      db.prepare(`UPDATE orders SET payment_status = ? WHERE id = ?`).run(parsed.data.status, payment.order_id);
    })();
    const updated = db
      .prepare(
        `SELECT pay.id, pay.order_id, pay.transaction_ref, pay.method, pay.amount,
                pay.status, pay.demo_note, pay.created_at,
                o.order_number, o.customer_name, o.email, o.currency, o.status as order_status
         FROM payments pay
         JOIN orders o ON o.id = pay.order_id
         WHERE pay.id = ?`
      )
      .get(id);
    res.json({ payment: updated });
  });

  // ---------- SYSTEM ARCHITECTURE & SAFE DATABASE BACKUP ----------
  app.get('/api/admin/system', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({ system: getDatabaseStats() });
  });

  app.post('/api/admin/backup', requireAdmin, async (_req: AuthedRequest, res: Response) => {
    try {
      const backup = await createSafeBackup();
      res.status(201).json({ backup });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to create database backup.' });
    }
  });
}
