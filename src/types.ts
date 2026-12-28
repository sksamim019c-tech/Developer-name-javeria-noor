export interface Category {
  id: number;
  slug: string;
  name: string;
  icon: string;
  description: string;
  sort_order: number;
  product_count?: number;
}

export interface ColorOption {
  name: string;
  hex: string;
}

export interface ProductCountryRule {
  product_id: number;
  country_code: string;
  local_price: number | null;
  local_original_price: number | null;
  available: number;
  offer_note: string;
}

export interface CountryConfig {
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

export interface Product {
  id: number;
  sku: string;
  slug: string;
  name: string;
  category_id: number;
  category_slug: string;
  category_name: string;
  sub_category?: string;
  gender?: string;
  collection_tags?: string[];
  short_description: string;
  description: string;
  original_price: number;
  price: number;
  discount_percent: number;
  rating: number;
  review_count: number;
  stock: number;
  colors: ColorOption[];
  sizes: string[];
  specs: Record<string, string>;
  image_url: string | null;
  image_position?: string;
  visual_kind: string;
  visual_accent: string;
  visual_bg: string;
  badge: string | null;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  brand?: string;
  os_type?: 'android' | 'ios' | '';
  ram_gb?: number;
  storage_gb?: number;
  gallery?: string[];
  frames_360?: string[];
  model_3d_url?: string | null;
  is_hidden?: boolean;
  is_deleted?: boolean;
  offer_terms?: string;
  country_rules?: Record<string, ProductCountryRule>;
  firestoreId?: string;
  source?: 'sqlite' | 'firestore';
  created_at: string;
}

export interface StoreSettings {
  enable_similar_products: boolean;
  enable_more_offers: boolean;
  enable_animations: boolean;
  enable_country_bar?: boolean;
  animation_speed?: 'subtle' | 'normal' | 'reduced';
  mobile_offers_headline: string;
}

export interface Review {
  id: number;
  product_id: number;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  verified: number;
  created_at: string;
  product_name?: string;
  product_slug?: string;
}

export interface Banner {
  id: number;
  kicker: string;
  title: string;
  accent_title: string;
  subtitle: string;
  cta_label: string;
  secondary_label: string | null;
  target_category: string;
  theme: 'light' | 'purple-dark' | 'blush' | 'indigo' | string;
  image_url: string;
  price_note: string | null;
  sort_order: number;
}

export interface UserLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  capturedAt: string;
  consentGiven: boolean;
  label?: string;
}

export interface User {
  id: number | string;
  uid?: string;
  name: string;
  email: string;
  phone: string;
  photoURL?: string;
  role: string;
  authProvider?: 'google' | 'email_otp' | 'local';
  auth_provider?: string;
  email_verified?: boolean;
  country?: string;
  country_code?: string;
  dial_code?: string;
  state?: string;
  city?: string;
  postal_code?: string;
  address?: string;
  location?: UserLocation | null;
  earnings?: number;
  balance?: number;
  created_at: string;
}

export interface Address {
  id: number;
  user_id: number;
  label: string;
  full_name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pin_code: string;
  is_default: number;
}

export interface Coupon {
  code: string;
  description: string;
  discount_type: 'percent' | 'flat' | 'shipping';
  discount_value: number;
  min_order: number;
  max_discount: number;
  country_codes?: string;
}

export interface CartItem {
  id: number | string;
  product_id: number;
  slug: string;
  sku: string;
  name: string;
  price: number;
  original_price: number;
  discount_percent: number;
  stock: number;
  quantity: number;
  selected_color: string;
  selected_size: string;
  image_url: string | null;
  image_position?: string;
  visual_kind: string;
  visual_accent: string;
  visual_bg: string;
  category_name: string;
}

export interface OrderItem {
  id: number;
  product_id: number | null;
  product_name: string;
  sku: string;
  image_url: string | null;
  image_position?: string;
  visual_kind: string;
  visual_accent: string;
  visual_bg: string;
  selected_color: string;
  selected_size: string;
  quantity: number;
  unit_price: number;
  original_price: number;
}

export interface PaymentInfo {
  transaction_ref: string;
  method: string;
  amount: number;
  status: string;
  demo_note: string;
}

export interface Order {
  id: number | string;
  order_number: string;
  user_id?: string | number;
  source?: 'sqlite' | 'firestore';
  customer_name: string;
  phone: string;
  email: string;
  country?: string;
  country_code?: string;
  currency?: string;
  location?: UserLocation | null;
  street: string;
  city: string;
  state: string;
  pin_code: string;
  notes: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  product_savings: number;
  coupon_code: string | null;
  coupon_discount: number;
  delivery_charge: number;
  total_amount: number;
  status: string;
  estimated_delivery: string;
  created_at: string;
  items: OrderItem[];
  payment?: PaymentInfo | null;
}

export type AppView =
  | 'home'
  | 'shop'
  | 'mobiles'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'order-confirmation'
  | 'dashboard'
  | 'admin'
  | 'about';

export type DashboardTab =
  | 'profile'
  | 'orders'
  | 'tracking'
  | 'wishlist'
  | 'cart'
  | 'addresses'
  | 'settings';

export interface AdminCustomer {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin' | string;
  country: string;
  country_code: string;
  city: string;
  state: string;
  order_count: number;
  total_spent: number;
  created_at: string;
}

export interface AdminPayment {
  id: number;
  order_id: number;
  order_number: string;
  customer_name: string;
  email: string;
  currency: string;
  order_status: string;
  transaction_ref: string;
  method: string;
  amount: number;
  status: string;
  demo_note: string;
  created_at: string;
}

export interface AdminSystemInfo {
  engine: string;
  journalMode: string;
  sourceOfTruth: string;
  counts: Record<string, number>;
  backups: { filename: string; sizeBytes: number; modifiedAt: string }[];
}
