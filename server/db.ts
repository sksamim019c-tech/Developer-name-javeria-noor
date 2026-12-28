import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const dbPath = process.env.LUXORA_DB_PATH
  ? path.resolve(process.env.LUXORA_DB_PATH)
  : path.join(dataDir, 'luxora.db');

export const backupsDir = path.resolve(process.cwd(), 'backups');
if (!fs.existsSync(backupsDir)) {
  fs.mkdirSync(backupsDir, { recursive: true });
}

export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export async function createSafeBackup(): Promise<{
  filename: string;
  sizeBytes: number;
  createdAt: string;
}> {
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `luxora-backup-${stamp}.db`;
  const targetPath = path.join(backupsDir, filename);
  await db.backup(targetPath);
  const stat = fs.statSync(targetPath);
  return {
    filename,
    sizeBytes: stat.size,
    createdAt: new Date().toISOString(),
  };
}

export function getDatabaseStats() {
  const safeCount = (table: string) => {
    try {
      const row = db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as { c: number };
      return Number(row?.c || 0);
    } catch {
      return 0;
    }
  };
  const journalMode = db.pragma('journal_mode', { simple: true });
  const backups = fs.existsSync(backupsDir)
    ? fs
        .readdirSync(backupsDir)
        .filter((f) => f.endsWith('.db'))
        .map((f) => {
          const stat = fs.statSync(path.join(backupsDir, f));
          return {
            filename: f,
            sizeBytes: stat.size,
            modifiedAt: stat.mtime.toISOString(),
          };
        })
        .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt))
        .slice(0, 10)
    : [];
  return {
    engine: 'SQLite (WAL)',
    journalMode: String(journalMode),
    sourceOfTruth: 'SQLite Backend (data/luxora.db)',
    counts: {
      users: safeCount('users'),
      products: safeCount('products'),
      categories: safeCount('categories'),
      orders: safeCount('orders'),
      payments: safeCount('payments'),
      reviews: safeCount('reviews'),
      coupons: safeCount('coupons'),
      banners: safeCount('banners'),
      countries: safeCount('country_configs'),
    },
    backups,
  };
}

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      original_price REAL NOT NULL,
      price REAL NOT NULL,
      discount_percent INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 4.5,
      review_count INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 25,
      colors_json TEXT NOT NULL DEFAULT '[]',
      sizes_json TEXT NOT NULL DEFAULT '[]',
      specs_json TEXT NOT NULL DEFAULT '{}',
      image_url TEXT,
      image_position TEXT DEFAULT 'center',
      visual_kind TEXT NOT NULL DEFAULT 'fashion',
      visual_accent TEXT NOT NULL DEFAULT '#7E67A8',
      visual_bg TEXT NOT NULL DEFAULT '#EEEAF6',
      badge TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      user_id INTEGER,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      title TEXT NOT NULL,
      comment TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity >= 1),
      selected_color TEXT NOT NULL DEFAULT '',
      selected_size TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id, selected_color, selected_size),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      label TEXT NOT NULL DEFAULT 'Home',
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      discount_type TEXT NOT NULL CHECK(discount_type IN ('percent', 'flat', 'shipping')),
      discount_value REAL NOT NULL,
      min_order REAL NOT NULL DEFAULT 0,
      max_discount REAL NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      notes TEXT DEFAULT '',
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      subtotal REAL NOT NULL,
      product_savings REAL NOT NULL DEFAULT 0,
      coupon_code TEXT,
      coupon_discount REAL NOT NULL DEFAULT 0,
      delivery_charge REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Order Placed',
      estimated_delivery TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      image_url TEXT,
      image_position TEXT DEFAULT 'center',
      visual_kind TEXT NOT NULL DEFAULT 'fashion',
      visual_accent TEXT NOT NULL DEFAULT '#7E67A8',
      visual_bg TEXT NOT NULL DEFAULT '#EEEAF6',
      selected_color TEXT NOT NULL DEFAULT '',
      selected_size TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      original_price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      transaction_ref TEXT NOT NULL UNIQUE,
      method TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL,
      demo_note TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kicker TEXT NOT NULL,
      title TEXT NOT NULL,
      accent_title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      cta_label TEXT NOT NULL,
      secondary_label TEXT,
      target_category TEXT NOT NULL,
      theme TEXT NOT NULL DEFAULT 'light',
      image_url TEXT NOT NULL,
      price_note TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  `);

  // Safe additive migrations for existing SQLite databases
  const ensureColumn = (table: string, column: string, definition: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  };

  ensureColumn('products', 'sub_category', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('products', 'gender', `TEXT NOT NULL DEFAULT 'Unisex'`);
  ensureColumn('products', 'collection_tags_json', `TEXT NOT NULL DEFAULT '[]'`);

  ensureColumn('users', 'country', `TEXT NOT NULL DEFAULT 'India'`);
  ensureColumn('users', 'country_code', `TEXT NOT NULL DEFAULT 'IN'`);
  ensureColumn('users', 'dial_code', `TEXT NOT NULL DEFAULT '+91'`);
  ensureColumn('users', 'state', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('users', 'city', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('users', 'postal_code', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('users', 'address', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('users', 'location_json', `TEXT DEFAULT NULL`);

  ensureColumn('orders', 'country', `TEXT NOT NULL DEFAULT 'India'`);
  ensureColumn('orders', 'country_code', `TEXT NOT NULL DEFAULT 'IN'`);
  ensureColumn('orders', 'currency', `TEXT NOT NULL DEFAULT 'INR'`);
  ensureColumn('orders', 'location_json', `TEXT DEFAULT NULL`);
  ensureColumn('orders', 'idempotency_key', `TEXT DEFAULT NULL`);

  // Mobiles, 360° viewer & Admin visibility columns
  ensureColumn('products', 'brand', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('products', 'os_type', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('products', 'ram_gb', `INTEGER NOT NULL DEFAULT 0`);
  ensureColumn('products', 'storage_gb', `INTEGER NOT NULL DEFAULT 0`);
  ensureColumn('products', 'gallery_json', `TEXT NOT NULL DEFAULT '[]'`);
  ensureColumn('products', 'frames_360_json', `TEXT NOT NULL DEFAULT '[]'`);
  ensureColumn('products', 'model_3d_url', `TEXT DEFAULT NULL`);
  ensureColumn('products', 'is_hidden', `INTEGER NOT NULL DEFAULT 0`);
  ensureColumn('products', 'offer_terms', `TEXT NOT NULL DEFAULT ''`);

  // Country-wise shopping, offers & storefront controls
  ensureColumn('coupons', 'country_codes', `TEXT NOT NULL DEFAULT 'ALL'`);

  // Multi-method authentication columns (additive, preserves all existing accounts & roles)
  ensureColumn('users', 'email_verified', `INTEGER NOT NULL DEFAULT 0`);
  ensureColumn('users', 'photo_url', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('users', 'auth_provider', `TEXT NOT NULL DEFAULT 'local'`);

  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL;

    CREATE TABLE IF NOT EXISTS user_identities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      provider TEXT NOT NULL,
      provider_uid TEXT NOT NULL,
      email TEXT DEFAULT NULL,
      verified_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(provider, provider_uid),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_user_identities_user ON user_identities(user_id);

    CREATE TABLE IF NOT EXISTS auth_otps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      target_hash TEXT NOT NULL,
      channel TEXT NOT NULL,
      purpose TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      resend_after TEXT NOT NULL,
      consumed_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_auth_otps_lookup ON auth_otps(target_hash, channel, purpose);

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS country_configs (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      flag TEXT NOT NULL,
      dial_code TEXT NOT NULL,
      currency TEXT NOT NULL,
      currency_symbol TEXT NOT NULL,
      rate_from_inr REAL NOT NULL,
      shipping_inr REAL NOT NULL DEFAULT 99,
      free_shipping_above_inr REAL NOT NULL DEFAULT 999,
      delivery_days TEXT NOT NULL DEFAULT '3–5 business days',
      timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
      offer_headline TEXT NOT NULL DEFAULT '',
      offer_code TEXT NOT NULL DEFAULT '',
      available INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_country_rules (
      product_id INTEGER NOT NULL,
      country_code TEXT NOT NULL,
      local_price REAL DEFAULT NULL,
      local_original_price REAL DEFAULT NULL,
      available INTEGER NOT NULL DEFAULT 1,
      offer_note TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (product_id, country_code),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
  `);

  const upsertDefaultSetting = db.prepare(`INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)`);
  upsertDefaultSetting.run('enable_similar_products', 'true');
  upsertDefaultSetting.run('enable_more_offers', 'true');
  upsertDefaultSetting.run('enable_animations', 'true');
  upsertDefaultSetting.run('enable_country_bar', 'true');
  upsertDefaultSetting.run('animation_speed', 'normal');
  upsertDefaultSetting.run('mobile_offers_headline', 'Genuine Bank, Exchange & No-Cost EMI Deals');
}
