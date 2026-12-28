import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Package,
  ShoppingBag,
  Tag,
  Sliders,
  Plus,
  Edit3,
  Eye,
  EyeOff,
  Star,
  Upload,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Image as ImageIcon,
  LogOut,
  ArrowLeft,
  Globe,
  Save,
  Cloud,
  Users,
  FolderTree,
  CreditCard,
  Database,
  Trash2,
  KeyRound,
  HardDriveDownload,
  RefreshCw,
  Mail,
} from 'lucide-react';
import { apiRequest, formatINR, ORDER_STAGES, setAuthToken } from '../api';
import {
  getFirebaseAuthErrorMessage,
  signInWithGooglePopup,
  signOutFromFirebase,
} from '../firebase';
import { Phone360Viewer } from './Phone360Viewer';
import { CloudSyncPanel } from './CloudSyncPanel';
import type {
  AdminCustomer,
  AdminPayment,
  AdminSystemInfo,
  Banner,
  Category,
  CountryConfig,
  Coupon,
  Order,
  Product,
  ProductCountryRule,
  StoreSettings,
  User,
} from '../types';

interface AdminPanelProps {
  user: User | null;
  sqliteProducts?: Product[];
  firestoreProducts?: Product[];
  firestoreSyncError?: string;
  onUserUpdated: (user: User | null) => void;
  onStorefrontChanged: () => void;
  onBackToStore: () => void;
}

type AdminTab =
  | 'products'
  | 'categories'
  | 'customers'
  | 'orders'
  | 'payments'
  | 'countries'
  | 'banners'
  | 'offers'
  | 'cloud'
  | 'settings';

const PAYMENT_STATUS_OPTIONS = [
  'Pay on Delivery',
  'Pending Verification',
  'Pending',
  'Paid',
  'Approved',
  'Rejected',
  'Refunded',
] as const;

interface ProductDraft {
  id?: number;
  name: string;
  category_slug: string;
  brand: string;
  os_type: '' | 'android' | 'ios';
  sub_category: string;
  ram_gb: number;
  storage_gb: number;
  original_price: number;
  price: number;
  stock: number;
  short_description: string;
  description: string;
  image_url: string;
  gallery: string[];
  frames_360: string[];
  model_3d_url: string;
  offer_terms: string;
  badge: string;
  colorsText: string;
  is_featured: boolean;
  is_hidden: boolean;
  is_new_arrival: boolean;
}

const EMPTY_DRAFT: ProductDraft = {
  name: '',
  category_slug: 'mobiles',
  brand: 'Samsung',
  os_type: 'android',
  sub_category: 'Android',
  ram_gb: 8,
  storage_gb: 128,
  original_price: 29999,
  price: 24999,
  stock: 15,
  short_description: '',
  description: '',
  image_url: '',
  gallery: [],
  frames_360: [],
  model_3d_url: '',
  offer_terms: '',
  badge: '',
  colorsText: 'Midnight Black:#28282B, Lavender Mist:#9D82C4',
  is_featured: false,
  is_hidden: false,
  is_new_arrival: true,
};

function parseColors(text: string): { name: string; hex: string }[] {
  return text
    .split(',')
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const [name, hex] = chunk.split(':').map((s) => s.trim());
      return { name: name || 'Standard', hex: /^#[0-9a-fA-F]{3,6}$/.test(hex || '') ? hex : '#5B3A9E' };
    });
}

export function AdminPanel({
  user,
  sqliteProducts = [],
  firestoreProducts = [],
  firestoreSyncError = '',
  onUserUpdated,
  onStorefrontChanged,
  onBackToStore,
}: AdminPanelProps) {
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(false);
  const [canBootstrap, setCanBootstrap] = useState(false);
  const [showCloudOnly, setShowCloudOnly] = useState(false);

  // Admin Login / First-Run Bootstrap state
  const [adminLoginTab, setAdminLoginTab] = useState<'otp' | 'password'>('password');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpExpiryLeft, setOtpExpiryLeft] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [bootstrapName, setBootstrapName] = useState('');
  const [bootstrapEmail, setBootstrapEmail] = useState('');
  const [bootstrapPassword, setBootstrapPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginNotice, setLoginNotice] = useState('');

  // Dashboard data
  const [tab, setTab] = useState<AdminTab>('products');
  const [stats, setStats] = useState({
    totalProducts: 0,
    hiddenProducts: 0,
    mobileProducts: 0,
    totalOrders: 0,
    totalCustomers: 0,
    pendingPayments: 0,
    totalCategories: 0,
    activeOffers: 0,
    revenue: 0,
  });
  const [categories, setCategories] = useState<(Category & { product_count?: number })[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<{ customer: User; orders: Order[] } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [systemInfo, setSystemInfo] = useState<AdminSystemInfo | null>(null);
  const [backingUp, setBackingUp] = useState(false);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [coupons, setCoupons] = useState<(Coupon & { active?: number })[]>([]);
  const [countryConfigs, setCountryConfigs] = useState<CountryConfig[]>([]);
  const [savingCountryCode, setSavingCountryCode] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState({ name: '', slug: '', icon: 'Tag', description: '', sort_order: 50 });
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [categoryDraft, setCategoryDraft] = useState({ name: '', icon: 'Tag', description: '', sort_order: 50 });
  const [settings, setSettings] = useState<StoreSettings>({
    enable_similar_products: true,
    enable_more_offers: true,
    enable_animations: true,
    enable_country_bar: true,
    animation_speed: 'normal',
    mobile_offers_headline: 'Genuine Bank, Exchange & No-Cost EMI Deals',
  });

  const [prodSearch, setProdSearch] = useState('');
  const [prodCat, setProdCat] = useState('all');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  // Product editor & preview
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newFrame360Url, setNewFrame360Url] = useState('');

  // Per-product country rules inside product editor
  const [productCountryRules, setProductCountryRules] = useState<ProductCountryRule[]>([]);
  const [ruleDraft, setRuleDraft] = useState({
    country_code: 'PK',
    local_price: '',
    local_original_price: '',
    available: true,
    offer_note: '',
  });
  const [savingRule, setSavingRule] = useState(false);

  // New coupon form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discount_type: 'percent' as 'percent' | 'flat' | 'shipping',
    discount_value: 10,
    min_order: 1000,
    max_discount: 500,
    country_codes: 'ALL',
  });

  const flash = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadAll = useCallback(async () => {
    setBusy(true);
    try {
      const [ov, pr, or, bn, cp, cc, ct, cu, py, sy] = await Promise.all([
        apiRequest<{ stats: typeof stats; categories: Category[]; settings: StoreSettings }>('/api/admin/overview'),
        apiRequest<{ products: Product[] }>(`/api/admin/products?category=${encodeURIComponent(prodCat)}&q=${encodeURIComponent(prodSearch)}`),
        apiRequest<{ orders: Order[] }>('/api/admin/orders'),
        apiRequest<{ banners: Banner[] }>('/api/admin/banners'),
        apiRequest<{ coupons: (Coupon & { active?: number })[] }>('/api/admin/coupons'),
        apiRequest<{ countries: CountryConfig[] }>('/api/admin/countries'),
        apiRequest<{ categories: (Category & { product_count?: number })[] }>('/api/admin/categories'),
        apiRequest<{ customers: AdminCustomer[] }>(`/api/admin/customers?q=${encodeURIComponent(customerSearch)}`),
        apiRequest<{ payments: AdminPayment[] }>('/api/admin/payments'),
        apiRequest<{ system: AdminSystemInfo }>('/api/admin/system'),
      ]);
      setStats({
        totalProducts: ov.stats.totalProducts || 0,
        hiddenProducts: ov.stats.hiddenProducts || 0,
        mobileProducts: ov.stats.mobileProducts || 0,
        totalOrders: ov.stats.totalOrders || 0,
        totalCustomers: ov.stats.totalCustomers || 0,
        pendingPayments: ov.stats.pendingPayments || 0,
        totalCategories: ov.stats.totalCategories || 0,
        activeOffers: ov.stats.activeOffers || 0,
        revenue: ov.stats.revenue || 0,
      });
      setCategories(ct.categories || ov.categories);
      setSettings(ov.settings);
      setProducts(pr.products);
      setOrders(or.orders);
      setBanners(bn.banners);
      setCoupons(cp.coupons);
      setCountryConfigs(cc.countries || []);
      setCustomers(cu.customers || []);
      setPayments(py.payments || []);
      setSystemInfo(sy.system || null);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to load admin data.', 'err');
    } finally {
      setBusy(false);
    }
  }, [prodCat, prodSearch, customerSearch, flash]);

  useEffect(() => {
    apiRequest<{ authorized: boolean; adminConfigured: boolean; canBootstrap?: boolean }>('/api/admin/me')
      .then((res) => {
        setAuthorized(res.authorized);
        setAdminConfigured(res.adminConfigured);
        setCanBootstrap(Boolean(res.canBootstrap));
      })
      .catch(() => setAuthorized(false))
      .finally(() => setChecking(false));
  }, [user]);

  useEffect(() => {
    if (authorized) void loadAll();
  }, [authorized, loadAll]);

  useEffect(() => {
    if (otpExpiryLeft <= 0 && resendLeft <= 0) return;
    const t = window.setInterval(() => {
      setOtpExpiryLeft((p) => (p > 0 ? p - 1 : 0));
      setResendLeft((p) => (p > 0 ? p - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [otpExpiryLeft, resendLeft]);

  const verifyAdminSessionAfterAuth = async (authedUser: User, token?: string) => {
    if (token) setAuthToken(token);
    onUserUpdated(authedUser);
    const me = await apiRequest<{ authorized: boolean; adminConfigured: boolean; canBootstrap?: boolean }>(
      '/api/admin/me'
    );
    setAdminConfigured(me.adminConfigured);
    setCanBootstrap(Boolean(me.canBootstrap));
    if (!me.authorized) {
      setAuthorized(false);
      setLoginError(
        `"${authedUser.email}" is a customer account and does not have Admin access. Sign in with your authorized ADMIN_EMAILS account.`
      );
      return;
    }
    setAuthorized(true);
    setLoginError('');
    setLoginNotice('');
    flash('Signed in to LUXORA Admin Panel');
  };

  const handleAdminGoogleLogin = async () => {
    setGoogleBusy(true);
    setLoginError('');
    setLoginNotice('');
    try {
      const fbUser = await signInWithGooglePopup();
      const idToken = await fbUser.getIdToken(true);
      const res = await apiRequest<{ user: User; token?: string }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });
      await verifyAdminSessionAfterAuth({ ...res.user, authProvider: 'google' }, res.token);
    } catch (err) {
      await signOutFromFirebase().catch(() => {});
      setLoginError(getFirebaseAuthErrorMessage(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleAdminSendOtp = async () => {
    const email = loginEmail.trim().toLowerCase();
    setLoginError('');
    setLoginNotice('');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginError('Enter your authorized admin email address first.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await apiRequest<{
        message: string;
        expiresInSeconds: number;
        resendAfterSeconds: number;
      }>('/api/auth/otp/email/send', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setOtpSent(true);
      setOtpCode('');
      setOtpExpiryLeft(res.expiresInSeconds || 300);
      setResendLeft(res.resendAfterSeconds || 60);
      setLoginNotice(res.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send OTP email.';
      setLoginError(msg);
      const waitMatch = msg.match(/wait (\d+)s/i);
      if (waitMatch) setResendLeft(Number(waitMatch[1]));
    } finally {
      setOtpSending(false);
    }
  };

  const handleAdminVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim().toLowerCase();
    const code = otpCode.replace(/\D/g, '').slice(0, 6);
    if (!email || code.length !== 6) {
      setLoginError('Enter your authorized admin email and 6-digit OTP.');
      return;
    }
    setLoginBusy(true);
    setLoginError('');
    setLoginNotice('');
    try {
      const res = await apiRequest<{ user: User; token?: string }>('/api/auth/otp/email/verify', {
        method: 'POST',
        body: JSON.stringify({ email, code }),
      });
      await verifyAdminSessionAfterAuth({ ...res.user, authProvider: 'email_otp' }, res.token);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Admin OTP verification failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    setLoginNotice('');
    try {
      const res = await apiRequest<{ user: User; token: string }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      setAuthToken(res.token);
      onUserUpdated(res.user);
      setAuthorized(true);
      setCanBootstrap(false);
      flash('Signed in to LUXORA Admin Panel');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    try {
      const res = await apiRequest<{ user: User; token: string }>('/api/admin/bootstrap', {
        method: 'POST',
        body: JSON.stringify({
          name: bootstrapName,
          email: bootstrapEmail,
          password: bootstrapPassword,
        }),
      });
      setAuthToken(res.token);
      onUserUpdated(res.user);
      setAuthorized(true);
      setCanBootstrap(false);
      flash('Owner admin account created and signed in!');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Admin setup failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleUploadFile = async (file: File, target: 'main' | 'gallery' | '360') => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      flash('Please select a PNG, JPEG, or WebP image.', 'err');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      flash('Image must be 4 MB or smaller.', 'err');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });
      const res = await apiRequest<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      if (target === 'main') {
        setDraft((d) => ({ ...d, image_url: res.url, gallery: d.gallery.includes(res.url) ? d.gallery : [res.url, ...d.gallery] }));
      } else if (target === 'gallery') {
        setDraft((d) => ({ ...d, gallery: [...d.gallery, res.url] }));
      } else {
        setDraft((d) => ({ ...d, frames_360: [...d.frames_360, res.url] }));
      }
      flash('Image uploaded successfully');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Upload failed.', 'err');
    } finally {
      setUploading(false);
    }
  };

  const openEditProduct = (p: Product) => {
    setDraft({
      id: p.id,
      name: p.name,
      category_slug: p.category_slug,
      brand: p.brand || '',
      os_type: p.os_type || '',
      sub_category: p.sub_category || '',
      ram_gb: p.ram_gb || 0,
      storage_gb: p.storage_gb || 0,
      original_price: p.original_price,
      price: p.price,
      stock: p.stock,
      short_description: p.short_description,
      description: p.description,
      image_url: p.image_url || '',
      gallery: p.gallery || [],
      frames_360: p.frames_360 || [],
      model_3d_url: p.model_3d_url || '',
      offer_terms: p.offer_terms || '',
      badge: p.badge || '',
      colorsText: p.colors.map((c) => `${c.name}:${c.hex}`).join(', '),
      is_featured: p.is_featured,
      is_hidden: Boolean(p.is_hidden),
      is_new_arrival: p.is_new_arrival,
    });
    setProductCountryRules([]);
    setRuleDraft({ country_code: 'PK', local_price: '', local_original_price: '', available: true, offer_note: '' });
    apiRequest<{ rules: ProductCountryRule[] }>(`/api/admin/products/${p.id}/country-rules`)
      .then((res) => setProductCountryRules(res.rules || []))
      .catch(() => {});
    setPreviewOpen(false);
    setEditorOpen(true);
  };

  const handleSaveCountryRule = async () => {
    if (!draft.id) return;
    setSavingRule(true);
    try {
      const lp = ruleDraft.local_price.trim() ? Number(ruleDraft.local_price) : null;
      const lop = ruleDraft.local_original_price.trim() ? Number(ruleDraft.local_original_price) : null;
      const res = await apiRequest<{ rules: ProductCountryRule[] }>(`/api/admin/products/${draft.id}/country-rules`, {
        method: 'PUT',
        body: JSON.stringify({
          country_code: ruleDraft.country_code,
          local_price: lp && Number.isFinite(lp) && lp > 0 ? lp : null,
          local_original_price: lop && Number.isFinite(lop) && lop > 0 ? lop : null,
          available: ruleDraft.available,
          offer_note: ruleDraft.offer_note.trim(),
        }),
      });
      setProductCountryRules(res.rules || []);
      setRuleDraft((r) => ({ ...r, local_price: '', local_original_price: '', offer_note: '' }));
      onStorefrontChanged();
      flash(`Saved ${ruleDraft.country_code} rule for this product!`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to save country rule.', 'err');
    } finally {
      setSavingRule(false);
    }
  };

  const saveCountryConfig = async (cc: CountryConfig) => {
    setSavingCountryCode(cc.code);
    try {
      await apiRequest(`/api/admin/countries/${encodeURIComponent(cc.code)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          rate_from_inr: Number(cc.rate_from_inr),
          shipping_inr: Number(cc.shipping_inr),
          free_shipping_above_inr: Number(cc.free_shipping_above_inr),
          delivery_days: cc.delivery_days,
          timezone: cc.timezone,
          offer_headline: cc.offer_headline,
          offer_code: cc.offer_code,
          available: Boolean(cc.available),
        }),
      });
      onStorefrontChanged();
      flash(`Updated ${cc.name} (${cc.currency}) settings live!`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to update country.', 'err');
    } finally {
      setSavingCountryCode(null);
    }
  };

  const handleSaveProduct = async () => {
    setBusy(true);
    try {
      const payload = {
        name: draft.name,
        category_slug: draft.category_slug,
        brand: draft.brand,
        os_type: draft.os_type,
        sub_category: draft.sub_category || (draft.os_type === 'ios' ? 'iPhone' : draft.os_type === 'android' ? 'Android' : ''),
        ram_gb: Number(draft.ram_gb) || 0,
        storage_gb: Number(draft.storage_gb) || 0,
        original_price: Number(draft.original_price),
        price: Number(draft.price),
        stock: Number(draft.stock),
        short_description: draft.short_description || draft.name,
        description: draft.description || draft.short_description || draft.name,
        image_url: draft.image_url || null,
        gallery: draft.gallery,
        frames_360: draft.frames_360,
        model_3d_url: draft.model_3d_url || null,
        offer_terms: draft.offer_terms,
        badge: draft.badge || null,
        colors: parseColors(draft.colorsText),
        is_featured: draft.is_featured,
        is_hidden: draft.is_hidden,
        is_new_arrival: draft.is_new_arrival,
      };
      if (draft.id) {
        await apiRequest(`/api/admin/products/${draft.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        flash('Product updated and published to storefront!');
      } else {
        await apiRequest('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        flash('New product published to storefront!');
      }
      setEditorOpen(false);
      setPreviewOpen(false);
      onStorefrontChanged();
      await loadAll();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to save product.', 'err');
    } finally {
      setBusy(false);
    }
  };

  const quickToggle = async (p: Product, field: 'is_hidden' | 'is_featured') => {
    try {
      await apiRequest(`/api/admin/products/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: field === 'is_hidden' ? !p.is_hidden : !p.is_featured }),
      });
      onStorefrontChanged();
      await loadAll();
      flash(field === 'is_hidden' ? (p.is_hidden ? 'Product visible again' : 'Product hidden from storefront') : 'Featured status updated');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Update failed.', 'err');
    }
  };

  const updateOrderStatus = async (orderId: number | string, status: string) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      flash(`Order status updated to ${status}`);
      await loadAll();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to update order.', 'err');
    }
  };

  const saveBanner = async (b: Banner) => {
    try {
      await apiRequest(`/api/admin/banners/${b.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: b.title,
          accent_title: b.accent_title,
          subtitle: b.subtitle,
          cta_label: b.cta_label,
          price_note: b.price_note,
          image_url: b.image_url,
          active: true,
        }),
      });
      onStorefrontChanged();
      flash('Banner updated live!');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Banner update failed.', 'err');
    }
  };

  const saveSettings = async () => {
    try {
      const res = await apiRequest<{ settings: StoreSettings }>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      });
      setSettings(res.settings);
      onStorefrontChanged();
      flash('Storefront settings saved live!');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to save settings.', 'err');
    }
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({ ...newCoupon, country_codes: newCoupon.country_codes.trim() || 'ALL', active: true }),
      });
      setNewCoupon({
        code: '',
        description: '',
        discount_type: 'percent',
        discount_value: 10,
        min_order: 1000,
        max_discount: 500,
        country_codes: 'ALL',
      });
      onStorefrontChanged();
      await loadAll();
      flash('Offer coupon published!');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to create coupon.', 'err');
    }
  };

  const toggleCouponActive = async (code: string, currActive: number | undefined) => {
    try {
      await apiRequest(`/api/admin/coupons/${encodeURIComponent(code)}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: currActive === 0 }),
      });
      onStorefrontChanged();
      await loadAll();
      flash(`Offer ${code} updated`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to toggle coupon.', 'err');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          ...newCategory,
          slug: newCategory.slug.trim() || undefined,
          sort_order: Number(newCategory.sort_order) || 50,
        }),
      });
      setNewCategory({ name: '', slug: '', icon: 'Tag', description: '', sort_order: 50 });
      onStorefrontChanged();
      await loadAll();
      flash('Category created!');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to create category.', 'err');
    }
  };

  const handleSaveCategory = async (id: number) => {
    try {
      await apiRequest(`/api/admin/categories/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: categoryDraft.name,
          icon: categoryDraft.icon,
          description: categoryDraft.description,
          sort_order: Number(categoryDraft.sort_order) || 50,
        }),
      });
      setEditingCategoryId(null);
      onStorefrontChanged();
      await loadAll();
      flash('Category updated!');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to update category.', 'err');
    }
  };

  const handleDeleteCategory = async (id: number, name: string) => {
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
      onStorefrontChanged();
      await loadAll();
      flash(`Deleted category "${name}"`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Cannot delete category.', 'err');
    }
  };

  const handleInspectCustomer = async (id: number) => {
    try {
      const res = await apiRequest<{ customer: User; orders: Order[] }>(`/api/admin/customers/${id}`);
      setSelectedCustomerDetail(res);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to load customer details.', 'err');
    }
  };

  const handleUpdatePaymentStatus = async (paymentId: number, status: string) => {
    try {
      await apiRequest(`/api/admin/payments/${paymentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
      flash(`Payment updated to "${status}" and synced with order.`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to update payment.', 'err');
    }
  };

  const handleCreateBackup = async () => {
    setBackingUp(true);
    try {
      const res = await apiRequest<{ backup: { filename: string; sizeBytes: number } }>('/api/admin/backup', {
        method: 'POST',
      });
      flash(`Safe backup created: ${res.backup.filename}`);
      await loadAll();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to create database backup.', 'err');
    } finally {
      setBackingUp(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#5B3A9E]" />
      </div>
    );
  }

  if (!authorized && showCloudOnly) {
    return (
      <section className="px-3 sm:px-4 lg:px-7 py-5 pb-20 lg:pb-12 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowCloudOnly(false)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Admin Login
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6F608F] dark:text-[#AEA0D0] cursor-pointer"
            >
              Back to Store
            </button>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1733] dark:text-white">
            EarnShop Firestore Cloud Sync
          </h1>
        </div>
        <CloudSyncPanel
          sqliteProducts={sqliteProducts}
          firestoreProducts={firestoreProducts}
          firestoreSyncError={firestoreSyncError}
        />
      </section>
    );
  }

  if (!authorized) {
    return (
      <section className="px-4 py-10 max-w-md mx-auto">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Store
        </button>
        <div className="rounded-2xl bg-white dark:bg-[#19132E] border border-[#E5DDF4] dark:border-[#2F2450] p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#281B54] text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold text-[#1F1733] dark:text-white">Admin Console</h1>
              <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0]">Authorized staff only</p>
            </div>
          </div>

          {adminConfigured && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
              Admin authorization (<code className="font-mono">ADMIN_EMAILS</code>) is active. Sign in with your authorized admin email using <strong>Google</strong>, <strong>Email OTP</strong>, or <strong>Password</strong>.
            </div>
          )}

          {!adminConfigured && !canBootstrap && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
              Owner admin account is already configured. Sign in with your authorized admin email, or set <strong>ADMIN_EMAILS</strong> on the server.
            </div>
          )}

          {user && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-[11px] text-rose-700 dark:text-rose-300">
              Currently signed in as <strong>{user.email}</strong> (customer account). Only authorized admin accounts can open this panel.
            </div>
          )}

          {canBootstrap ? (
            <form onSubmit={handleBootstrapAdmin} className="space-y-3">
              <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 text-[11px] text-indigo-800 dark:text-indigo-200 leading-relaxed flex items-start gap-2">
                <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>First-Run Owner Setup:</strong> Create the single owner admin account for this database. This form locks permanently after setup.
                </span>
              </div>
              <input
                type="text"
                required
                value={bootstrapName}
                onChange={(e) => setBootstrapName(e.target.value)}
                placeholder="Owner full name"
                className="w-full h-10 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs"
              />
              <input
                type="email"
                required
                value={bootstrapEmail}
                onChange={(e) => setBootstrapEmail(e.target.value)}
                placeholder="Owner admin email"
                className="w-full h-10 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs"
              />
              <input
                type="password"
                required
                minLength={8}
                value={bootstrapPassword}
                onChange={(e) => setBootstrapPassword(e.target.value)}
                placeholder="Create strong password (min 8 chars)"
                className="w-full h-10 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs"
              />
              {loginError && (
                <p className="text-xs text-rose-600 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {loginError}
                </p>
              )}
              <button
                type="submit"
                disabled={loginBusy}
                className="w-full h-10 rounded-xl bg-[#4E2A96] hover:bg-[#3E207B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {loginBusy ? 'Creating Owner Admin...' : 'Complete One-Time Admin Setup'}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 p-1 rounded-lg bg-[#F5F2FA] dark:bg-[#231B40] gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAdminLoginTab('password');
                    setLoginError('');
                    setLoginNotice('');
                  }}
                  className={`py-1.5 text-[11px] font-semibold rounded-md flex items-center justify-center gap-1 cursor-pointer ${
                    adminLoginTab === 'password'
                      ? 'bg-white dark:bg-[#3A2D66] text-[#281B54] dark:text-white shadow-xs'
                      : 'text-[#6A6084] dark:text-[#B3A8CE]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" /> Email &amp; Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminLoginTab('otp');
                    setLoginError('');
                    setLoginNotice('');
                  }}
                  className={`py-1.5 text-[11px] font-semibold rounded-md flex items-center justify-center gap-1 cursor-pointer ${
                    adminLoginTab === 'otp'
                      ? 'bg-white dark:bg-[#3A2D66] text-[#281B54] dark:text-white shadow-xs'
                      : 'text-[#6A6084] dark:text-[#B3A8CE]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" /> Email OTP
                </button>
              </div>

              {loginNotice && (
                <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-lg p-2.5 flex items-start gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {loginNotice}
                </p>
              )}
              {loginError && (
                <p className="text-xs text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg p-2.5 flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {loginError}
                </p>
              )}

              {adminLoginTab === 'password' ? (
                <form onSubmit={handleAdminLogin} className="space-y-3 text-left">
                  <div className="space-y-1">
                    <label htmlFor="admin-login-email" className="block text-[11px] font-semibold text-[#473B66] dark:text-[#D5C7F6]">
                      Admin Email
                    </label>
                    <input
                      id="admin-login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Authorized admin email"
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="admin-login-password" className="block text-[11px] font-semibold text-[#473B66] dark:text-[#D5C7F6]">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="admin-login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter admin password"
                        className="w-full h-10 pl-3 pr-10 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6F608F] hover:text-[#281B54] dark:text-[#AEA0D0] dark:hover:text-white cursor-pointer"
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loginBusy}
                    className="w-full h-10 rounded-xl bg-[#281B54] hover:bg-[#3A2475] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {loginBusy ? 'Verifying...' : 'Login to Admin Dashboard'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAdminVerifyOtp} className="space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Authorized admin email"
                      className="flex-1 h-10 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAdminSendOtp}
                      disabled={otpSending || resendLeft > 0 || loginBusy}
                      className="h-10 px-3 rounded-lg bg-[#281B54] hover:bg-[#3A2475] disabled:opacity-50 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {otpSending ? 'Sending...' : resendLeft > 0 ? `${resendLeft}s` : otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  </div>
                  {otpSent && (
                    <div className="space-y-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                        className="w-full h-10 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-center font-mono text-sm tracking-[0.3em]"
                      />
                      <p className="text-[10.5px] text-[#6F608F] dark:text-[#AEA0D0] tabular-nums">
                        {otpExpiryLeft > 0
                          ? `Code expires in ${Math.floor(otpExpiryLeft / 60)}:${String(otpExpiryLeft % 60).padStart(2, '0')}`
                          : 'Code expired — click Resend'}
                      </p>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={loginBusy || !otpSent || otpCode.length !== 6 || otpExpiryLeft === 0}
                    className="w-full h-10 rounded-xl bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {loginBusy ? 'Verifying...' : 'Verify OTP & Open Admin'}
                  </button>
                </form>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <div className="flex-1 h-px bg-[#ECE8F4] dark:bg-[#2C224A]" />
                <span className="text-[10px] uppercase tracking-[0.14em] text-[#867C9E] font-medium">optional</span>
                <div className="flex-1 h-px bg-[#ECE8F4] dark:bg-[#2C224A]" />
              </div>

              {/* Optional Google Admin Sign-In */}
              <button
                type="button"
                onClick={handleAdminGoogleLogin}
                disabled={googleBusy || loginBusy || otpSending}
                className="w-full h-10 rounded-xl bg-white dark:bg-[#231B40] border border-[#D4CAE8] dark:border-[#42356E] hover:bg-[#F7F4FC] dark:hover:bg-[#2C2250] disabled:opacity-60 text-[#1F1733] dark:text-white text-xs font-semibold flex items-center justify-center gap-2.5 shadow-xs cursor-pointer"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                <span>{googleBusy ? 'Opening Google...' : 'Continue with Google (Optional)'}</span>
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-[#EFEAF7] dark:border-[#2C224A] space-y-2">
            <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0]">
              Managing products &amp; orders synced with the <strong>EarnShop Admin APK</strong>?
            </p>
            <button
              type="button"
              onClick={() => setShowCloudOnly(true)}
              className="w-full h-10 rounded-xl bg-[#F3EFFA] dark:bg-[#241B40] hover:bg-[#E8E0F6] dark:hover:bg-[#2E2252] text-[#4E2A96] dark:text-[#D5C7F6] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Cloud className="w-4 h-4" /> Open Firestore Cloud Sync (Google Admin)
            </button>
          </div>
        </div>
      </section>
    );
  }

  const navItems: { key: AdminTab; label: string; icon: typeof Package; badge?: number }[] = [
    { key: 'products', label: 'Products & 360°', icon: Package, badge: stats.totalProducts },
    { key: 'categories', label: 'Categories', icon: FolderTree, badge: stats.totalCategories },
    { key: 'customers', label: 'Customers', icon: Users, badge: stats.totalCustomers },
    { key: 'orders', label: 'Orders', icon: ShoppingBag, badge: stats.totalOrders },
    { key: 'payments', label: 'Payments', icon: CreditCard, badge: stats.pendingPayments },
    { key: 'countries', label: 'Countries & Pricing', icon: Globe },
    { key: 'banners', label: 'Banners', icon: ImageIcon },
    { key: 'offers', label: 'Offers & Coupons', icon: Tag, badge: stats.activeOffers },
    { key: 'cloud', label: 'Cloud Sync (Firestore)', icon: Cloud },
    { key: 'settings', label: 'Settings & Backup', icon: Sliders },
  ];

  return (
    <section className="px-3 sm:px-4 lg:px-7 py-5 pb-20 lg:pb-12">
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg flex items-center gap-2 ${toast.tone === 'err' ? 'bg-rose-600 text-white' : 'bg-[#281B54] text-white'}`}>
          {toast.tone === 'err' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
          {toast.msg}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Desktop Sidebar Rail */}
        <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 sticky top-4 rounded-2xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] p-3.5 space-y-4">
          <div className="flex items-center gap-2.5 px-1.5 pt-1">
            <div className="w-9 h-9 rounded-xl bg-[#281B54] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#1F1733] dark:text-white truncate">LUXORA Admin</p>
              <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0] truncate">Desktop Control Panel</p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#281B54] dark:bg-[#7E67A8] text-white'
                      : 'text-[#4E3C75] dark:text-[#CFC3ED] hover:bg-[#F3EFFA] dark:hover:bg-[#221A3B]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-[#F0EAF8] dark:bg-[#2B214B] text-[#5B3A9E] dark:text-[#D5C7F6]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#EFEAF7] dark:border-[#2C224A] space-y-2">
            <div className="px-2 py-1.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] text-[10px] text-[#6F608F] dark:text-[#AEA0D0]">
              <p className="font-bold text-[#1F1733] dark:text-white flex items-center gap-1">
                <Database className="w-3 h-3 text-[#5B3A9E]" /> Single Source DB
              </p>
              <p className="mt-0.5 truncate">SQLite (WAL) · {stats.totalProducts} products</p>
            </div>
            <button
              type="button"
              onClick={onBackToStore}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDD4EE] dark:border-[#342958] text-xs font-semibold cursor-pointer hover:bg-[#F8F5FD] dark:hover:bg-[#241B40]"
            >
              <LogOut className="w-3.5 h-3.5" /> Back to Storefront
            </button>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6B4BA8] dark:text-[#C5B0F5]">
                LUXORA Admin Control
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1733] dark:text-white">
                {navItems.find((n) => n.key === tab)?.label || 'Store Manager'}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadAll()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDD4EE] dark:border-[#342958] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(EMPTY_DRAFT);
                  setPreviewOpen(false);
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4E2A96] hover:bg-[#3E207B] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Product
              </button>
              <button
                type="button"
                onClick={onBackToStore}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDD4EE] dark:border-[#342958] text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Store
              </button>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
            {[
              { label: 'Products', val: stats.totalProducts, icon: Package },
              { label: 'Categories', val: stats.totalCategories, icon: FolderTree },
              { label: 'Customers', val: stats.totalCustomers, icon: Users },
              { label: 'Orders', val: stats.totalOrders, icon: ShoppingBag },
              { label: 'Pending Pay', val: stats.pendingPayments, icon: CreditCard },
              { label: 'Revenue', val: formatINR(stats.revenue), icon: Tag },
            ].map((kpi) => (
              <div key={kpi.label} className="p-3.5 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E]">
                <kpi.icon className="w-4 h-4 text-[#5B3A9E] dark:text-[#C5B0F5] mb-1.5" />
                <div className="text-lg font-extrabold text-[#1F1733] dark:text-white tabular-nums">{kpi.val}</div>
                <div className="text-[10px] font-medium text-[#70618F] dark:text-[#AEA0D0]">{kpi.label}</div>
              </div>
            ))}
          </div>

          {/* Mobile/Tablet Tabs */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                    tab === item.key
                      ? 'bg-[#281B54] dark:bg-[#7E67A8] text-white'
                      : 'bg-[#F3EFFA] dark:bg-[#221A3B] text-[#4E3C75] dark:text-[#CFC3ED]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {item.label}
                </button>
              );
            })}
          </div>

          {/* CLOUD SYNC (FIRESTORE) TAB */}
          {tab === 'cloud' && (
            <CloudSyncPanel
              sqliteProducts={sqliteProducts.length ? sqliteProducts : products}
          firestoreProducts={firestoreProducts}
          firestoreSyncError={firestoreSyncError}
        />
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={prodCat}
              onChange={(e) => setProdCat(e.target.value)}
              className="h-9 px-3 rounded-lg bg-white dark:bg-[#19132E] border border-[#E2DAEF] dark:border-[#342958] text-xs"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
            <input
              type="search"
              value={prodSearch}
              onChange={(e) => setProdSearch(e.target.value)}
              placeholder="Search model, brand, or SKU..."
              className="flex-1 min-w-[180px] h-9 px-3 rounded-lg bg-white dark:bg-[#19132E] border border-[#E2DAEF] dark:border-[#342958] text-xs"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {products.map((p) => (
              <div
                key={p.id}
                className={`p-3 rounded-xl bg-white dark:bg-[#19132E] border flex gap-3 items-start ${
                  p.is_hidden ? 'border-amber-300 dark:border-amber-500/40 opacity-80' : 'border-[#EAE4F5] dark:border-[#2E244E]'
                }`}
              >
                <img
                  src={p.image_url || ''}
                  alt={p.name}
                  className="w-16 h-16 rounded-lg bg-[#F5F3FA] object-contain p-1 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-1">
                    <p className="text-xs font-bold text-[#1F1733] dark:text-white line-clamp-1">{p.name}</p>
                    {p.is_hidden && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">HIDDEN</span>}
                  </div>
                  <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0] tabular-nums">
                    {formatINR(p.price)} · Stock: {p.stock}
                    {p.frames_360 && p.frames_360.length >= 3 ? ' · 360°' : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F2ECFC] dark:bg-[#2A2049] text-[#4C2A94] dark:text-[#D5C7F6] text-[10px] font-bold cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" /> Edit / Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => quickToggle(p, 'is_featured')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${p.is_featured ? 'bg-amber-100 text-amber-800' : 'bg-[#F5F3FA] dark:bg-[#231B3E] text-[#6D5E8B]'}`}
                    >
                      <Star className="w-3 h-3" /> {p.is_featured ? 'Featured' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => quickToggle(p, 'is_hidden')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F5F3FA] dark:bg-[#231B3E] text-[#6D5E8B] dark:text-[#C5B7E8] text-[10px] font-bold cursor-pointer"
                    >
                      {p.is_hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      {p.is_hidden ? 'Show' : 'Hide'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COUNTRIES TAB */}
      {tab === 'countries' && (
        <div className="space-y-3">
          <p className="text-xs text-[#6B5D8E] dark:text-[#BDB1DB]">
            Control currency exchange rate (relative to ₹1 INR), shipping fee, free-shipping threshold, delivery estimate, active offer headline, and availability per country. Changes go live immediately.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {countryConfigs.map((cc) => (
              <div
                key={cc.code}
                className={`p-4 rounded-xl bg-white dark:bg-[#19132E] border space-y-2.5 ${
                  cc.available ? 'border-[#EAE4F5] dark:border-[#2E244E]' : 'border-amber-300 dark:border-amber-500/40 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{cc.flag}</span>
                    <div>
                      <p className="text-xs font-bold text-[#1F1733] dark:text-white">
                        {cc.name} ({cc.code})
                      </p>
                      <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0]">
                        {cc.currency} ({cc.currency_symbol.trim()}) · {cc.timezone}
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(cc.available)}
                      onChange={(e) =>
                        setCountryConfigs((prev) =>
                          prev.map((x) => (x.code === cc.code ? { ...x, available: e.target.checked ? 1 : 0 } : x))
                        )
                      }
                      className="accent-[#5B3A9E]"
                    />
                    {cc.available ? 'Active' : 'Paused'}
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <label className="block">
                    <span className="text-[#6F608F] dark:text-[#AEA0D0]">Rate / ₹1</span>
                    <input
                      type="number"
                      step="0.0001"
                      value={cc.rate_from_inr}
                      onChange={(e) =>
                        setCountryConfigs((prev) =>
                          prev.map((x) => (x.code === cc.code ? { ...x, rate_from_inr: Number(e.target.value) } : x))
                        )
                      }
                      className="w-full h-8 px-2 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[#6F608F] dark:text-[#AEA0D0]">Shipping (₹)</span>
                    <input
                      type="number"
                      value={cc.shipping_inr}
                      onChange={(e) =>
                        setCountryConfigs((prev) =>
                          prev.map((x) => (x.code === cc.code ? { ...x, shipping_inr: Number(e.target.value) } : x))
                        )
                      }
                      className="w-full h-8 px-2 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[#6F608F] dark:text-[#AEA0D0]">Free Above (₹)</span>
                    <input
                      type="number"
                      value={cc.free_shipping_above_inr}
                      onChange={(e) =>
                        setCountryConfigs((prev) =>
                          prev.map((x) =>
                            x.code === cc.code ? { ...x, free_shipping_above_inr: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="w-full h-8 px-2 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <label className="block">
                    <span className="text-[#6F608F] dark:text-[#AEA0D0]">Delivery Estimate</span>
                    <input
                      value={cc.delivery_days}
                      onChange={(e) =>
                        setCountryConfigs((prev) =>
                          prev.map((x) => (x.code === cc.code ? { ...x, delivery_days: e.target.value } : x))
                        )
                      }
                      className="w-full h-8 px-2 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[#6F608F] dark:text-[#AEA0D0]">Featured Offer Code</span>
                    <input
                      value={cc.offer_code}
                      onChange={(e) =>
                        setCountryConfigs((prev) =>
                          prev.map((x) => (x.code === cc.code ? { ...x, offer_code: e.target.value.toUpperCase() } : x))
                        )
                      }
                      placeholder="LUXORA20"
                      className="w-full h-8 px-2 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                    />
                  </label>
                </div>

                <label className="block text-[11px]">
                  <span className="text-[#6F608F] dark:text-[#AEA0D0]">Offer Headline (shown in top Country Bar)</span>
                  <input
                    value={cc.offer_headline}
                    onChange={(e) =>
                      setCountryConfigs((prev) =>
                        prev.map((x) => (x.code === cc.code ? { ...x, offer_headline: e.target.value } : x))
                      )
                    }
                    className="w-full h-8 px-2 mt-0.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                  />
                </label>

                <button
                  type="button"
                  disabled={savingCountryCode === cc.code}
                  onClick={() => saveCountryConfig(cc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#4E2A96] hover:bg-[#3E207B] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingCountryCode === cc.code ? 'Saving...' : `Save ${cc.code}`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <p className="text-xs text-[#70618F] py-8 text-center">No SQLite orders yet.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="p-4 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#1F1733] dark:text-white">{o.order_number} · {o.customer_name}</p>
                    <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0]">
                      {o.city}, {o.country || 'India'} · {o.phone} · {formatINR(o.total_amount)}
                    </p>
                  </div>
                  <select
                    value={o.status}
                    onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs font-bold"
                  >
                    {[...ORDER_STAGES, 'Cancelled'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* BANNERS TAB */}
      {tab === 'banners' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {banners.map((b) => (
            <div key={b.id} className="p-4 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={b.title}
                  onChange={(e) => setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, title: e.target.value } : x)))}
                  placeholder="Title"
                  className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                />
                <input
                  value={b.accent_title}
                  onChange={(e) => setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, accent_title: e.target.value } : x)))}
                  placeholder="Accent Title"
                  className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                />
              </div>
              <input
                value={b.subtitle}
                onChange={(e) => setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, subtitle: e.target.value } : x)))}
                placeholder="Subtitle"
                className="w-full h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
              />
              <input
                value={b.image_url}
                onChange={(e) => setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, image_url: e.target.value } : x)))}
                placeholder="Image URL"
                className="w-full h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
              />
              <button
                type="button"
                onClick={() => saveBanner(b)}
                className="px-4 py-2 rounded-lg bg-[#4E2A96] text-white text-xs font-bold cursor-pointer"
              >
                Publish Banner Update
              </button>
            </div>
          ))}
        </div>
      )}

      {/* OFFERS TAB */}
      {tab === 'offers' && (
        <div className="space-y-4">
          <form onSubmit={createCoupon} className="p-4 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
            <input required value={newCoupon.code} onChange={(e) => setNewCoupon((c) => ({ ...c, code: e.target.value.toUpperCase() }))} placeholder="CODE" className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
            <input required value={newCoupon.description} onChange={(e) => setNewCoupon((c) => ({ ...c, description: e.target.value }))} placeholder="Offer terms" className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs lg:col-span-2" />
            <select value={newCoupon.discount_type} onChange={(e) => setNewCoupon((c) => ({ ...c, discount_type: e.target.value as 'percent' | 'flat' | 'shipping' }))} className="h-9 px-2 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs">
              <option value="percent">Percent %</option>
              <option value="flat">Flat ₹</option>
              <option value="shipping">Free Ship</option>
            </select>
            <input type="number" value={newCoupon.discount_value} onChange={(e) => setNewCoupon((c) => ({ ...c, discount_value: Number(e.target.value) }))} placeholder="Value" className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
            <input value={newCoupon.country_codes} onChange={(e) => setNewCoupon((c) => ({ ...c, country_codes: e.target.value.toUpperCase() }))} placeholder="ALL or IN,PK,AE" title="Target countries: ALL or comma-separated ISO codes" className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
            <button type="submit" className="h-9 rounded-lg bg-[#4E2A96] text-white text-xs font-bold cursor-pointer">Save Offer</button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {coupons.map((c) => (
              <div key={c.code} className={`p-3.5 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] space-y-1.5 ${c.active === 0 ? 'opacity-60' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#281B54] text-white text-[10px] font-bold">{c.code}</span>
                  <button
                    type="button"
                    onClick={() => toggleCouponActive(c.code, c.active)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                      c.active === 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {c.active === 0 ? 'Paused' : 'Active'}
                  </button>
                </div>
                <p className="text-xs font-semibold text-[#1F1733] dark:text-white">{c.description}</p>
                <p className="text-[11px] text-[#70618F]">
                  Min order {formatINR(c.min_order)} · Countries: <strong>{c.country_codes || 'ALL'}</strong>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateCategory}
            className="p-4 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5"
          >
            <input
              required
              value={newCategory.name}
              onChange={(e) => setNewCategory((c) => ({ ...c, name: e.target.value }))}
              placeholder="Category name"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
            />
            <input
              value={newCategory.slug}
              onChange={(e) => setNewCategory((c) => ({ ...c, slug: e.target.value }))}
              placeholder="slug (optional)"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
            />
            <input
              value={newCategory.description}
              onChange={(e) => setNewCategory((c) => ({ ...c, description: e.target.value }))}
              placeholder="Short description"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs lg:col-span-2"
            />
            <input
              type="number"
              min={0}
              max={999}
              value={newCategory.sort_order}
              onChange={(e) => setNewCategory((c) => ({ ...c, sort_order: Number(e.target.value) }))}
              placeholder="Order"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
            />
            <button type="submit" className="h-9 rounded-lg bg-[#4E2A96] hover:bg-[#3E207B] text-white text-xs font-bold cursor-pointer">
              Add Category
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {categories.map((cat) => {
              const isEditing = editingCategoryId === cat.id;
              return (
                <div key={cat.id} className="p-4 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] space-y-2">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        value={categoryDraft.name}
                        onChange={(e) => setCategoryDraft((d) => ({ ...d, name: e.target.value }))}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                      />
                      <input
                        value={categoryDraft.description}
                        onChange={(e) => setCategoryDraft((d) => ({ ...d, description: e.target.value }))}
                        placeholder="Description"
                        className="w-full h-8 px-2.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={categoryDraft.sort_order}
                          onChange={(e) => setCategoryDraft((d) => ({ ...d, sort_order: Number(e.target.value) }))}
                          className="w-20 h-8 px-2 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveCategory(cat.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#4E2A96] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategoryId(null)}
                          className="px-3 py-1.5 rounded-lg border border-[#DDD4EE] text-[11px] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#1F1733] dark:text-white truncate">{cat.name}</p>
                          <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0]">{cat.slug} · Sort #{cat.sort_order ?? 0}</p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F3EFFA] dark:bg-[#2A2049] text-[#5B3A9E] dark:text-[#D5C7F6] shrink-0 tabular-nums">
                          {cat.product_count ?? 0} items
                        </span>
                      </div>
                      {cat.description && (
                        <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0] line-clamp-2">{cat.description}</p>
                      )}
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategoryId(cat.id);
                            setCategoryDraft({
                              name: cat.name,
                              icon: cat.icon || 'Tag',
                              description: cat.description || '',
                              sort_order: Number(cat.sort_order ?? 50),
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F2ECFC] dark:bg-[#2A2049] text-[#4C2A94] dark:text-[#D5C7F6] text-[10px] font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id, cat.name)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-[10px] font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CUSTOMERS TAB */}
      {tab === 'customers' && (
        <div className="space-y-3">
          <input
            type="search"
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            placeholder="Search customers by name, email, phone, or city..."
            className="w-full max-w-md h-9 px-3 rounded-lg bg-white dark:bg-[#19132E] border border-[#E2DAEF] dark:border-[#342958] text-xs"
          />
          {customers.length === 0 ? (
            <p className="text-xs text-[#70618F] py-8 text-center rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E]">
              No customer accounts found yet. Existing records stay preserved automatically.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8FE] dark:bg-[#221A3D] text-[10px] uppercase tracking-wider text-[#6F608F] dark:text-[#AEA0D0]">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3 text-right">Orders</th>
                    <th className="px-4 py-3 text-right">Spent</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAF7] dark:divide-[#2C224A]">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF8FE] dark:hover:bg-[#221A3D]/50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#1F1733] dark:text-white">{c.name}</p>
                        <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0]">ID #{c.id}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[#1F1733] dark:text-white">{c.email}</p>
                        <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0]">{c.phone || 'No phone'}</p>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[#6F608F] dark:text-[#AEA0D0]">
                        {[c.city, c.country].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            c.role === 'admin'
                              ? 'bg-[#281B54] text-white'
                              : 'bg-[#F3EFFA] dark:bg-[#2A2049] text-[#5B3A9E] dark:text-[#D5C7F6]'
                          }`}
                        >
                          {c.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{c.order_count}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(c.total_spent)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleInspectCustomer(c.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#F2ECFC] dark:bg-[#2A2049] text-[#4C2A94] dark:text-[#D5C7F6] text-[10px] font-bold cursor-pointer"
                        >
                          View Orders
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedCustomerDetail && (
            <div className="p-4 rounded-xl bg-white dark:bg-[#19132E] border border-[#5B3A9E]/30 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-extrabold text-[#1F1733] dark:text-white">
                    {selectedCustomerDetail.customer.name} ({selectedCustomerDetail.customer.email})
                  </p>
                  <p className="text-[11px] text-[#70618F] dark:text-[#AEA0D0]">
                    {selectedCustomerDetail.orders.length} order(s) recorded
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerDetail(null)}
                  className="p-1.5 rounded-lg hover:bg-[#F3EFFA] dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {selectedCustomerDetail.orders.length === 0 ? (
                <p className="text-[11px] text-[#70618F]">This customer has not placed any orders yet.</p>
              ) : (
                <div className="space-y-2">
                  {selectedCustomerDetail.orders.map((o) => (
                    <div key={o.id} className="p-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-bold text-[#1F1733] dark:text-white">{o.order_number}</p>
                        <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0]">
                          {o.status} · Payment: {o.payment_status}
                        </p>
                      </div>
                      <span className="font-extrabold tabular-nums">{formatINR(o.total_amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* PAYMENTS TAB */}
      {tab === 'payments' && (
        <div className="space-y-3">
          <p className="text-xs text-[#6B5D8E] dark:text-[#BDB1DB]">
            Approving or rejecting a payment atomically updates both the payment record and the linked order&apos;s payment status.
          </p>
          {payments.length === 0 ? (
            <p className="text-xs text-[#70618F] py-8 text-center rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E]">
              No payment records yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8FE] dark:bg-[#221A3D] text-[10px] uppercase tracking-wider text-[#6F608F] dark:text-[#AEA0D0]">
                  <tr>
                    <th className="px-4 py-3">Transaction</th>
                    <th className="px-4 py-3">Order / Customer</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAF7] dark:divide-[#2C224A]">
                  {payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#1F1733] dark:text-white">{pay.transaction_ref}</p>
                        <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0]">{pay.created_at}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#1F1733] dark:text-white">{pay.order_number}</p>
                        <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0]">{pay.customer_name} · {pay.email}</p>
                      </td>
                      <td className="px-4 py-3 text-[11px]">{pay.method}</td>
                      <td className="px-4 py-3 text-right font-extrabold tabular-nums">{formatINR(pay.amount)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={pay.status}
                          onChange={(e) => handleUpdatePaymentStatus(pay.id, e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#DFD8EE] dark:border-[#342958] text-xs font-bold"
                        >
                          {PAYMENT_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SETTINGS & BACKUP TAB */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
          <div className="p-5 rounded-2xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] space-y-4">
            <h2 className="text-sm font-bold text-[#1F1733] dark:text-white">Storefront Experience Controls</h2>
            {(
              [
                ['enable_country_bar', 'Show live Country, Local Time & Delivery Bar at top'],
                ['enable_similar_products', 'Show "Similar Mobiles & Products" below product details'],
                ['enable_more_offers', 'Show "Offers for You" & "More Offers" sections'],
                ['enable_animations', 'Enable smooth animations & 360° auto-spin'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-3 text-xs cursor-pointer">
                <span className="text-[#3C2F5A] dark:text-[#D5CBEB] font-medium">{label}</span>
                <input
                  type="checkbox"
                  checked={settings[key] !== false}
                  onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.checked }))}
                  className="w-4 h-4 accent-[#5B3A9E]"
                />
              </label>
            ))}
            <div>
              <label className="block text-[11px] font-semibold text-[#6F608F] mb-1">Animation Intensity</label>
              <select
                value={settings.animation_speed || 'normal'}
                onChange={(e) => setSettings((s) => ({ ...s, animation_speed: e.target.value as 'normal' | 'subtle' | 'reduced' }))}
                className="w-full h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
              >
                <option value="normal">Normal (Full smooth motion &amp; marquee)</option>
                <option value="subtle">Subtle (Calm slower marquee &amp; shorter fades)</option>
                <option value="reduced">Reduced (Minimal motion)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#6F608F] mb-1">Offers Section Headline</label>
              <input
                value={settings.mobile_offers_headline}
                onChange={(e) => setSettings((s) => ({ ...s, mobile_offers_headline: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs"
              />
            </div>
            <button
              type="button"
              onClick={saveSettings}
              className="px-5 py-2.5 rounded-xl bg-[#4E2A96] hover:bg-[#3E207B] text-white text-xs font-bold cursor-pointer"
            >
              Save &amp; Apply Live
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#1F1733] dark:text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#5B3A9E]" /> Database Architecture &amp; Safe Backup
                </h2>
                <p className="text-[11px] text-[#6F608F] dark:text-[#AEA0D0] mt-0.5">
                  Single authoritative database powering the storefront and admin APIs.
                </p>
              </div>
              <button
                type="button"
                disabled={backingUp}
                onClick={handleCreateBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#281B54] hover:bg-[#3A2475] text-white text-xs font-bold cursor-pointer shrink-0 disabled:opacity-50"
              >
                <HardDriveDownload className="w-3.5 h-3.5" />
                {backingUp ? 'Backing up...' : 'Create Safe Backup'}
              </button>
            </div>

            {systemInfo && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D]">
                    <p className="text-[#70618F] dark:text-[#AEA0D0]">Engine</p>
                    <p className="font-bold text-[#1F1733] dark:text-white">{systemInfo.engine}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D]">
                    <p className="text-[#70618F] dark:text-[#AEA0D0]">Journal Mode</p>
                    <p className="font-bold text-[#1F1733] dark:text-white uppercase">{systemInfo.journalMode}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] col-span-2 sm:col-span-1">
                    <p className="text-[#70618F] dark:text-[#AEA0D0]">Source of Truth</p>
                    <p className="font-bold text-[#1F1733] dark:text-white truncate">{systemInfo.sourceOfTruth}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-[11px]">
                  {Object.entries(systemInfo.counts).map(([tbl, count]) => (
                    <div key={tbl} className="p-2 rounded-lg border border-[#EFEAF7] dark:border-[#2C224A]">
                      <p className="text-[10px] text-[#70618F] dark:text-[#AEA0D0] truncate">{tbl}</p>
                      <p className="font-extrabold text-[#1F1733] dark:text-white tabular-nums">{count}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#1F1733] dark:text-white">Recent Verified Backups</p>
                  {systemInfo.backups.length === 0 ? (
                    <p className="text-[11px] text-[#70618F]">No backups yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {systemInfo.backups.map((b) => (
                        <div key={b.filename} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] text-[10px]">
                          <span className="font-mono truncate text-[#3C2F5A] dark:text-[#D5CBEB]">{b.filename}</span>
                          <span className="text-[#70618F] dark:text-[#AEA0D0] shrink-0 tabular-nums">
                            {Math.round(b.sizeBytes / 1024)} KB
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* PRODUCT EDITOR + PREVIEW MODAL */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#19132E] border border-[#E5DDF4] dark:border-[#312654] rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#EFEAF7] dark:border-[#2C224A] pb-3">
              <h2 className="font-display text-xl font-semibold text-[#1F1733] dark:text-white">
                {draft.id ? 'Edit Product / Phone' : 'Add New Phone / Product'}
              </h2>
              <button type="button" onClick={() => setEditorOpen(false)} className="p-1.5 rounded-lg hover:bg-[#F3EFFA] dark:hover:bg-white/10 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewOpen ? (
              <div className="space-y-4">
                <div className="p-2.5 rounded-lg bg-[#F4EFFD] dark:bg-[#261D46] text-[11px] font-semibold text-[#4A2991] dark:text-[#D5C7F6]">
                  Live Customer Preview — review specs, 360° viewer, gallery, and final price before publishing.
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Phone360Viewer
                    name={draft.name || 'Preview Product'}
                    primaryImage={draft.image_url || null}
                    gallery={draft.gallery}
                    frames360={draft.frames_360}
                    badge={draft.badge || null}
                    enableAnimations={settings.enable_animations}
                  />
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-bold uppercase text-[#6D4CA9]">{draft.brand || draft.category_slug}</p>
                    <h3 className="font-display text-2xl font-semibold text-[#1F1733] dark:text-white">{draft.name || 'Untitled'}</h3>
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span className="text-2xl font-extrabold text-[#1F1733] dark:text-white">{formatINR(draft.price)}</span>
                      {draft.original_price > draft.price && (
                        <span className="text-sm line-through text-[#8E84A5]">{formatINR(draft.original_price)}</span>
                      )}
                    </div>
                    <p className="text-xs text-[#5B4F78] dark:text-[#C5BCD9]">{draft.short_description}</p>
                    {draft.offer_terms && (
                      <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-[11px] text-emerald-800 dark:text-emerald-300">
                        {draft.offer_terms}
                      </div>
                    )}
                    <p className="text-xs font-semibold">Stock: {draft.stock} units</p>
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[#EFEAF7] dark:border-[#2C224A]">
                  <button type="button" onClick={() => setPreviewOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">
                    Back to Edit
                  </button>
                  <button type="button" disabled={busy} onClick={handleSaveProduct} className="px-5 py-2 rounded-xl bg-[#4E2A96] text-white text-xs font-bold cursor-pointer">
                    {busy ? 'Publishing...' : 'Publish Changes'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold">Model / Product Name *</label>
                    <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full h-9 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold">Category</label>
                    <select value={draft.category_slug} onChange={(e) => setDraft({ ...draft, category_slug: e.target.value })} className="w-full h-9 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs">
                      {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold">Brand</label>
                    <input value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} placeholder="Apple, Samsung, OnePlus..." className="w-full h-9 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold">OS Type (for Mobiles)</label>
                    <select value={draft.os_type} onChange={(e) => setDraft({ ...draft, os_type: e.target.value as '' | 'android' | 'ios' })} className="w-full h-9 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs">
                      <option value="android">Android</option>
                      <option value="ios">iPhone (iOS)</option>
                      <option value="">Not a phone</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold">RAM (GB)</label>
                      <input type="number" value={draft.ram_gb} onChange={(e) => setDraft({ ...draft, ram_gb: Number(e.target.value) })} className="w-full h-9 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold">Storage (GB)</label>
                      <input type="number" value={draft.storage_gb} onChange={(e) => setDraft({ ...draft, storage_gb: Number(e.target.value) })} className="w-full h-9 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold">MRP (₹)</label>
                      <input type="number" value={draft.original_price} onChange={(e) => setDraft({ ...draft, original_price: Number(e.target.value) })} className="w-full h-9 px-2 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold">Price (₹)</label>
                      <input type="number" value={draft.price} onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })} className="w-full h-9 px-2 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold">Stock</label>
                      <input type="number" value={draft.stock} onChange={(e) => setDraft({ ...draft, stock: Number(e.target.value) })} className="w-full h-9 px-2 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold">Short Description</label>
                  <input value={draft.short_description} onChange={(e) => setDraft({ ...draft, short_description: e.target.value })} className="w-full h-9 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                </div>

                <div>
                  <label className="text-[11px] font-semibold">Genuine Offer Terms (shown honestly on product &amp; Offers section)</label>
                  <input value={draft.offer_terms} onChange={(e) => setDraft({ ...draft, offer_terms: e.target.value })} placeholder="e.g. ₹4,000 instant bank discount on select cards." className="w-full h-9 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                </div>

                {/* Main photo upload + URL */}
                <div className="p-3 rounded-xl bg-[#FAF8FE] dark:bg-[#221A3D] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold flex items-center gap-1.5"><Upload className="w-3.5 h-3.5" /> Main Photo</span>
                    <label className="px-2.5 py-1 rounded-lg bg-[#4E2A96] text-white text-[10px] font-bold cursor-pointer">
                      {uploading ? 'Uploading...' : 'Upload Photo'}
                      <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadFile(e.target.files[0], 'main')} />
                    </label>
                  </div>
                  <input value={draft.image_url} onChange={(e) => setDraft({ ...draft, image_url: e.target.value })} placeholder="/uploads/... or https://..." className="w-full h-8 px-2.5 rounded-lg bg-white dark:bg-[#19132E] border text-[11px]" />
                </div>

                {/* Multi-photo gallery & 360° frames */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[#FAF8FE] dark:bg-[#221A3D] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold">Gallery Photos ({draft.gallery.length})</span>
                      <label className="text-[10px] font-bold text-[#5B3A9E] cursor-pointer">
                        + Upload
                        <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadFile(e.target.files[0], 'gallery')} />
                      </label>
                    </div>
                    <div className="flex gap-1">
                      <input value={newGalleryUrl} onChange={(e) => setNewGalleryUrl(e.target.value)} placeholder="Paste image URL" className="flex-1 h-8 px-2 rounded bg-white dark:bg-[#19132E] border text-[10px]" />
                      <button type="button" onClick={() => { if (newGalleryUrl.trim()) { setDraft({ ...draft, gallery: [...draft.gallery, newGalleryUrl.trim()] }); setNewGalleryUrl(''); } }} className="px-2 rounded bg-[#281B54] text-white text-[10px] font-bold cursor-pointer">Add</button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.gallery.map((u, i) => (
                        <div key={i} className="relative w-11 h-11 rounded border bg-white overflow-hidden">
                          <img src={u} alt="" className="w-full h-full object-contain" />
                          <button type="button" onClick={() => setDraft({ ...draft, gallery: draft.gallery.filter((_, idx) => idx !== i) })} className="absolute top-0 right-0 bg-rose-600 text-white w-4 h-4 text-[9px] flex items-center justify-center cursor-pointer">×</button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF8FE] dark:bg-[#221A3D] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold flex items-center gap-1"><RotateCw className="w-3 h-3" /> 360° Frames ({draft.frames_360.length})</span>
                      <label className="text-[10px] font-bold text-[#5B3A9E] cursor-pointer">
                        + Upload
                        <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadFile(e.target.files[0], '360')} />
                      </label>
                    </div>
                    <div className="flex gap-1">
                      <input value={newFrame360Url} onChange={(e) => setNewFrame360Url(e.target.value)} placeholder="Paste angle frame URL" className="flex-1 h-8 px-2 rounded bg-white dark:bg-[#19132E] border text-[10px]" />
                      <button type="button" onClick={() => { if (newFrame360Url.trim()) { setDraft({ ...draft, frames_360: [...draft.frames_360, newFrame360Url.trim()] }); setNewFrame360Url(''); } }} className="px-2 rounded bg-[#281B54] text-white text-[10px] font-bold cursor-pointer">Add</button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.frames_360.map((u, i) => (
                        <div key={i} className="relative w-11 h-11 rounded border bg-white overflow-hidden">
                          <img src={u} alt="" className="w-full h-full object-contain" />
                          <button type="button" onClick={() => setDraft({ ...draft, frames_360: draft.frames_360.filter((_, idx) => idx !== i) })} className="absolute top-0 right-0 bg-rose-600 text-white w-4 h-4 text-[9px] flex items-center justify-center cursor-pointer">×</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold">Optional 3D Model URL (.glb/.gltf)</label>
                  <input value={draft.model_3d_url} onChange={(e) => setDraft({ ...draft, model_3d_url: e.target.value })} placeholder="Leave blank if using 360° photo frames or gallery" className="w-full h-8 px-3 mt-1 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border text-xs" />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={draft.is_featured} onChange={(e) => setDraft({ ...draft, is_featured: e.target.checked })} className="accent-[#5B3A9E]" /> Featured</label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={draft.is_hidden} onChange={(e) => setDraft({ ...draft, is_hidden: e.target.checked })} className="accent-[#5B3A9E]" /> Hidden</label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={draft.is_new_arrival} onChange={(e) => setDraft({ ...draft, is_new_arrival: e.target.checked })} className="accent-[#5B3A9E]" /> New Arrival</label>
                </div>

                {draft.id && (
                  <div className="p-3 rounded-xl bg-[#F7F3FD] dark:bg-[#221A3D] border border-[#E5DAF8] dark:border-[#342958] space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#281B54] dark:text-[#E5DDFB]">
                      <Globe className="w-3.5 h-3.5 text-[#5B3A9E] dark:text-[#C5B0F5]" />
                      Per-Country Price, Availability &amp; Offer Override
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <select
                        value={ruleDraft.country_code}
                        onChange={(e) => setRuleDraft((r) => ({ ...r, country_code: e.target.value }))}
                        className="h-8 px-2 rounded-lg bg-white dark:bg-[#19132E] border text-[11px]"
                      >
                        {countryConfigs.map((cc) => (
                          <option key={cc.code} value={cc.code}>
                            {cc.flag} {cc.code} ({cc.currency})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        value={ruleDraft.local_price}
                        onChange={(e) => setRuleDraft((r) => ({ ...r, local_price: e.target.value }))}
                        placeholder="Local price"
                        className="h-8 px-2 rounded-lg bg-white dark:bg-[#19132E] border text-[11px]"
                      />
                      <input
                        type="number"
                        value={ruleDraft.local_original_price}
                        onChange={(e) => setRuleDraft((r) => ({ ...r, local_original_price: e.target.value }))}
                        placeholder="Local MRP"
                        className="h-8 px-2 rounded-lg bg-white dark:bg-[#19132E] border text-[11px]"
                      />
                      <input
                        value={ruleDraft.offer_note}
                        onChange={(e) => setRuleDraft((r) => ({ ...r, offer_note: e.target.value }))}
                        placeholder="Offer note"
                        className="h-8 px-2 rounded-lg bg-white dark:bg-[#19132E] border text-[11px] col-span-2 sm:col-span-1"
                      />
                      <div className="flex items-center justify-between gap-2 col-span-2 sm:col-span-1">
                        <label className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ruleDraft.available}
                            onChange={(e) => setRuleDraft((r) => ({ ...r, available: e.target.checked }))}
                            className="accent-[#5B3A9E]"
                          />
                          Avail
                        </label>
                        <button
                          type="button"
                          disabled={savingRule}
                          onClick={handleSaveCountryRule}
                          className="px-2.5 py-1.5 rounded-lg bg-[#281B54] text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          {savingRule ? '...' : 'Set'}
                        </button>
                      </div>
                    </div>
                    {productCountryRules.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {productCountryRules.map((rl) => (
                          <span
                            key={rl.country_code}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                              rl.available
                                ? 'bg-white dark:bg-[#19132E] border-[#DDD1F3] dark:border-[#3A2D63] text-[#281B54] dark:text-[#E5DDFB]'
                                : 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {rl.country_code}: {rl.available ? 'Available' : 'Hidden'}
                            {rl.local_price ? ` · ${rl.local_price}` : ''}
                            {rl.offer_note ? ` (${rl.offer_note})` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[#EFEAF7] dark:border-[#2C224A]">
                  <button type="button" onClick={() => setPreviewOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBB8FA] text-[#4C2A94] dark:text-[#D5C7F6] text-xs font-bold cursor-pointer">
                    <Eye className="w-3.5 h-3.5" /> Preview Before Publish
                  </button>
                  <button type="button" disabled={busy || !draft.name} onClick={handleSaveProduct} className="px-5 py-2 rounded-xl bg-[#4E2A96] hover:bg-[#3E207B] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                    {busy ? 'Saving...' : 'Save & Publish'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
        </div>
      </div>
    </section>
  );
}
