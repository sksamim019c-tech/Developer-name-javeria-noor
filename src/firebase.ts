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
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { Order, UserLocation } from './types';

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
  message: string;
}

export async function testConnection(): Promise<ConnectionCheckResult> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { reachable: true, message: 'Connected to Firestore successfully.' };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('the client is offline')) {
      return {
        reachable: false,
        message: 'Firestore client appears offline. Please verify Firebase config & network.',
      };
    }
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      return {
        reachable: true,
        message: 'Firestore endpoint reached (production security rules active).',
      };
    }
    return { reachable: false, message: msg };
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

if (typeof window !== 'undefined') {
  void testConnection();
}
