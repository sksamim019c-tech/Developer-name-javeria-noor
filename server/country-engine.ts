import { db } from './db.ts';

export interface DbCountryConfig {
  code: string;
  name: string;
  flag: string;
  dial_code: string;
  currency: string;
  currency_symbol: string;
  rate_from_inr: number;
  shipping_inr: number;
  free_shipping_above_inr: number;
  delivery_days: string;
  timezone: string;
  offer_headline: string;
  offer_code: string;
  available: number;
  sort_order: number;
}

export interface ProductCountryRule {
  product_id: number;
  country_code: string;
  local_price: number | null;
  local_original_price: number | null;
  available: number;
  offer_note: string;
}

const DEFAULT_COUNTRY_CONFIGS: DbCountryConfig[] = [
  {
    code: 'IN', name: 'India', flag: '🇮🇳', dial_code: '+91', currency: 'INR', currency_symbol: '₹',
    rate_from_inr: 1, shipping_inr: 99, free_shipping_above_inr: 999,
    delivery_days: '2–5 business days', timezone: 'Asia/Kolkata',
    offer_headline: 'Flat ₹500 off above ₹3,499 with FESTIVE500 · Free shipping above ₹999', offer_code: 'FESTIVE500',
    available: 1, sort_order: 1,
  },
  {
    code: 'PK', name: 'Pakistan', flag: '🇵🇰', dial_code: '+92', currency: 'PKR', currency_symbol: 'Rs ',
    rate_from_inr: 3.3, shipping_inr: 499, free_shipping_above_inr: 6999,
    delivery_days: '4–8 business days', timezone: 'Asia/Karachi',
    offer_headline: 'Pakistan Special: 20% off with LUXORA20 · Free shipping on orders over Rs 23,100', offer_code: 'LUXORA20',
    available: 1, sort_order: 2,
  },
  {
    code: 'BD', name: 'Bangladesh', flag: '🇧🇩', dial_code: '+880', currency: 'BDT', currency_symbol: '৳',
    rate_from_inr: 1.42, shipping_inr: 549, free_shipping_above_inr: 7499,
    delivery_days: '5–9 business days', timezone: 'Asia/Dhaka',
    offer_headline: '10% welcome discount on your first order with WELCOME10', offer_code: 'WELCOME10',
    available: 1, sort_order: 3,
  },
  {
    code: 'NP', name: 'Nepal', flag: '🇳🇵', dial_code: '+977', currency: 'NPR', currency_symbol: 'रू',
    rate_from_inr: 1.6, shipping_inr: 399, free_shipping_above_inr: 5999,
    delivery_days: '4–7 business days', timezone: 'Asia/Kathmandu',
    offer_headline: 'Cross-border express shipping · Use WELCOME10 for 10% off', offer_code: 'WELCOME10',
    available: 1, sort_order: 4,
  },
  {
    code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', dial_code: '+971', currency: 'AED', currency_symbol: 'AED ',
    rate_from_inr: 0.044, shipping_inr: 899, free_shipping_above_inr: 11999,
    delivery_days: '4–7 business days', timezone: 'Asia/Dubai',
    offer_headline: 'UAE Express: 20% off festive & designer styles with LUXORA20', offer_code: 'LUXORA20',
    available: 1, sort_order: 5,
  },
  {
    code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', dial_code: '+966', currency: 'SAR', currency_symbol: 'SAR ',
    rate_from_inr: 0.045, shipping_inr: 949, free_shipping_above_inr: 12999,
    delivery_days: '5–9 business days', timezone: 'Asia/Riyadh',
    offer_headline: 'KSA Worldwide Delivery · Use LUXORA20 for 20% off', offer_code: 'LUXORA20',
    available: 1, sort_order: 6,
  },
  {
    code: 'GB', name: 'United Kingdom', flag: '🇬🇧', dial_code: '+44', currency: 'GBP', currency_symbol: '£',
    rate_from_inr: 0.0094, shipping_inr: 1299, free_shipping_above_inr: 14999,
    delivery_days: '6–10 business days', timezone: 'Europe/London',
    offer_headline: 'UK Priority Courier · Save 20% with LUXORA20', offer_code: 'LUXORA20',
    available: 1, sort_order: 7,
  },
  {
    code: 'US', name: 'United States', flag: '🇺🇸', dial_code: '+1', currency: 'USD', currency_symbol: '$',
    rate_from_inr: 0.012, shipping_inr: 1499, free_shipping_above_inr: 16999,
    delivery_days: '7–12 business days', timezone: 'America/New_York',
    offer_headline: 'US Tracked Air Shipping · 20% off above $24 with LUXORA20', offer_code: 'LUXORA20',
    available: 1, sort_order: 8,
  },
  {
    code: 'CA', name: 'Canada', flag: '🇨🇦', dial_code: '+1', currency: 'CAD', currency_symbol: 'C$',
    rate_from_inr: 0.0165, shipping_inr: 1499, free_shipping_above_inr: 16999,
    delivery_days: '7–12 business days', timezone: 'America/Toronto',
    offer_headline: 'Canada Worldwide Dispatch · Save 10% with WELCOME10', offer_code: 'WELCOME10',
    available: 1, sort_order: 9,
  },
  {
    code: 'AU', name: 'Australia', flag: '🇦🇺', dial_code: '+61', currency: 'AUD', currency_symbol: 'A$',
    rate_from_inr: 0.0185, shipping_inr: 1599, free_shipping_above_inr: 17999,
    delivery_days: '8–14 business days', timezone: 'Australia/Sydney',
    offer_headline: 'Australia Air Express · Save 10% with WELCOME10', offer_code: 'WELCOME10',
    available: 1, sort_order: 10,
  },
  {
    code: 'SG', name: 'Singapore', flag: '🇸🇬', dial_code: '+65', currency: 'SGD', currency_symbol: 'S$',
    rate_from_inr: 0.016, shipping_inr: 899, free_shipping_above_inr: 11999,
    delivery_days: '5–8 business days', timezone: 'Asia/Singapore',
    offer_headline: 'Singapore Fast Dispatch · Use LUXORA20 for 20% off', offer_code: 'LUXORA20',
    available: 1, sort_order: 11,
  },
  {
    code: 'MY', name: 'Malaysia', flag: '🇲🇾', dial_code: '+60', currency: 'MYR', currency_symbol: 'RM ',
    rate_from_inr: 0.053, shipping_inr: 849, free_shipping_above_inr: 10999,
    delivery_days: '5–9 business days', timezone: 'Asia/Kuala_Lumpur',
    offer_headline: 'Malaysia Tracked Shipping · Use WELCOME10', offer_code: 'WELCOME10',
    available: 1, sort_order: 12,
  },
  {
    code: 'QA', name: 'Qatar', flag: '🇶🇦', dial_code: '+974', currency: 'QAR', currency_symbol: 'QAR ',
    rate_from_inr: 0.044, shipping_inr: 949, free_shipping_above_inr: 12999,
    delivery_days: '5–9 business days', timezone: 'Asia/Qatar',
    offer_headline: 'Qatar Express Delivery · Use LUXORA20', offer_code: 'LUXORA20',
    available: 1, sort_order: 13,
  },
  {
    code: 'DE', name: 'Germany', flag: '🇩🇪', dial_code: '+49', currency: 'EUR', currency_symbol: '€',
    rate_from_inr: 0.011, shipping_inr: 1399, free_shipping_above_inr: 15999,
    delivery_days: '7–12 business days', timezone: 'Europe/Berlin',
    offer_headline: 'EU Tracked Shipping · Save 10% with WELCOME10', offer_code: 'WELCOME10',
    available: 1, sort_order: 14,
  },
];

export function seedCountryConfigs() {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO country_configs (
      code, name, flag, dial_code, currency, currency_symbol,
      rate_from_inr, shipping_inr, free_shipping_above_inr, delivery_days,
      timezone, offer_headline, offer_code, available, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const c of DEFAULT_COUNTRY_CONFIGS) {
      insert.run(
        c.code, c.name, c.flag, c.dial_code, c.currency, c.currency_symbol,
        c.rate_from_inr, c.shipping_inr, c.free_shipping_above_inr, c.delivery_days,
        c.timezone, c.offer_headline, c.offer_code, c.available, c.sort_order
      );
    }
  });
  tx();
}

export function getAllCountryConfigs(): DbCountryConfig[] {
  return db
    .prepare(`SELECT * FROM country_configs ORDER BY sort_order ASC, name ASC`)
    .all() as DbCountryConfig[];
}

export function getCountryConfigByCode(code?: string): DbCountryConfig | undefined {
  if (!code) return undefined;
  return db
    .prepare(`SELECT * FROM country_configs WHERE UPPER(code) = ?`)
    .get(code.toUpperCase()) as DbCountryConfig | undefined;
}

export function getProductCountryRulesMap(productId?: number): Map<string, ProductCountryRule> {
  const map = new Map<string, ProductCountryRule>();
  if (!productId) return map;
  const rows = db
    .prepare(`SELECT * FROM product_country_rules WHERE product_id = ?`)
    .all(productId) as ProductCountryRule[];
  for (const r of rows) {
    map.set(r.country_code.toUpperCase(), r);
  }
  return map;
}

export function getAllProductCountryRulesGrouped(): Map<number, Record<string, ProductCountryRule>> {
  const grouped = new Map<number, Record<string, ProductCountryRule>>();
  const rows = db.prepare(`SELECT * FROM product_country_rules`).all() as ProductCountryRule[];
  for (const r of rows) {
    const existing = grouped.get(r.product_id) || {};
    existing[r.country_code.toUpperCase()] = r;
    grouped.set(r.product_id, existing);
  }
  return grouped;
}

export function isCouponValidForCountry(countryCodesRaw: string | null | undefined, countryCode?: string): boolean {
  if (!countryCode || !countryCodesRaw || countryCodesRaw.trim().toUpperCase() === 'ALL') return true;
  const target = countryCode.trim().toUpperCase();
  const raw = countryCodesRaw.trim().toUpperCase();
  if (raw.startsWith('[')) {
    try {
      const list = JSON.parse(raw) as string[];
      return list.map((s) => String(s).toUpperCase()).includes(target) || list.includes('ALL');
    } catch {
      return true;
    }
  }
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(target);
}
