import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { ORDER_STAGES } from '../api';
import {
  auth,
  checkIsFirestoreAdmin,
  deleteFirestoreProduct,
  firebaseConfig,
  getFirebaseAuthErrorMessage,
  OWNER_ADMIN_EMAIL,
  signInWithGooglePopup,
  signOutFromFirebase,
  subscribeAllFirestoreOrders,
  syncCatalogProductsToFirestore,
  testConnection,
  updateFirestoreOrderStatus,
  upsertFirestoreProduct,
  type ConnectionCheckResult,
} from '../firebase';
import type { Order, Product } from '../types';

interface CloudSyncPanelProps {
  sqliteProducts: Product[];
  firestoreProducts: Product[];
  firestoreSyncError?: string;
}

interface CloudProductDraft {
  docId: string;
  isNew: boolean;
  name: string;
  sku: string;
  category_slug: string;
  category_name: string;
  brand: string;
  price: string;
  original_price: string;
  stock: string;
  image_url: string;
  short_description: string;
  description: string;
  sizesText: string;
  colorsText: string;
  badge: string;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_hidden: boolean;
}

const EMPTY_CLOUD_DRAFT: CloudProductDraft = {
  docId: '',
  isNew: true,
  name: '',
  sku: '',
  category_slug: 'fashion',
  category_name: 'Fashion',
  brand: '',
  price: '1499',
  original_price: '2499',
  stock: '25',
  image_url: '',
  short_description: '',
  description: '',
  sizesText: 'S, M, L, XL',
  colorsText: 'Royal Purple:#5B3A9E, Ivory:#F4F1FA',
  badge: 'NEW',
  is_featured: true,
  is_bestseller: false,
  is_new_arrival: true,
  is_hidden: false,
};

function formatCurrencyAmount(amount: number, currency = 'INR'): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString('en-IN')}`;
  }
}

function parseColorPairs(text: string): { name: string; hex: string }[] {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [name, hex] = part.split(':').map((s) => s.trim());
      return {
        name: name || 'Standard',
        hex: /^#[0-9a-fA-F]{3,6}$/.test(hex || '') ? hex : '#5B3A9E',
      };
    });
}

function parseReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed.error) {
      if (parsed.error.toLowerCase().includes('permission') || parsed.error.toLowerCase().includes('insufficient')) {
        return `Firestore denied ${parsed.operationType || 'access'} on ${parsed.path || 'database'}. Publish firestore.rules in Firebase Console and verify your admin account.`;
      }
      return parsed.error;
    }
  } catch {
    // not structured JSON
  }
  return raw;
}

export function CloudSyncPanel({
  sqliteProducts,
  firestoreProducts,
  firestoreSyncError,
}: CloudSyncPanelProps) {
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [conn, setConn] = useState<ConnectionCheckResult | null>(null);
  const [connLoading, setConnLoading] = useState(false);

  const [subTab, setSubTab] = useState<'orders' | 'products'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersError, setOrdersError] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [notice, setNotice] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  const [syncingBatch, setSyncingBatch] = useState(false);
  const [prodFilter, setProdFilter] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [savingProd, setSavingProd] = useState(false);
  const [draft, setDraft] = useState<CloudProductDraft>(EMPTY_CLOUD_DRAFT);

  const flash = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setNotice({ msg, tone });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const runConnectionTest = useCallback(async () => {
    setConnLoading(true);
    try {
      const result = await testConnection();
      setConn(result);
    } finally {
      setConnLoading(false);
    }
  }, []);

  useEffect(() => {
    void runConnectionTest();
  }, [runConnectionTest]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFbUser(u);
      setCheckingAdmin(true);
      try {
        const ok = await checkIsFirestoreAdmin(u);
        setIsAdmin(ok);
      } catch {
        setIsAdmin(false);
      } finally {
        setCheckingAdmin(false);
      }
    });
    return unsub;
  }, []);

  // Subscribe to all Firestore orders strictly when verified as admin
  useEffect(() => {
    if (!isAdmin) {
      setOrders([]);
      setOrdersError('');
      return;
    }
    const unsub = subscribeAllFirestoreOrders(
      (list) => {
        setOrders(list);
        setOrdersError('');
      },
      (msg) => {
        setOrdersError(msg);
      }
    );
    return unsub;
  }, [isAdmin]);

  const handleGoogleAdminSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const signedIn = await signInWithGooglePopup();
      const ok = await checkIsFirestoreAdmin(signedIn);
      setFbUser(signedIn);
      setIsAdmin(ok);
      if (!ok) {
        setAuthError(
          `Signed in as ${signedIn.email || signedIn.uid}, which is not authorized as an admin. Ensure /admins/${signedIn.uid} exists in Firestore with active: true and role: "super_admin".`
        );
      } else {
        flash('Authorized as EarnShop Firestore Admin');
        void runConnectionTest();
      }
    } catch (err) {
      setAuthError(getFirebaseAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOutAdmin = async () => {
    await signOutFromFirebase().catch(() => {});
    setIsAdmin(false);
    setOrders([]);
  };

  const handleOrderStatus = async (orderId: string | number, nextStatus: string) => {
    const idStr = String(orderId);
    setUpdatingOrderId(idStr);
    try {
      await updateFirestoreOrderStatus(idStr, nextStatus);
      flash(`Order status updated to "${nextStatus}" (synced live to customer).`);
    } catch (err) {
      flash(parseReadableError(err), 'err');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleSyncCatalogBatch = async () => {
    if (sqliteProducts.length === 0) {
      flash('No local catalog products available to publish.', 'err');
      return;
    }
    setSyncingBatch(true);
    try {
      const count = await syncCatalogProductsToFirestore(sqliteProducts, 50);
      flash(`Published ${count} products to Firestore (Spark free-tier safe batch).`);
    } catch (err) {
      flash(parseReadableError(err), 'err');
    } finally {
      setSyncingBatch(false);
    }
  };

  const openEditCloudProduct = (p: Product) => {
    setDraft({
      docId: p.firestoreId || p.slug || `prod-${p.id}`,
      isNew: false,
      name: p.name,
      sku: p.sku,
      category_slug: p.category_slug || 'fashion',
      category_name: p.category_name || 'Fashion',
      brand: p.brand || '',
      price: String(p.price),
      original_price: String(p.original_price),
      stock: String(p.stock),
      image_url: p.image_url || '',
      short_description: p.short_description || '',
      description: p.description || '',
      sizesText: (p.sizes || ['Standard']).join(', '),
      colorsText: (p.colors || []).map((c) => `${c.name}:${c.hex}`).join(', '),
      badge: p.badge || '',
      is_featured: Boolean(p.is_featured),
      is_bestseller: Boolean(p.is_bestseller),
      is_new_arrival: Boolean(p.is_new_arrival),
      is_hidden: Boolean(p.is_hidden),
    });
    setEditorOpen(true);
  };

  const handleSaveCloudProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    setSavingProd(true);
    try {
      const docId =
        draft.docId.trim() ||
        draft.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 80) ||
        `prod-${Date.now()}`;
      await upsertFirestoreProduct(docId, {
        name: draft.name.trim(),
        sku: draft.sku.trim() || undefined,
        category_slug: draft.category_slug.trim() || 'fashion',
        category_name: draft.category_name.trim() || draft.category_slug.trim() || 'Fashion',
        brand: draft.brand.trim(),
        price: Number(draft.price) || 0,
        original_price: Number(draft.original_price) || Number(draft.price) || 0,
        stock: Number(draft.stock) || 0,
        image_url: draft.image_url.trim() || null,
        gallery: draft.image_url.trim() ? [draft.image_url.trim()] : [],
        short_description: draft.short_description.trim() || draft.name.trim(),
        description: draft.description.trim() || draft.short_description.trim() || draft.name.trim(),
        sizes: draft.sizesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        colors: parseColorPairs(draft.colorsText),
        badge: draft.badge.trim() || null,
        is_featured: draft.is_featured,
        is_bestseller: draft.is_bestseller,
        is_new_arrival: draft.is_new_arrival,
        is_hidden: draft.is_hidden,
        is_deleted: false,
      });
      setEditorOpen(false);
      flash(
        draft.isNew
          ? 'Product added to Firestore — live on website & EarnShop Admin APK.'
          : 'Product updated in Firestore — synced live.'
      );
    } catch (err) {
      flash(parseReadableError(err), 'err');
    } finally {
      setSavingProd(false);
    }
  };

  const handleToggleHidden = async (p: Product) => {
    const id = p.firestoreId || p.slug;
    try {
      await upsertFirestoreProduct(id, {
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        category_slug: p.category_slug,
        category_name: p.category_name,
        brand: p.brand,
        short_description: p.short_description,
        description: p.description,
        price: p.price,
        original_price: p.original_price,
        stock: p.stock,
        image_url: p.image_url,
        gallery: p.gallery,
        sizes: p.sizes,
        colors: p.colors,
        badge: p.badge,
        is_featured: p.is_featured,
        is_bestseller: p.is_bestseller,
        is_new_arrival: p.is_new_arrival,
        is_hidden: !p.is_hidden,
        is_deleted: false,
      });
      flash(p.is_hidden ? 'Product is now visible on storefront.' : 'Product hidden from storefront.');
    } catch (err) {
      flash(parseReadableError(err), 'err');
    }
  };

  const handleDeleteCloudProduct = async (p: Product) => {
    if (!p.firestoreId) return;
    try {
      await deleteFirestoreProduct(p.firestoreId);
      flash(`Deleted "${p.name}" from Firestore.`);
    } catch (err) {
      flash(parseReadableError(err), 'err');
    }
  };

  const filteredCloudProducts = firestoreProducts.filter((p) => {
    const q = prodFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category_slug.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
        <strong>Single Source of Truth Active (SQLite):</strong> Customer accounts, products, orders, and payments use the primary SQLite backend (<code className="font-mono">data/luxora.db</code>). Automatic Firestore customer reads/writes are paused until you approve and publish <code className="font-mono">firestore.rules</code>. No existing data was deleted.
      </div>
      {notice && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            notice.tone === 'err'
              ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200'
              : 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
          }`}
        >
          {notice.tone === 'err' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.msg}</span>
        </div>
      )}

      {/* Connection Health Banner */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#281B54] text-white flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#1F1733] dark:text-white flex items-center gap-1.5">
                EarnShop Shared Firestore
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F1ECFA] dark:bg-[#2B204A] text-[#4E2A96] dark:text-[#D5C7F6]">
                  Spark Free
                </span>
              </p>
              <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0] font-mono">
                {firebaseConfig.projectId} · DB: (default)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={runConnectionTest}
            disabled={connLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3EFFA] dark:bg-[#241B40] text-[#4E2A96] dark:text-[#D5C7F6] text-[11px] font-bold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${connLoading ? 'animate-spin' : ''}`} />
            Re-test Connection
          </button>
        </div>

        {conn && (
          <div
            className={`p-3 rounded-xl text-[11px] flex items-start gap-2 border ${
              conn.reachable && conn.rulesReady
                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200'
            }`}
          >
            {conn.reachable && conn.rulesReady ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{conn.message}</span>
          </div>
        )}

        {firestoreSyncError && (
          <p className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            Storefront live product listener: {firestoreSyncError}
          </p>
        )}
      </div>

      {/* Admin Auth Gate */}
      {checkingAdmin ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] flex items-center justify-center gap-2 text-xs text-[#6F608F]">
          <Loader2 className="w-4 h-4 animate-spin text-[#5B3A9E]" />
          Verifying Firestore admin permissions...
        </div>
      ) : !isAdmin ? (
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#19132E] border border-[#E5DDF4] dark:border-[#2F2450] max-w-lg space-y-3.5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#5B3A9E] dark:text-[#C5B0F5]" />
            <h3 className="text-sm font-bold text-[#1F1733] dark:text-white">
              Authorized Firestore Admin Sign-In
            </h3>
          </div>
          <p className="text-xs text-[#6B5D8E] dark:text-[#BDB1DB] leading-relaxed">
            Sign in with Google using the authorized owner email (<strong>{OWNER_ADMIN_EMAIL}</strong>) or an account whose UID exists in <code className="font-mono text-[11px]">/admins/{'{uid}'}</code>. Only authorized admins can edit shared products or update order status.
          </p>

          {fbUser && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
              <p>
                Signed in as <strong>{fbUser.email || fbUser.uid}</strong> (not in admin allowlist).
              </p>
              <p className="font-mono text-[10px] break-all">UID: {fbUser.uid}</p>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-[11px] text-rose-700 dark:text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleGoogleAdminSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#281B54] hover:bg-[#3A2475] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Cloud className="w-4 h-4" />
              {authBusy ? 'Signing in...' : 'Continue with Google Admin'}
            </button>
            {fbUser && (
              <button
                type="button"
                onClick={handleSignOutAdmin}
                className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-[#DDD4EE] dark:border-[#342958] text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSubTab('orders')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  subTab === 'orders'
                    ? 'bg-[#4E2A96] text-white'
                    : 'bg-[#F3EFFA] dark:bg-[#221A3B] text-[#4E3C75] dark:text-[#CFC3ED]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Live Orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('products')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  subTab === 'products'
                    ? 'bg-[#4E2A96] text-white'
                    : 'bg-[#F3EFFA] dark:bg-[#221A3B] text-[#4E3C75] dark:text-[#CFC3ED]'
                }`}
              >
                <Package className="w-3.5 h-3.5" /> Cloud Products ({firestoreProducts.length})
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6F608F] dark:text-[#AEA0D0]">
              <span>Admin: <strong className="text-[#1F1733] dark:text-white">{fbUser?.email}</strong></span>
              <button
                type="button"
                onClick={handleSignOutAdmin}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DDD4EE] dark:border-[#342958] text-[11px] font-semibold cursor-pointer"
              >
                <LogOut className="w-3 h-3" /> Sign Out
              </button>
            </div>
          </div>

          {/* LIVE FIRESTORE ORDERS */}
          {subTab === 'orders' && (
            <div className="space-y-3">
              {ordersError && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Orders listener error: {ordersError}</span>
                </div>
              )}

              {orders.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] text-center space-y-1">
                  <ShoppingBag className="w-6 h-6 text-[#9B8FC0] mx-auto" />
                  <p className="text-xs font-semibold text-[#3C2F5A] dark:text-[#DDD4F5]">
                    No Firestore customer orders yet.
                  </p>
                  <p className="text-[11px] text-[#70618F] dark:text-[#AEA0D0]">
                    Orders placed by Google-signed-in customers appear here live and sync with EarnShop Admin APK.
                  </p>
                </div>
              ) : (
                orders.map((o) => (
                  <div
                    key={String(o.id)}
                    className="p-4 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="text-xs font-extrabold text-[#1F1733] dark:text-white">
                          {o.order_number} · {o.customer_name || 'Customer'}
                        </p>
                        <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0]">
                          {o.email} · {o.phone}
                        </p>
                        <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0]">
                          {o.street}, {o.city}, {o.state} {o.pin_code} · {o.country || 'India'}
                        </p>
                      </div>
                      <div className="flex flex-col sm:items-end gap-1.5">
                        <span className="text-sm font-extrabold text-[#281B54] dark:text-white tabular-nums">
                          {formatCurrencyAmount(o.total_amount, o.currency || 'INR')}
                        </span>
                        <select
                          value={o.status}
                          disabled={updatingOrderId === String(o.id)}
                          onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                          className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs font-bold"
                        >
                          {[...ORDER_STAGES, 'Cancelled'].map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#F1ECFA] dark:border-[#2A2049] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6F608F] dark:text-[#AEA0D0]">
                      <span>
                        {o.items.length} item(s):{' '}
                        {o.items
                          .slice(0, 3)
                          .map((it) => `${it.product_name} ×${it.quantity}`)
                          .join(', ')}
                        {o.items.length > 3 ? ` +${o.items.length - 3} more` : ''}
                      </span>
                      <span className="uppercase font-semibold">{o.payment_method} · {o.payment_status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* LIVE FIRESTORE PRODUCTS */}
          {subTab === 'products' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={prodFilter}
                  onChange={(e) => setProdFilter(e.target.value)}
                  placeholder="Search Firestore products..."
                  className="flex-1 min-w-[180px] h-9 px-3 rounded-lg bg-white dark:bg-[#19132E] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    setDraft(EMPTY_CLOUD_DRAFT);
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#4E2A96] hover:bg-[#3E207B] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Cloud Product
                </button>
                <button
                  type="button"
                  onClick={handleSyncCatalogBatch}
                  disabled={syncingBatch}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#F3EFFA] dark:bg-[#241B40] text-[#4E2A96] dark:text-[#D5C7F6] text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {syncingBatch ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  {syncingBatch ? 'Publishing...' : 'Publish First 50 Catalog Products'}
                </button>
              </div>

              {filteredCloudProducts.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] text-center space-y-1">
                  <Package className="w-6 h-6 text-[#9B8FC0] mx-auto" />
                  <p className="text-xs font-semibold text-[#3C2F5A] dark:text-[#DDD4F5]">
                    No products in Firestore yet.
                  </p>
                  <p className="text-[11px] text-[#70618F] dark:text-[#AEA0D0]">
                    Add products here, from the EarnShop Admin APK, or publish the first 50 catalog items above. The website updates automatically via live sync.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredCloudProducts.map((p) => (
                    <div
                      key={p.firestoreId || p.slug}
                      className={`p-3 rounded-xl bg-white dark:bg-[#19132E] border flex gap-3 items-start ${
                        p.is_hidden
                          ? 'border-amber-300 dark:border-amber-500/40 opacity-80'
                          : 'border-[#EAE4F5] dark:border-[#2E244E]'
                      }`}
                    >
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-16 h-16 rounded-lg bg-[#F5F3FA] object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-[#F5F3FA] dark:bg-[#231B3E] flex items-center justify-center shrink-0">
                          <Package className="w-5 h-5 text-[#9B8FC0]" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-1">
                          <p className="text-xs font-bold text-[#1F1733] dark:text-white line-clamp-1">
                            {p.name}
                          </p>
                          {p.is_hidden && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
                              HIDDEN
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0] tabular-nums">
                          {formatCurrencyAmount(p.price, 'INR')} · Stock: {p.stock} · {p.category_slug}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => openEditCloudProduct(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F2ECFC] dark:bg-[#2A2049] text-[#4C2A94] dark:text-[#D5C7F6] text-[10px] font-bold cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleHidden(p)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F5F3FA] dark:bg-[#231B3E] text-[#6D5E8B] dark:text-[#C5B7E8] text-[10px] font-bold cursor-pointer"
                          >
                            {p.is_hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {p.is_hidden ? 'Show' : 'Hide'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCloudProduct(p)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Cloud Product Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
          <form
            onSubmit={handleSaveCloudProduct}
            className="bg-white dark:bg-[#19132E] border border-[#E5DDF4] dark:border-[#312654] rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#EFEAF7] dark:border-[#2C224A] pb-2.5">
              <h3 className="font-display text-lg font-semibold text-[#1F1733] dark:text-white">
                {draft.isNew ? 'Add Firestore Product' : 'Edit Firestore Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F3EFFA] dark:hover:bg-[#241B40] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="sm:col-span-2 block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Product Name *</span>
                <input
                  required
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Category Slug *</span>
                <input
                  required
                  value={draft.category_slug}
                  onChange={(e) => setDraft((d) => ({ ...d, category_slug: e.target.value }))}
                  placeholder="fashion / mobiles / electronics"
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">SKU</span>
                <input
                  value={draft.sku}
                  onChange={(e) => setDraft((d) => ({ ...d, sku: e.target.value }))}
                  placeholder="Optional"
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Sale Price (₹) *</span>
                <input
                  required
                  type="number"
                  min={0}
                  value={draft.price}
                  onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))}
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Original MRP (₹) *</span>
                <input
                  required
                  type="number"
                  min={0}
                  value={draft.original_price}
                  onChange={(e) => setDraft((d) => ({ ...d, original_price: e.target.value }))}
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Stock *</span>
                <input
                  required
                  type="number"
                  min={0}
                  value={draft.stock}
                  onChange={(e) => setDraft((d) => ({ ...d, stock: e.target.value }))}
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Badge</span>
                <input
                  value={draft.badge}
                  onChange={(e) => setDraft((d) => ({ ...d, badge: e.target.value }))}
                  placeholder="NEW / SALE / HOT"
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="sm:col-span-2 block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Image URL</span>
                <input
                  value={draft.image_url}
                  onChange={(e) => setDraft((d) => ({ ...d, image_url: e.target.value }))}
                  placeholder="https://..."
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="sm:col-span-2 block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Short Description</span>
                <input
                  value={draft.short_description}
                  onChange={(e) => setDraft((d) => ({ ...d, short_description: e.target.value }))}
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Sizes (comma-separated)</span>
                <input
                  value={draft.sizesText}
                  onChange={(e) => setDraft((d) => ({ ...d, sizesText: e.target.value }))}
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[#4D4466] dark:text-[#CBC1E3]">Colors (Name:#HEX)</span>
                <input
                  value={draft.colorsText}
                  onChange={(e) => setDraft((d) => ({ ...d, colorsText: e.target.value }))}
                  className="w-full h-9 px-3 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958]"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-3 text-xs pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.is_featured}
                  onChange={(e) => setDraft((d) => ({ ...d, is_featured: e.target.checked }))}
                  className="accent-[#5B3A9E]"
                />
                Featured
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.is_bestseller}
                  onChange={(e) => setDraft((d) => ({ ...d, is_bestseller: e.target.checked }))}
                  className="accent-[#5B3A9E]"
                />
                Best Seller
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.is_new_arrival}
                  onChange={(e) => setDraft((d) => ({ ...d, is_new_arrival: e.target.checked }))}
                  className="accent-[#5B3A9E]"
                />
                New Arrival
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.is_hidden}
                  onChange={(e) => setDraft((d) => ({ ...d, is_hidden: e.target.checked }))}
                  className="accent-[#5B3A9E]"
                />
                Hidden
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EFEAF7] dark:border-[#2C224A]">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 h-9 rounded-lg border border-[#DDD4EE] dark:border-[#342958] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProd}
                className="px-5 h-9 rounded-lg bg-[#4E2A96] hover:bg-[#3E207B] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingProd ? 'Saving to Firestore...' : 'Save & Sync Live'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
