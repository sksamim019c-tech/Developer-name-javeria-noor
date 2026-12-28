export interface CountryOption {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
  currency: string;
  currencySymbol: string;
  /** Multiply INR price by rate to show approximate local currency */
  rateFromINR: number;
  shippingINR: number;
  freeShippingAboveINR: number;
  deliveryDays: string;
  timezone: string;
  offerHeadline?: string;
  offerCode?: string;
  phoneMin: number;
  phoneMax: number;
  postalLabel: string;
  postalPlaceholder: string;
  supported: boolean;
  note?: string;
}

export const COUNTRIES: CountryOption[] = [
  {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    dialCode: '+91',
    currency: 'INR',
    currencySymbol: '₹',
    rateFromINR: 1,
    shippingINR: 99,
    freeShippingAboveINR: 999,
    deliveryDays: '2–5 business days',
    timezone: 'Asia/Kolkata',
    offerHeadline: 'Flat ₹500 off above ₹3,499 with FESTIVE500',
    offerCode: 'FESTIVE500',
    phoneMin: 10,
    phoneMax: 10,
    postalLabel: 'PIN Code',
    postalPlaceholder: '226001',
    supported: true,
  },
  {
    code: 'PK',
    name: 'Pakistan',
    flag: '🇵🇰',
    dialCode: '+92',
    currency: 'PKR',
    currencySymbol: 'Rs ',
    rateFromINR: 3.3,
    shippingINR: 499,
    freeShippingAboveINR: 6999,
    deliveryDays: '4–8 business days',
    timezone: 'Asia/Karachi',
    offerHeadline: '20% off Pakistan orders with LUXORA20',
    offerCode: 'LUXORA20',
    phoneMin: 10,
    phoneMax: 11,
    postalLabel: 'Postal Code',
    postalPlaceholder: '54000',
    supported: true,
  },
  {
    code: 'BD',
    name: 'Bangladesh',
    flag: '🇧🇩',
    dialCode: '+880',
    currency: 'BDT',
    currencySymbol: '৳',
    rateFromINR: 1.42,
    shippingINR: 549,
    freeShippingAboveINR: 7499,
    deliveryDays: '5–9 business days',
    timezone: 'Asia/Dhaka',
    offerHeadline: '10% welcome discount with WELCOME10',
    offerCode: 'WELCOME10',
    phoneMin: 10,
    phoneMax: 11,
    postalLabel: 'Postal Code',
    postalPlaceholder: '1205',
    supported: true,
  },
  {
    code: 'NP',
    name: 'Nepal',
    flag: '🇳🇵',
    dialCode: '+977',
    currency: 'NPR',
    currencySymbol: 'रू',
    rateFromINR: 1.6,
    shippingINR: 399,
    freeShippingAboveINR: 5999,
    deliveryDays: '4–7 business days',
    timezone: 'Asia/Kathmandu',
    offerHeadline: '10% off your first order with WELCOME10',
    offerCode: 'WELCOME10',
    phoneMin: 9,
    phoneMax: 10,
    postalLabel: 'Postal Code',
    postalPlaceholder: '44600',
    supported: true,
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    dialCode: '+971',
    currency: 'AED',
    currencySymbol: 'AED ',
    rateFromINR: 0.044,
    shippingINR: 899,
    freeShippingAboveINR: 11999,
    deliveryDays: '4–7 business days',
    timezone: 'Asia/Dubai',
    offerHeadline: 'UAE Express: 20% off with LUXORA20',
    offerCode: 'LUXORA20',
    phoneMin: 9,
    phoneMax: 9,
    postalLabel: 'PO Box / Postal Code',
    postalPlaceholder: '00000',
    supported: true,
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    flag: '🇸🇦',
    dialCode: '+966',
    currency: 'SAR',
    currencySymbol: 'SAR ',
    rateFromINR: 0.045,
    shippingINR: 949,
    freeShippingAboveINR: 12999,
    deliveryDays: '5–9 business days',
    timezone: 'Asia/Riyadh',
    offerHeadline: 'Save 20% with LUXORA20',
    offerCode: 'LUXORA20',
    phoneMin: 9,
    phoneMax: 9,
    postalLabel: 'Postal Code',
    postalPlaceholder: '11564',
    supported: true,
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    dialCode: '+44',
    currency: 'GBP',
    currencySymbol: '£',
    rateFromINR: 0.0094,
    shippingINR: 1299,
    freeShippingAboveINR: 14999,
    deliveryDays: '6–10 business days',
    timezone: 'Europe/London',
    offerHeadline: 'UK Tracked Courier · 20% off with LUXORA20',
    offerCode: 'LUXORA20',
    phoneMin: 10,
    phoneMax: 11,
    postalLabel: 'Postcode',
    postalPlaceholder: 'SW1A 1AA',
    supported: true,
  },
  {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    dialCode: '+1',
    currency: 'USD',
    currencySymbol: '$',
    rateFromINR: 0.012,
    shippingINR: 1499,
    freeShippingAboveINR: 16999,
    deliveryDays: '7–12 business days',
    timezone: 'America/New_York',
    offerHeadline: 'US Air Express · 20% off with LUXORA20',
    offerCode: 'LUXORA20',
    phoneMin: 10,
    phoneMax: 10,
    postalLabel: 'ZIP Code',
    postalPlaceholder: '10001',
    supported: true,
  },
  {
    code: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    dialCode: '+1',
    currency: 'CAD',
    currencySymbol: 'C$',
    rateFromINR: 0.0165,
    shippingINR: 1499,
    freeShippingAboveINR: 16999,
    deliveryDays: '7–12 business days',
    timezone: 'America/Toronto',
    offerHeadline: 'Save 10% with WELCOME10',
    offerCode: 'WELCOME10',
    phoneMin: 10,
    phoneMax: 10,
    postalLabel: 'Postal Code',
    postalPlaceholder: 'M5V 2T6',
    supported: true,
  },
  {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    dialCode: '+61',
    currency: 'AUD',
    currencySymbol: 'A$',
    rateFromINR: 0.0185,
    shippingINR: 1599,
    freeShippingAboveINR: 17999,
    deliveryDays: '8–14 business days',
    timezone: 'Australia/Sydney',
    offerHeadline: 'Save 10% with WELCOME10',
    offerCode: 'WELCOME10',
    phoneMin: 9,
    phoneMax: 9,
    postalLabel: 'Postcode',
    postalPlaceholder: '2000',
    supported: true,
  },
  {
    code: 'SG',
    name: 'Singapore',
    flag: '🇸🇬',
    dialCode: '+65',
    currency: 'SGD',
    currencySymbol: 'S$',
    rateFromINR: 0.016,
    shippingINR: 899,
    freeShippingAboveINR: 11999,
    deliveryDays: '5–8 business days',
    timezone: 'Asia/Singapore',
    offerHeadline: '20% off Singapore orders with LUXORA20',
    offerCode: 'LUXORA20',
    phoneMin: 8,
    phoneMax: 8,
    postalLabel: 'Postal Code',
    postalPlaceholder: '048583',
    supported: true,
  },
  {
    code: 'MY',
    name: 'Malaysia',
    flag: '🇲🇾',
    dialCode: '+60',
    currency: 'MYR',
    currencySymbol: 'RM ',
    rateFromINR: 0.053,
    shippingINR: 849,
    freeShippingAboveINR: 10999,
    deliveryDays: '5–9 business days',
    timezone: 'Asia/Kuala_Lumpur',
    offerHeadline: '10% off with WELCOME10',
    offerCode: 'WELCOME10',
    phoneMin: 9,
    phoneMax: 10,
    postalLabel: 'Postcode',
    postalPlaceholder: '50088',
    supported: true,
  },
  {
    code: 'QA',
    name: 'Qatar',
    flag: '🇶🇦',
    dialCode: '+974',
    currency: 'QAR',
    currencySymbol: 'QAR ',
    rateFromINR: 0.044,
    shippingINR: 949,
    freeShippingAboveINR: 12999,
    deliveryDays: '5–9 business days',
    timezone: 'Asia/Qatar',
    offerHeadline: '20% off with LUXORA20',
    offerCode: 'LUXORA20',
    phoneMin: 8,
    phoneMax: 8,
    postalLabel: 'Postal / Zone Code',
    postalPlaceholder: '00000',
    supported: true,
  },
  {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    dialCode: '+49',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromINR: 0.011,
    shippingINR: 1399,
    freeShippingAboveINR: 15999,
    deliveryDays: '7–12 business days',
    timezone: 'Europe/Berlin',
    offerHeadline: 'EU Tracked Delivery · Save 10% with WELCOME10',
    offerCode: 'WELCOME10',
    phoneMin: 9,
    phoneMax: 12,
    postalLabel: 'Postal Code',
    postalPlaceholder: '10115',
    supported: true,
  },
  {
    code: 'OTHER',
    name: 'Other Country (Delivery Unavailable)',
    flag: '🌍',
    dialCode: '+',
    currency: 'USD',
    currencySymbol: '$',
    rateFromINR: 0.012,
    shippingINR: 0,
    freeShippingAboveINR: 0,
    deliveryDays: 'Not currently supported',
    timezone: 'UTC',
    phoneMin: 7,
    phoneMax: 15,
    postalLabel: 'Postal Code',
    postalPlaceholder: 'Enter postal code',
    supported: false,
    note: 'International delivery to this region is not yet available. You can still browse and save favorites.',
  },
];

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Karachi': 'PK',
  'Asia/Dhaka': 'BD',
  'Asia/Kathmandu': 'NP',
  'Asia/Katmandu': 'NP',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Europe/London': 'GB',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Qatar': 'QA',
  'Europe/Berlin': 'DE',
};

export function detectCountryFromBrowserTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_COUNTRY[tz]) return TIMEZONE_TO_COUNTRY[tz];
  } catch {
    // ignore
  }
  return 'IN';
}

export function getCountryByCode(code?: string, liveList?: CountryOption[]): CountryOption {
  const pool = liveList && liveList.length > 0 ? liveList : COUNTRIES;
  return pool.find((c) => c.code === code) || COUNTRIES.find((c) => c.code === code) || pool[0];
}

export function mergeServerCountries(
  serverRows: Array<{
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
  }>
): CountryOption[] {
  const merged: CountryOption[] = serverRows.map((r) => {
    const fallback = COUNTRIES.find((c) => c.code === r.code) || COUNTRIES[0];
    return {
      ...fallback,
      code: r.code,
      name: r.name,
      flag: r.flag,
      dialCode: r.dial_code,
      currency: r.currency,
      currencySymbol: r.currency_symbol,
      rateFromINR: Number(r.rate_from_inr),
      shippingINR: Number(r.shipping_inr),
      freeShippingAboveINR: Number(r.free_shipping_above_inr),
      deliveryDays: r.delivery_days,
      timezone: r.timezone || fallback.timezone,
      offerHeadline: r.offer_headline || fallback.offerHeadline,
      offerCode: r.offer_code || fallback.offerCode,
      supported: Boolean(r.available),
    };
  });
  const other = COUNTRIES.find((c) => c.code === 'OTHER');
  if (other && !merged.some((c) => c.code === 'OTHER')) merged.push(other);
  return merged;
}

export function formatRawCurrencyAmount(amount: number, country: CountryOption): string {
  if (country.code === 'IN') {
    return `₹${Math.round(amount).toLocaleString('en-IN')}`;
  }
  const rounded =
    amount >= 100 ? Math.round(amount).toLocaleString('en-US') : amount.toFixed(2);
  return `${country.currencySymbol}${rounded}`;
}

export function formatLocalPrice(
  amountINR: number,
  country: CountryOption,
  overrideLocalAmount?: number | null
): string {
  if (typeof overrideLocalAmount === 'number' && Number.isFinite(overrideLocalAmount) && overrideLocalAmount > 0) {
    return formatRawCurrencyAmount(overrideLocalAmount, country);
  }
  if (country.code === 'IN') {
    return `₹${Math.round(amountINR).toLocaleString('en-IN')}`;
  }
  const converted = amountINR * country.rateFromINR;
  return formatRawCurrencyAmount(converted, country);
}

export function formatCountryLocalTime(timezone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      weekday: 'short',
    }).format(new Date());
  } catch {
    return '';
  }
}

export function getEstimatedDeliveryRange(deliveryDays: string, timezone?: string): string {
  const match = deliveryDays.match(/(\d+)\D+(\d+)/);
  if (!match) return deliveryDays;
  const minDays = Number(match[1]);
  const maxDays = Number(match[2]);
  if (!Number.isFinite(minDays) || !Number.isFinite(maxDays)) return deliveryDays;
  const now = new Date();
  const minDate = new Date(now.getTime() + minDays * 86400000);
  const maxDate = new Date(now.getTime() + maxDays * 86400000);
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'Asia/Kolkata',
      month: 'short',
      day: 'numeric',
    });
    return `${fmt.format(minDate)} – ${fmt.format(maxDate)}`;
  } catch {
    return deliveryDays;
  }
}

export function validateInternationalPhone(raw: string, country: CountryOption): boolean {
  const digits = raw.replace(/\D/g, '');
  if (!country.supported) return digits.length >= 7 && digits.length <= 15;
  return digits.length >= country.phoneMin && digits.length <= country.phoneMax;
}
