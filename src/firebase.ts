import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { ColorOption, Order, Product, UserLocation } from './types';

export const OWNER_ADMIN_EMAIL = '786973chanda@gmail.com';

// SQLite (Express API) is the single source of truth by default.
// Only enable independent Firestore reads/writes when explicitly opted in after rules are published.
export const FIRESTORE_SYNC_ENABLED = import.meta.env.VITE_ENABLE_FIRESTORE_SYNC === 'true';

export const firebaseConfig = {
  apiKey: 'AIzaSyDy4NyhYyUSqn1izjEMesN513RYNvMjFuE',
  authDomain: 'online-earning-platform-26025.firebaseapp.com',
  projectId: 'online-earning-platform-26025',
  storageBucket: 'online-earning-platform-26025.firebasestorage.app',
  messagingSenderId: '185659182230',
  appId: '1:185659182230:web:89f59c7450eb9a678b46b7',
  measurementId: 'G-1NMEGE6XTK',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) getAnalytics(app);
    })
    .catch(() => {
      // Analytics optional in restricted iframes/environments
    });
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface FirestoreUserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  phone: string;
  country: string;
  countryCode: string;
  dialCode: string;
  state: string;
  city: string;
  postalCode: string;
  address: string;
  location: UserLocation | null;
  role: 'customer';
  earnings: number;
  balance: number;
  provider: 'google';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConnectionCheckResult {
  reachable: boolean;
  rulesReady: boolean;
  message: string;
}

export async function testConnection(): Promise<ConnectionCheckResult> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      reachable: true,
      rulesReady: true,
      message: 'Connected to Firestore (online-earning-platform-26025) with active rules.',
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('the client is offline')) {
      return {
        reachable: false,
        rulesReady: false,
        message: 'Firestore client appears offline. Please verify Firebase config & network.',
      };
    }
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      return {
        reachable: true,
        rulesReady: false,
        message:
          'Firestore reachable, but rules block reads. Publish firestore.rules in Firebase Console → Firestore Database → Rules.',
      };
    }
    return { reachable: false, rulesReady: false, message: msg };
  }
}

export function getFirebaseAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Please complete or close it first.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return `Domain "${hostname}" is not authorized in Firebase Console. Add it under Authentication → Settings → Authorized domains.`;
    case 'auth/operation-not-allowed':
      return 'Google sign-in is disabled in Firebase Console. Enable it under Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Google Sign-In. Please check your internet connection.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Google sign-in failed. Please try again.';
  }
}

function sanitizeString(value: string | null | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutFromFirebase(): Promise<void> {
  await signOut(auth);
}

export async function ensureFirestoreUserProfile(
  fbUser: FirebaseUser
): Promise<{ profile: FirestoreUserProfile; isNew: boolean }> {
  const path = `users/${fbUser.uid}`;
  const ref = doc(db, 'users', fbUser.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const data = snap.data() as Partial<FirestoreUserProfile>;
    return {
      isNew: false,
      profile: {
        uid: fbUser.uid,
        name: sanitizeString(data.name || fbUser.displayName || 'Customer', 80),
        email: sanitizeString(data.email || fbUser.email || '', 120),
        photoURL: sanitizeString(data.photoURL || fbUser.photoURL || '', 500),
        phone: sanitizeString(data.phone || fbUser.phoneNumber || '', 28),
        country: sanitizeString(data.country || 'India', 80),
        countryCode: sanitizeString(data.countryCode || 'IN', 10),
        dialCode: sanitizeString(data.dialCode || '+91', 10),
        state: sanitizeString(data.state || '', 80),
        city: sanitizeString(data.city || '', 80),
        postalCode: sanitizeString(data.postalCode || '', 20),
        address: sanitizeString(data.address || '', 300),
        location: data.location || null,
        role: 'customer',
        earnings: typeof data.earnings === 'number' ? data.earnings : 0,
        balance: typeof data.balance === 'number' ? data.balance : 0,
        provider: 'google',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      },
    };
  }

  const newProfile: FirestoreUserProfile = {
    uid: fbUser.uid,
    name: sanitizeString(fbUser.displayName || fbUser.email?.split('@')[0] || 'Customer', 80),
    email: sanitizeString(fbUser.email || '', 120),
    photoURL: sanitizeString(fbUser.photoURL || '', 500),
    phone: sanitizeString(fbUser.phoneNumber || '', 28),
    country: 'India',
    countryCode: 'IN',
    dialCode: '+91',
    state: '',
    city: '',
    postalCode: '',
    address: '',
    location: null,
    role: 'customer',
    earnings: 0,
    balance: 0,
    provider: 'google',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, newProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return { profile: newProfile, isNew: true };
}

export async function updateFirestoreUserProfile(
  uid: string,
  updates: {
    name: string;
    phone: string;
    country?: string;
    countryCode?: string;
    dialCode?: string;
    state?: string;
    city?: string;
    postalCode?: string;
    address?: string;
    location?: UserLocation | null;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safePayload: Record<string, unknown> = {
    name: sanitizeString(updates.name, 80),
    phone: sanitizeString(updates.phone, 28),
    updatedAt: serverTimestamp(),
  };
  if (updates.country !== undefined) safePayload.country = sanitizeString(updates.country, 80);
  if (updates.countryCode !== undefined) safePayload.countryCode = sanitizeString(updates.countryCode, 10);
  if (updates.dialCode !== undefined) safePayload.dialCode = sanitizeString(updates.dialCode, 10);
  if (updates.state !== undefined) safePayload.state = sanitizeString(updates.state, 80);
  if (updates.city !== undefined) safePayload.city = sanitizeString(updates.city, 80);
  if (updates.postalCode !== undefined) safePayload.postalCode = sanitizeString(updates.postalCode, 20);
  if (updates.address !== undefined) safePayload.address = sanitizeString(updates.address, 300);
  if (updates.location !== undefined) {
    safePayload.location = updates.location?.consentGiven ? updates.location : null;
  }

  try {
    await updateDoc(ref, safePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CreateFirestoreOrderInput {
  userId: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  country: string;
  countryCode: string;
  currency: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  location: UserLocation | null;
  notes: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  productSavings: number;
  couponCode: string | null;
  couponDiscount: number;
  deliveryCharge: number;
  totalAmount: number;
  estimatedDelivery: string;
  items: Order['items'];
}

export async function createFirestoreOrder(input: CreateFirestoreOrderInput): Promise<Order> {
  const path = 'orders';
  const payload = {
    userId: input.userId,
    order_number: sanitizeString(input.orderNumber, 40),
    customer_name: sanitizeString(input.customerName, 80),
    phone: sanitizeString(input.phone, 28),
    email: sanitizeString(input.email, 120),
    country: sanitizeString(input.country, 80),
    country_code: sanitizeString(input.countryCode, 10),
    currency: sanitizeString(input.currency, 8),
    street: sanitizeString(input.street, 250),
    city: sanitizeString(input.city, 80),
    state: sanitizeString(input.state, 80),
    pin_code: sanitizeString(input.pinCode, 20),
    location: input.location?.consentGiven ? input.location : null,
    notes: sanitizeString(input.notes, 300),
    payment_method: sanitizeString(input.paymentMethod, 20),
    payment_status: sanitizeString(input.paymentStatus, 40),
    subtotal: Number(input.subtotal),
    product_savings: Number(input.productSavings),
    coupon_code: input.couponCode ? sanitizeString(input.couponCode, 30) : null,
    coupon_discount: Number(input.couponDiscount),
    delivery_charge: Number(input.deliveryCharge),
    total_amount: Number(input.totalAmount),
    status: 'Order Placed',
    estimated_delivery: sanitizeString(input.estimatedDelivery, 60),
    items: input.items.slice(0, 50).map((it, idx) => ({
      id: idx + 1,
      product_id: it.product_id,
      product_name: sanitizeString(it.product_name, 140),
      sku: sanitizeString(it.sku, 40),
      image_url: it.image_url || null,
      image_position: it.image_position || 'center',
      visual_kind: sanitizeString(it.visual_kind, 40),
      visual_accent: sanitizeString(it.visual_accent, 20),
      visual_bg: sanitizeString(it.visual_bg, 20),
      selected_color: sanitizeString(it.selected_color, 40),
      selected_size: sanitizeString(it.selected_size, 30),
      quantity: Number(it.quantity),
      unit_price: Number(it.unit_price),
      original_price: Number(it.original_price),
    })),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, path), payload);
    return {
      ...payload,
      id: docRef.id,
      user_id: input.userId,
      source: 'firestore',
      created_at: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getFirestoreUserOrders(userId: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdAtVal = data.createdAt as { toDate?: () => Date } | undefined;
      return {
        id: d.id,
        order_number: String(data.order_number || d.id),
        user_id: String(data.userId || userId),
        source: 'firestore',
        customer_name: String(data.customer_name || ''),
        phone: String(data.phone || ''),
        email: String(data.email || ''),
        country: String(data.country || 'India'),
        country_code: String(data.country_code || 'IN'),
        currency: String(data.currency || 'INR'),
        location: (data.location as UserLocation | null) || null,
        street: String(data.street || ''),
        city: String(data.city || ''),
        state: String(data.state || ''),
        pin_code: String(data.pin_code || ''),
        notes: String(data.notes || ''),
        payment_method: String(data.payment_method || 'cod'),
        payment_status: String(data.payment_status || 'Pay on Delivery'),
        subtotal: Number(data.subtotal || 0),
        product_savings: Number(data.product_savings || 0),
        coupon_code: (data.coupon_code as string | null) || null,
        coupon_discount: Number(data.coupon_discount || 0),
        delivery_charge: Number(data.delivery_charge || 0),
        total_amount: Number(data.total_amount || 0),
        status: String(data.status || 'Order Placed'),
        estimated_delivery: String(data.estimated_delivery || ''),
        created_at:
          createdAtVal && typeof createdAtVal.toDate === 'function'
            ? createdAtVal.toDate().toISOString()
            : new Date().toISOString(),
        items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
      };
    });
  } catch (error) {
    // Fallback query without composite index if index is not yet created
    try {
      const qSimple = query(collection(db, path), where('userId', '==', userId));
      const snap = await getDocs(qSimple);
      return snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdAtVal = data.createdAt as { toDate?: () => Date } | undefined;
          return {
            id: d.id,
            order_number: String(data.order_number || d.id),
            user_id: String(data.userId || userId),
            source: 'firestore' as const,
            customer_name: String(data.customer_name || ''),
            phone: String(data.phone || ''),
            email: String(data.email || ''),
            country: String(data.country || 'India'),
            country_code: String(data.country_code || 'IN'),
            currency: String(data.currency || 'INR'),
            location: (data.location as UserLocation | null) || null,
            street: String(data.street || ''),
            city: String(data.city || ''),
            state: String(data.state || ''),
            pin_code: String(data.pin_code || ''),
            notes: String(data.notes || ''),
            payment_method: String(data.payment_method || 'cod'),
            payment_status: String(data.payment_status || 'Pay on Delivery'),
            subtotal: Number(data.subtotal || 0),
            product_savings: Number(data.product_savings || 0),
            coupon_code: (data.coupon_code as string | null) || null,
            coupon_discount: Number(data.coupon_discount || 0),
            delivery_charge: Number(data.delivery_charge || 0),
            total_amount: Number(data.total_amount || 0),
            status: String(data.status || 'Order Placed'),
            estimated_delivery: String(data.estimated_delivery || ''),
            created_at:
              createdAtVal && typeof createdAtVal.toDate === 'function'
                ? createdAtVal.toDate().toISOString()
                : new Date().toISOString(),
            items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    } catch {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

export async function cancelFirestoreOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function stableNumericId(docId: string): number {
  let hash = 0;
  for (let i = 0; i < docId.length; i++) {
    hash = (hash * 31 + docId.charCodeAt(i)) | 0;
  }
  return 100000 + Math.abs(hash % 800000);
}

function slugifyProductName(text: string, fallbackId: string): string {
  const clean = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return clean || `fs-${fallbackId.toLowerCase()}`;
}

function mapFirestoreOrderDoc(id: string, data: Record<string, unknown>, fallbackUserId = ''): Order {
  const createdAtVal = data.createdAt as { toDate?: () => Date } | undefined;
  return {
    id,
    order_number: String(data.order_number || id),
    user_id: String(data.userId || fallbackUserId),
    source: 'firestore',
    customer_name: String(data.customer_name || ''),
    phone: String(data.phone || ''),
    email: String(data.email || ''),
    country: String(data.country || 'India'),
    country_code: String(data.country_code || 'IN'),
    currency: String(data.currency || 'INR'),
    location: (data.location as UserLocation | null) || null,
    street: String(data.street || ''),
    city: String(data.city || ''),
    state: String(data.state || ''),
    pin_code: String(data.pin_code || ''),
    notes: String(data.notes || ''),
    payment_method: String(data.payment_method || 'cod'),
    payment_status: String(data.payment_status || 'Pay on Delivery'),
    subtotal: Number(data.subtotal || 0),
    product_savings: Number(data.product_savings || 0),
    coupon_code: (data.coupon_code as string | null) || null,
    coupon_discount: Number(data.coupon_discount || 0),
    delivery_charge: Number(data.delivery_charge || 0),
    total_amount: Number(data.total_amount || 0),
    status: String(data.status || 'Order Placed'),
    estimated_delivery: String(data.estimated_delivery || ''),
    created_at:
      createdAtVal && typeof createdAtVal.toDate === 'function'
        ? createdAtVal.toDate().toISOString()
        : new Date().toISOString(),
    items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
  };
}

/**
 * Translates a Firestore /products/{id} doc from either LUXORA web schema OR
 * EarnShop Admin APK camelCase/short fields into a strongly typed Product.
 */
export function firestoreProductToProduct(docId: string, data: Record<string, unknown>): Product {
  const name = sanitizeString(String(data.name || data.title || 'Untitled Product'), 160);
  const price = Math.max(0, Number(data.price ?? data.salePrice ?? 0));
  const originalPrice = Math.max(price, Number(data.original_price ?? data.mrp ?? price));
  const rawDiscount = data.discount_percent ?? data.discount;
  const discountPercent =
    typeof rawDiscount === 'number' && Number.isFinite(rawDiscount)
      ? Math.max(0, Math.round(rawDiscount))
      : originalPrice > price && originalPrice > 0
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;

  const rawCatSlug = sanitizeString(String(data.category_slug || data.category || 'fashion'), 80)
    .toLowerCase()
    .replace(/\s+/g, '-');
  const rawCatName = sanitizeString(
    String(
      data.category_name ||
        rawCatSlug
          .split('-')
          .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
          .join(' ')
    ),
    100
  );

  const primaryImg =
    (typeof data.image_url === 'string' && data.image_url.trim()) ||
    (typeof data.imageUrl === 'string' && data.imageUrl.trim()) ||
    (typeof data.image === 'string' && data.image.trim()) ||
    null;
  const rawGallery = Array.isArray(data.gallery)
    ? data.gallery
    : Array.isArray(data.images)
    ? data.images
    : [];
  const gallery = rawGallery
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .slice(0, 20);
  if (primaryImg && !gallery.includes(primaryImg)) gallery.unshift(primaryImg);

  const rawColors = Array.isArray(data.colors) ? data.colors : [];
  const colors: ColorOption[] = rawColors
    .map((c) => {
      if (typeof c === 'string') return { name: c, hex: '#5B3A9E' };
      if (c && typeof c === 'object' && 'name' in c) {
        const obj = c as { name?: unknown; hex?: unknown };
        return {
          name: sanitizeString(String(obj.name || 'Standard'), 40),
          hex:
            typeof obj.hex === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(obj.hex)
              ? obj.hex
              : '#5B3A9E',
        };
      }
      return null;
    })
    .filter((c): c is ColorOption => Boolean(c));

  const sizes = Array.isArray(data.sizes)
    ? data.sizes.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 20)
    : ['Standard'];

  const isHidden =
    data.is_hidden === true || data.hidden === true || data.active === false;
  const isDeleted = data.is_deleted === true || data.deleted === true;

  const createdAtVal = data.createdAt as { toDate?: () => Date } | undefined;
  return {
    id: stableNumericId(docId),
    firestoreId: docId,
    source: 'firestore',
    sku: sanitizeString(String(data.sku || `FS-${docId.slice(0, 8).toUpperCase()}`), 60),
    slug: sanitizeString(String(data.slug || slugifyProductName(name, docId)), 180),
    name,
    category_id: 0,
    category_slug: rawCatSlug || 'fashion',
    category_name: rawCatName || 'Fashion',
    sub_category: sanitizeString(String(data.sub_category || ''), 80),
    brand: sanitizeString(String(data.brand || ''), 80),
    gender: sanitizeString(String(data.gender || 'Unisex'), 40),
    collection_tags: Array.isArray(data.collection_tags)
      ? data.collection_tags.filter((t): t is string => typeof t === 'string')
      : [],
    short_description: sanitizeString(
      String(data.short_description || data.description || name),
      300
    ),
    description: sanitizeString(String(data.description || data.short_description || name), 2000),
    original_price: originalPrice,
    price,
    discount_percent: discountPercent,
    rating: typeof data.rating === 'number' ? data.rating : 4.6,
    review_count: typeof data.review_count === 'number' ? data.review_count : 12,
    stock: typeof data.stock === 'number' ? Math.max(0, Math.round(data.stock)) : 20,
    colors: colors.length ? colors : [{ name: 'Signature', hex: '#5B3A9E' }],
    sizes: sizes.length ? sizes : ['Standard'],
    specs:
      data.specs && typeof data.specs === 'object' && !Array.isArray(data.specs)
        ? (data.specs as Record<string, string>)
        : {},
    image_url: primaryImg || gallery[0] || null,
    image_position: sanitizeString(String(data.image_position || 'center'), 40),
    visual_kind: sanitizeString(String(data.visual_kind || 'fashion'), 40),
    visual_accent: sanitizeString(String(data.visual_accent || '#5B3A9E'), 30),
    visual_bg: sanitizeString(String(data.visual_bg || '#F5F1FC'), 30),
    badge: typeof data.badge === 'string' && data.badge.trim() ? sanitizeString(data.badge, 40) : null,
    is_featured: Boolean(data.is_featured),
    is_bestseller: Boolean(data.is_bestseller),
    is_new_arrival: Boolean(data.is_new_arrival),
    is_hidden: isHidden,
    is_deleted: isDeleted,
    offer_terms: sanitizeString(String(data.offer_terms || ''), 300),
    country_rules:
      data.country_rules && typeof data.country_rules === 'object' && !Array.isArray(data.country_rules)
        ? (data.country_rules as Product['country_rules'])
        : undefined,
    gallery,
    created_at:
      createdAtVal && typeof createdAtVal.toDate === 'function'
        ? createdAtVal.toDate().toISOString()
        : new Date().toISOString(),
  };
}

/**
 * Live real-time subscription to Firestore /products so adds/edits/deletes from
 * EarnShop Admin APK reflect automatically on the website.
 */
export function subscribeFirestoreProducts(
  onData: (products: Product[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(collection(db, 'products'), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        firestoreProductToProduct(d.id, d.data() as Record<string, unknown>)
      );
      onData(list);
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      onError?.(msg);
      console.warn('Firestore products sync paused:', msg);
    }
  );
}

/**
 * Live real-time subscription to the logged-in customer's Firestore orders.
 * Falls back cleanly to a non-indexed query if composite index is absent.
 */
export function subscribeFirestoreUserOrders(
  userId: string,
  onData: (orders: Order[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  let fallbackUnsub: Unsubscribe | null = null;
  const qIndexed = query(
    collection(db, 'orders'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  const primaryUnsub = onSnapshot(
    qIndexed,
    (snap) => {
      onData(snap.docs.map((d) => mapFirestoreOrderDoc(d.id, d.data() as Record<string, unknown>, userId)));
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('index')) {
        const qSimple = query(collection(db, 'orders'), where('userId', '==', userId), limit(100));
        fallbackUnsub = onSnapshot(
          qSimple,
          (snap) => {
            const list = snap.docs
              .map((d) => mapFirestoreOrderDoc(d.id, d.data() as Record<string, unknown>, userId))
              .sort((a, b) => b.created_at.localeCompare(a.created_at));
            onData(list);
          },
          (err2) => {
            onError?.(err2 instanceof Error ? err2.message : String(err2));
          }
        );
        return;
      }
      onError?.(msg);
    }
  );
  return () => {
    primaryUnsub();
    if (fallbackUnsub) fallbackUnsub();
  };
}

export async function checkIsFirestoreAdmin(fbUser: FirebaseUser | null): Promise<boolean> {
  if (!fbUser || !fbUser.emailVerified) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', fbUser.uid));
    if (!snap.exists()) return false;
    const data = snap.data() as Record<string, unknown>;
    return data.active === true && data.role === 'super_admin';
  } catch {
    return false;
  }
}

export function subscribeAllFirestoreOrders(
  onData: (orders: Order[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapFirestoreOrderDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      onData(list);
    },
    (error) => {
      onError?.(error instanceof Error ? error.message : String(error));
    }
  );
}

export async function updateFirestoreOrderStatus(orderId: string, status: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: sanitizeString(status, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertFirestoreProduct(
  docId: string,
  payload: {
    name: string;
    slug?: string;
    sku?: string;
    category_slug: string;
    category_name?: string;
    brand?: string;
    short_description?: string;
    description?: string;
    price: number;
    original_price: number;
    stock: number;
    image_url: string | null;
    gallery?: string[];
    sizes?: string[];
    colors?: ColorOption[];
    badge?: string | null;
    offer_terms?: string;
    is_featured?: boolean;
    is_bestseller?: boolean;
    is_new_arrival?: boolean;
    is_hidden?: boolean;
    is_deleted?: boolean;
  }
): Promise<string> {
  const cleanId = docId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || `prod-${Date.now()}`;
  const path = `products/${cleanId}`;
  const discountPercent =
    payload.original_price > payload.price && payload.original_price > 0
      ? Math.round(((payload.original_price - payload.price) / payload.original_price) * 100)
      : 0;
  const docData: Record<string, unknown> = {
    name: sanitizeString(payload.name, 160),
    slug: sanitizeString(payload.slug || slugifyProductName(payload.name, cleanId), 180),
    sku: sanitizeString(payload.sku || `LUX-${cleanId.slice(0, 8).toUpperCase()}`, 60),
    category_slug: sanitizeString(payload.category_slug || 'fashion', 80),
    category_name: sanitizeString(payload.category_name || payload.category_slug || 'Fashion', 100),
    brand: sanitizeString(payload.brand || '', 80),
    short_description: sanitizeString(payload.short_description || payload.name, 300),
    description: sanitizeString(payload.description || payload.short_description || payload.name, 2000),
    price: Math.max(0, Number(payload.price) || 0),
    original_price: Math.max(0, Number(payload.original_price) || Number(payload.price) || 0),
    discount_percent: discountPercent,
    stock: Math.max(0, Math.round(Number(payload.stock) || 0)),
    image_url: payload.image_url ? sanitizeString(payload.image_url, 600) : null,
    gallery: (payload.gallery || []).slice(0, 20),
    sizes: (payload.sizes && payload.sizes.length ? payload.sizes : ['Standard']).slice(0, 20),
    colors: (payload.colors && payload.colors.length ? payload.colors : [{ name: 'Standard', hex: '#5B3A9E' }]).slice(0, 20),
    badge: payload.badge ? sanitizeString(payload.badge, 40) : null,
    offer_terms: sanitizeString(payload.offer_terms || '', 300),
    is_featured: Boolean(payload.is_featured),
    is_bestseller: Boolean(payload.is_bestseller),
    is_new_arrival: Boolean(payload.is_new_arrival),
    is_hidden: Boolean(payload.is_hidden),
    active: !payload.is_hidden,
    is_deleted: Boolean(payload.is_deleted),
    updatedBy: auth.currentUser?.uid || 'admin',
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'products', cleanId), docData, { merge: true });
    return cleanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFirestoreProduct(docId: string): Promise<void> {
  const path = `products/${docId}`;
  try {
    await deleteDoc(doc(db, 'products', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Explicit one-click Admin action to publish a batch of local catalog products
 * to Firestore so the EarnShop Admin APK can edit/hide/delete them directly.
 * Never auto-runs on page mount (protects Firebase Spark free-tier quota).
 */
export async function syncCatalogProductsToFirestore(products: Product[], maxCount = 50): Promise<number> {
  const slice = products.slice(0, maxCount);
  let synced = 0;
  for (let i = 0; i < slice.length; i += 25) {
    const batch = writeBatch(db);
    for (const p of slice.slice(i, i + 25)) {
      const docId = (p.firestoreId || p.slug || `prod-${p.id}`).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
      batch.set(
        doc(db, 'products', docId),
        {
          name: sanitizeString(p.name, 160),
          slug: sanitizeString(p.slug, 180),
          sku: sanitizeString(p.sku, 60),
          category_slug: sanitizeString(p.category_slug, 80),
          category_name: sanitizeString(p.category_name, 100),
          brand: sanitizeString(p.brand || '', 80),
          short_description: sanitizeString(p.short_description, 300),
          description: sanitizeString(p.description, 2000),
          price: Number(p.price),
          original_price: Number(p.original_price),
          discount_percent: Number(p.discount_percent || 0),
          stock: Number(p.stock || 0),
          rating: Number(p.rating || 4.5),
          review_count: Number(p.review_count || 0),
          image_url: p.image_url ? sanitizeString(p.image_url, 600) : null,
          gallery: (p.gallery || []).slice(0, 20),
          sizes: (p.sizes || ['Standard']).slice(0, 20),
          colors: (p.colors || []).slice(0, 20),
          collection_tags: (p.collection_tags || []).slice(0, 20),
          badge: p.badge ? sanitizeString(p.badge, 40) : null,
          offer_terms: sanitizeString(p.offer_terms || '', 300),
          is_featured: Boolean(p.is_featured),
          is_bestseller: Boolean(p.is_bestseller),
          is_new_arrival: Boolean(p.is_new_arrival),
          is_hidden: Boolean(p.is_hidden),
          active: !p.is_hidden,
          is_deleted: false,
          updatedBy: auth.currentUser?.uid || 'admin',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      synced++;
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    }
  }
  return synced;
}

if (typeof window !== 'undefined') {
  void testConnection();
}
