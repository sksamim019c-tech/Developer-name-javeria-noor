import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest, setAuthToken } from './api';
import {
  auth,
  ensureFirestoreUserProfile,
  FIRESTORE_SYNC_ENABLED,
  signOutFromFirebase,
  subscribeFirestoreProducts,
} from './firebase';
import {
  COUNTRIES,
  detectCountryFromBrowserTimezone,
  getCountryByCode,
  mergeServerCountries,
  type CountryOption,
} from './data/countries';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { CountryBar } from './components/CountryBar';
import { HomeView } from './components/HomeView';
import { CatalogView } from './components/CatalogView';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { CartPage } from './components/CartPage';
import { CheckoutPage, OrderConfirmation } from './components/CheckoutPage';
import { CustomerDashboard } from './components/CustomerDashboard';
import { AboutDocsView } from './components/AboutDocsView';
import { AuthModal } from './components/AuthModal';
import { QuickViewModal } from './components/QuickViewModal';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobilesView } from './components/MobilesView';
import { AdminPanel } from './components/AdminPanel';
import type {
  AppView,
  Banner,
  CartItem,
  Category,
  Coupon,
  DashboardTab,
  Order,
  Product,
  Review,
  StoreSettings,
  User,
} from './types';

const GUEST_CART_KEY = 'luxora_guest_cart_v1';
const GUEST_WISH_KEY = 'luxora_guest_wish_v1';
const THEME_KEY = 'luxora_theme_v1';
const COUNTRY_KEY = 'luxora_country_v1';

interface Toast {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [countries, setCountries] = useState<CountryOption[]>(COUNTRIES);
  const [country, setCountry] = useState<CountryOption>(() => {
    try {
      const saved = localStorage.getItem(COUNTRY_KEY);
      if (saved) return getCountryByCode(saved);
      return getCountryByCode(detectCountryFromBrowserTimezone());
    } catch {
      return getCountryByCode('IN');
    }
  });
  const countryCodeRef = useRef(country.code);
  countryCodeRef.current = country.code;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(COUNTRY_KEY, country.code);
    } catch {
      // ignore
    }
  }, [country]);

  // Core data from SQLite API
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [highlightReviews, setHighlightReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    enable_similar_products: true,
    enable_more_offers: true,
    enable_animations: true,
    enable_country_bar: true,
    animation_speed: 'normal',
    mobile_offers_headline: 'Genuine Bank, Exchange & No-Cost EMI Deals',
  });
  const [bootLoading, setBootLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [firestoreSyncError, setFirestoreSyncError] = useState('');

  // Navigation & filters (remember last browsing view + scroll position!)
  const [view, setView] = useState<AppView>(() =>
    typeof window !== 'undefined' &&
    (window.location.search.includes('admin=1') || window.location.pathname.replace(/\/+$/, '') === '/admin')
      ? 'admin'
      : 'home'
  );
  const [selectedProductSlug, setSelectedProductSlug] = useState<string>('');
  const lastListViewRef = useRef<AppView>('shop');
  const savedScrollRef = useRef<number>(0);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('profile');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname.replace(/\/+$/, '');
    return p === '/login' || p === '/signup' || p === '/register';
  });
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register' | 'email-otp'>(() => {
    if (typeof window === 'undefined') return 'login';
    const p = window.location.pathname.replace(/\/+$/, '');
    return p === '/signup' || p === '/register' ? 'register' : 'login';
  });
  const [authPromptContext, setAuthPromptContext] = useState<string>('');
  type PendingAuthAction =
    | { type: 'cart'; product: Product; color: string; size: string; qty: number; openDrawer: boolean }
    | { type: 'buy-now'; product: Product; color: string; size: string; qty: number }
    | { type: 'wishlist'; productId: number }
    | { type: 'checkout' }
    | { type: 'dashboard'; tab: DashboardTab }
    | null;
  const [pendingAuthAction, setPendingAuthAction] = useState<PendingAuthAction>(null);

  const [category, setCategory] = useState('all');
  const [collection, setCollection] = useState('');
  const [gender, setGender] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  // Auth, Cart & Wishlist
  const [user, setUser] = useState<User | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [cartBump, setCartBump] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const refreshStorefront = useCallback(async (overrideCountryCode?: string) => {
    const activeCode = (overrideCountryCode || countryCodeRef.current || 'IN').toUpperCase();
    const qs = encodeURIComponent(activeCode);
    const [banRes, catRes, prodRes, coupRes, revRes, setRes, countryRes] = await Promise.all([
      apiRequest<{ banners: Banner[] }>('/api/banners'),
      apiRequest<{ categories: Category[] }>('/api/categories'),
      apiRequest<{ products: Product[] }>(`/api/products?country=${qs}`),
      apiRequest<{ coupons: Coupon[] }>(`/api/coupons?country=${qs}`),
      apiRequest<{ reviews: Review[] }>('/api/reviews/highlights'),
      apiRequest<{ settings: StoreSettings }>('/api/settings').catch(() => null),
      apiRequest<{
        countries: Array<{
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
        }>;
      }>('/api/countries').catch(() => null),
    ]);
    setBanners(banRes.banners);
    setCategories(catRes.categories);
    setAllProducts(prodRes.products);
    setCatalogProducts(prodRes.products);
    setCoupons(coupRes.coupons);
    setHighlightReviews(revRes.reviews);
    if (setRes?.settings) setSettings(setRes.settings);
    if (countryRes?.countries?.length) {
      const merged = mergeServerCountries(countryRes.countries);
      setCountries(merged);
      setCountry((curr) => getCountryByCode(curr.code, merged));
    }
  }, []);

  // Refresh country-filtered products & coupons whenever user changes country
  const initialCountryRef = useRef(country.code);
  useEffect(() => {
    if (bootLoading) return;
    if (initialCountryRef.current === country.code) return;
    initialCountryRef.current = country.code;
    const qs = encodeURIComponent(country.code);
    Promise.all([
      apiRequest<{ products: Product[] }>(`/api/products?country=${qs}`),
      apiRequest<{ coupons: Coupon[] }>(`/api/coupons?country=${qs}`),
    ])
      .then(([pRes, cRes]) => {
        setAllProducts(pRes.products);
        setCoupons(cRes.coupons);
      })
      .catch(() => {});
  }, [country.code, bootLoading]);

  // Load initial public storefront + session check
  useEffect(() => {
    let active = true;
    Promise.all([
      refreshStorefront(),
      apiRequest<{ user: User | null }>('/api/auth/me').catch(() => ({ user: null })),
    ])
      .then(async ([, meRes]) => {
        if (!active) return;
        setUser(meRes.user);
        if (meRes.user?.country_code) {
          setCountry(getCountryByCode(meRes.user.country_code));
        }

        if (meRes.user) {
          const [cRes, wRes] = await Promise.all([
            apiRequest<{ items: CartItem[] }>('/api/cart'),
            apiRequest<{ items: Product[] }>('/api/wishlist'),
          ]);
          if (active) {
            setCartItems(cRes.items);
            setWishlistIds(new Set(wRes.items.map((p) => p.id)));
          }
        } else {
          try {
            const rawCart = localStorage.getItem(GUEST_CART_KEY);
            const rawWish = localStorage.getItem(GUEST_WISH_KEY);
            if (rawCart) setCartItems(JSON.parse(rawCart));
            if (rawWish) setWishlistIds(new Set(JSON.parse(rawWish)));
          } catch {
            // ignore
          }
        }
      })
      .finally(() => {
        if (active) setBootLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshStorefront]);

  // Persist Firebase Google Auth sessions only when Firestore sync is explicitly enabled
  useEffect(() => {
    if (!FIRESTORE_SYNC_ENABLED) return;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return;
      try {
        const { profile } = await ensureFirestoreUserProfile(fbUser);
        setUser({
          id: fbUser.uid,
          uid: fbUser.uid,
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          photoURL: profile.photoURL,
          country: profile.country,
          country_code: profile.countryCode,
          dial_code: profile.dialCode,
          state: profile.state,
          city: profile.city,
          postal_code: profile.postalCode,
          address: profile.address,
          location: profile.location,
          role: 'customer',
          authProvider: 'google',
          earnings: profile.earnings,
          balance: profile.balance,
          created_at: new Date().toISOString(),
        });
        if (profile.countryCode) {
          setCountry(getCountryByCode(profile.countryCode));
        }
      } catch {
        setUser({
          id: fbUser.uid,
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Customer',
          email: fbUser.email || '',
          phone: fbUser.phoneNumber || '',
          photoURL: fbUser.photoURL || '',
          role: 'customer',
          authProvider: 'google',
          earnings: 0,
          balance: 0,
          created_at: new Date().toISOString(),
        });
      }
    });
    return unsubscribe;
  }, []);

  // Real-time Firestore /products sync only runs when explicitly enabled (SQLite is the active source of truth)
  useEffect(() => {
    if (!FIRESTORE_SYNC_ENABLED) {
      setFirestoreProducts([]);
      setFirestoreSyncError('');
      return;
    }
    const unsubscribe = subscribeFirestoreProducts(
      (list) => {
        setFirestoreProducts(list);
        setFirestoreSyncError('');
      },
      (msg) => {
        setFirestoreSyncError(msg);
      }
    );
    return unsubscribe;
  }, []);

  // Persist guest cart & wishlist locally while signed out
  useEffect(() => {
    if (!user && !bootLoading) {
      try {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cartItems));
        localStorage.setItem(GUEST_WISH_KEY, JSON.stringify(Array.from(wishlistIds)));
      } catch {
        // ignore
      }
    }
  }, [cartItems, wishlistIds, user, bootLoading]);

  // Query filtered products from backend whenever catalog filters change
  useEffect(() => {
    if (view !== 'shop') return;
    let active = true;
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (collection) params.set('collection', collection);
    if (gender && gender !== 'All') params.set('gender', gender);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minRating) params.set('minRating', minRating);
    if (sortBy) params.set('sort', sortBy);
    params.set('country', country.code);

    setCatalogLoading(true);
    const timer = setTimeout(() => {
      apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`)
        .then((res) => {
          if (active) setCatalogProducts(res.products);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setCatalogLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [view, category, collection, gender, searchQuery, minPrice, maxPrice, minRating, sortBy, country.code]);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const navigate = (next: AppView) => {
    setView(next);
    scrollTop();
  };

  const handleSelectCategory = (slug: string) => {
    if (slug === 'mobiles') {
      navigate('mobiles');
      return;
    }
    setCategory(slug);
    setCollection('');
    setSearchQuery('');
    navigate('shop');
  };

  const handleSelectCollection = (col: string) => {
    setCategory('all');
    setCollection(col);
    setSearchQuery('');
    navigate('shop');
  };

  const handleOpenProduct = (slug: string) => {
    if (view === 'home' || view === 'shop' || view === 'mobiles') {
      lastListViewRef.current = view;
      savedScrollRef.current = window.scrollY;
    }
    setSelectedProductSlug(slug);
    navigate('product');
  };

  const handleBackFromProduct = () => {
    const target = lastListViewRef.current || 'shop';
    const y = savedScrollRef.current || 0;
    setView(target);
    requestAnimationFrame(() => {
      window.scrollTo({ top: y, behavior: 'auto' });
    });
  };

  const handleClearFilters = () => {
    setCategory('all');
    setCollection('');
    setGender('All');
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setSortBy('featured');
  };

  const triggerCartBump = () => {
    setCartBump(false);
    requestAnimationFrame(() => {
      setCartBump(true);
      setTimeout(() => setCartBump(false), 320);
    });
  };

  const isLocalAuthed = Boolean(user && (!FIRESTORE_SYNC_ENABLED || user.authProvider !== 'google'));

  const openLoginPrompt = (
    contextMessage: string,
    action: PendingAuthAction,
    mode: 'login' | 'register' | 'email-otp' = 'login'
  ) => {
    setPendingAuthAction(action);
    setAuthPromptContext(contextMessage);
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  const handleAddToCart = async (
    product: Product,
    color: string,
    size: string,
    qty = 1,
    openDrawer = true
  ) => {
    if (product.stock < 1) {
      showToast('This product is currently out of stock.', 'error');
      return;
    }
    const selColor = color || product.colors[0]?.name || '';
    const selSize = size || product.sizes[0] || '';

    if (!user) {
      openLoginPrompt(
        `Sign in to add "${product.name}" to your bag — you will return right here.`,
        { type: 'cart', product, color: selColor, size: selSize, qty, openDrawer },
        'login'
      );
      showToast('Please sign in to add items to your bag');
      return;
    }

    if (isLocalAuthed) {
      try {
        const res = await apiRequest<{ items: CartItem[] }>('/api/cart', {
          method: 'POST',
          body: JSON.stringify({
            product_id: product.id,
            quantity: qty,
            selected_color: selColor,
            selected_size: selSize,
          }),
        });
        setCartItems(res.items);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to add item.', 'error');
        return;
      }
    }
    triggerCartBump();
    showToast(`Added ${product.name} to your bag`);
    if (openDrawer) setCartDrawerOpen(true);
  };

  const handleBuyNow = async (product: Product, color: string, size: string, qty = 1) => {
    if (product.stock < 1) {
      showToast('This product is currently out of stock.', 'error');
      return;
    }
    const selColor = color || product.colors[0]?.name || '';
    const selSize = size || product.sizes[0] || '';
    if (!user) {
      openLoginPrompt(
        `Sign in to buy "${product.name}" and continue directly to checkout.`,
        { type: 'buy-now', product, color: selColor, size: selSize, qty },
        'login'
      );
      showToast('Please sign in to continue to checkout');
      return;
    }
    await handleAddToCart(product, selColor, selSize, qty, false);
    navigate('checkout');
  };

  const handleUpdateCartQty = async (id: number | string, qty: number) => {
    if (isLocalAuthed && typeof id === 'number') {
      try {
        const res = await apiRequest<{ items: CartItem[] }>(`/api/cart/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ quantity: qty }),
        });
        setCartItems(res.items);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update quantity.', 'error');
      }
    } else {
      setCartItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)));
    }
  };

  const handleRemoveCartItem = async (id: number | string) => {
    if (isLocalAuthed && typeof id === 'number') {
      try {
        const res = await apiRequest<{ items: CartItem[] }>(`/api/cart/${id}`, {
          method: 'DELETE',
        });
        setCartItems(res.items);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to remove item.', 'error');
      }
    } else {
      setCartItems((prev) => prev.filter((i) => i.id !== id));
    }
  };

  const handleToggleWishlist = async (productId: number) => {
    if (!user) {
      openLoginPrompt(
        'Sign in to save items to your wishlist — you will return to this page.',
        { type: 'wishlist', productId },
        'login'
      );
      showToast('Please sign in to manage your wishlist');
      return;
    }
    if (isLocalAuthed) {
      try {
        const res = await apiRequest<{ added: boolean; product_ids: number[] }>(
          '/api/wishlist/toggle',
          { method: 'POST', body: JSON.stringify({ product_id: productId }) }
        );
        setWishlistIds(new Set(res.product_ids));
        showToast(res.added ? 'Saved to wishlist' : 'Removed from wishlist');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update wishlist.', 'error');
      }
    }
  };

  const handleAuthenticated = async (
    authedUser: User,
    _source: 'google' | 'email_otp' | 'local' = 'local'
  ) => {
    setUser(authedUser);
    if (authedUser.country_code) {
      setCountry(getCountryByCode(authedUser.country_code));
    }
    showToast(`Welcome, ${authedUser.name.split(' ')[0]}!`);

    const action = pendingAuthAction;
    setPendingAuthAction(null);
    setAuthPromptContext('');

    // Safely preserve & merge any existing guest cart and wishlist items into SQLite
    const guestCartPayload = cartItems.map((i) => ({
      product_id: i.product_id,
      quantity: i.quantity,
      selected_color: i.selected_color,
      selected_size: i.selected_size,
    }));
    const guestWishList = Array.from(wishlistIds);

    try {
      const cartRes =
        guestCartPayload.length > 0
          ? await apiRequest<{ items: CartItem[] }>('/api/cart/sync', {
              method: 'POST',
              body: JSON.stringify({ items: guestCartPayload }),
            })
          : await apiRequest<{ items: CartItem[] }>('/api/cart');
      setCartItems(cartRes.items);
      localStorage.removeItem(GUEST_CART_KEY);

      const wishRes = await apiRequest<{ items: Product[] }>('/api/wishlist');
      const mergedWish = new Set<number>(wishRes.items.map((p) => p.id));
      for (const pid of guestWishList) {
        if (!mergedWish.has(pid)) {
          const toggleRes = await apiRequest<{ added: boolean; product_ids: number[] }>(
            '/api/wishlist/toggle',
            { method: 'POST', body: JSON.stringify({ product_id: pid }) }
          ).catch(() => null);
          if (toggleRes?.product_ids) {
            toggleRes.product_ids.forEach((id) => mergedWish.add(id));
          }
        }
      }
      setWishlistIds(mergedWish);
      localStorage.removeItem(GUEST_WISH_KEY);
    } catch {
      // ignore sync edge errors
    }

    // Complete the exact pending shopping action while keeping the customer on their shopping page
    if (action?.type === 'cart') {
      try {
        const res = await apiRequest<{ items: CartItem[] }>('/api/cart', {
          method: 'POST',
          body: JSON.stringify({
            product_id: action.product.id,
            quantity: action.qty,
            selected_color: action.color,
            selected_size: action.size,
          }),
        });
        setCartItems(res.items);
        triggerCartBump();
        showToast(`Added ${action.product.name} to your bag`);
        if (action.openDrawer) setCartDrawerOpen(true);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to add item.', 'error');
      }
      return;
    }
    if (action?.type === 'buy-now') {
      try {
        const res = await apiRequest<{ items: CartItem[] }>('/api/cart', {
          method: 'POST',
          body: JSON.stringify({
            product_id: action.product.id,
            quantity: action.qty,
            selected_color: action.color,
            selected_size: action.size,
          }),
        });
        setCartItems(res.items);
        navigate('checkout');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to start checkout.', 'error');
      }
      return;
    }
    if (action?.type === 'wishlist') {
      try {
        const res = await apiRequest<{ added: boolean; product_ids: number[] }>(
          '/api/wishlist/toggle',
          { method: 'POST', body: JSON.stringify({ product_id: action.productId }) }
        );
        setWishlistIds(new Set(res.product_ids));
        showToast(res.added ? 'Saved to wishlist' : 'Removed from wishlist');
      } catch {
        // stay on current shopping page
      }
      return;
    }
    if (action?.type === 'checkout') {
      navigate('checkout');
      return;
    }
    if (action?.type === 'dashboard') {
      setDashboardTab(action.tab);
      navigate('dashboard');
      return;
    }

    // If user opened /login directly, return clean path without forcing dashboard override when browsing
    if (window.location.pathname === '/login' || window.location.pathname === '/signup' || window.location.pathname === '/register') {
      window.history.replaceState({}, '', '/');
    }
  };

  const performSignOut = async () => {
    try {
      await signOutFromFirebase();
    } catch {
      // ignore
    }
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
    setCartItems([]);
    setWishlistIds(new Set());
    setAppliedCoupon(null);
    try {
      localStorage.removeItem(GUEST_CART_KEY);
      localStorage.removeItem(GUEST_WISH_KEY);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await performSignOut();
    showToast('Signed out safely');
    navigate('home');
  };

  const handleSwitchAccount = async () => {
    await performSignOut();
    showToast('Signed out — choose another account');
    openLoginPrompt('Choose a Google account or sign in with Email OTP', null, 'login');
  };

  const handleProceedCheckout = () => {
    if (!user) {
      openLoginPrompt(
        'Sign in to place your order — your bag stays saved.',
        { type: 'checkout' },
        'login'
      );
      return;
    }
    navigate('checkout');
  };

  const handleOrderPlaced = (order: Order) => {
    setConfirmedOrder(order);
    setCartItems([]);
    setAppliedCoupon(null);
    try {
      localStorage.removeItem(GUEST_CART_KEY);
    } catch {
      // ignore
    }
    apiRequest<{ products: Product[] }>(`/api/products?country=${encodeURIComponent(country.code)}`)
      .then((res) => setAllProducts(res.products))
      .catch(() => {});
    navigate('order-confirmation');
    showToast(`Order ${order.order_number} confirmed!`);
  };

  // Merge live Firestore /products on top of SQLite storefront (additions, edits, hides, deletes)
  const mergedAllProducts = useMemo(() => {
    if (firestoreProducts.length === 0) return allProducts;

    const fsBySlug = new Map<string, Product>();
    const fsBySku = new Map<string, Product>();
    for (const fp of firestoreProducts) {
      if (fp.slug) fsBySlug.set(fp.slug.toLowerCase(), fp);
      if (fp.sku) fsBySku.set(fp.sku.toLowerCase(), fp);
    }

    const matchedFsKeys = new Set<string>();
    const result: Product[] = [];

    for (const base of allProducts) {
      const override =
        fsBySlug.get(base.slug.toLowerCase()) || fsBySku.get(base.sku.toLowerCase());
      if (override) {
        if (override.firestoreId) matchedFsKeys.add(override.firestoreId);
        if (override.is_deleted || override.is_hidden) continue;
        const countryRule = override.country_rules?.[country.code] || base.country_rules?.[country.code];
        if (countryRule && countryRule.available === 0) continue;
        result.push({
          ...base,
          ...override,
          id: base.id,
          firestoreId: override.firestoreId,
          source: 'firestore',
          frames_360: override.frames_360?.length ? override.frames_360 : base.frames_360,
          country_rules: override.country_rules || base.country_rules,
        });
      } else {
        result.push(base);
      }
    }

    const brandNew: Product[] = [];
    for (const fp of firestoreProducts) {
      if (fp.firestoreId && matchedFsKeys.has(fp.firestoreId)) continue;
      if (fp.is_deleted || fp.is_hidden) continue;
      const countryRule = fp.country_rules?.[country.code];
      if (countryRule && countryRule.available === 0) continue;
      brandNew.push(fp);
    }

    return [...brandNew, ...result];
  }, [allProducts, firestoreProducts, country.code]);

  const mergedCatalogProducts = useMemo(() => {
    if (firestoreProducts.length === 0) return catalogProducts;

    const fsBySlug = new Map<string, Product>();
    const fsBySku = new Map<string, Product>();
    for (const fp of firestoreProducts) {
      if (fp.slug) fsBySlug.set(fp.slug.toLowerCase(), fp);
      if (fp.sku) fsBySku.set(fp.sku.toLowerCase(), fp);
    }

    const matchedFsKeys = new Set<string>();
    const baseList: Product[] = [];

    for (const base of catalogProducts) {
      const override =
        fsBySlug.get(base.slug.toLowerCase()) || fsBySku.get(base.sku.toLowerCase());
      if (override) {
        if (override.firestoreId) matchedFsKeys.add(override.firestoreId);
        if (override.is_deleted || override.is_hidden) continue;
        const countryRule = override.country_rules?.[country.code] || base.country_rules?.[country.code];
        if (countryRule && countryRule.available === 0) continue;
        baseList.push({
          ...base,
          ...override,
          id: base.id,
          firestoreId: override.firestoreId,
          source: 'firestore',
          frames_360: override.frames_360?.length ? override.frames_360 : base.frames_360,
          country_rules: override.country_rules || base.country_rules,
        });
      } else {
        baseList.push(base);
      }
    }

    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;
    const minR = minRating ? Number(minRating) : null;

    const addedMatches: Product[] = [];
    for (const fp of firestoreProducts) {
      if (fp.firestoreId && matchedFsKeys.has(fp.firestoreId)) continue;
      if (fp.is_deleted || fp.is_hidden) continue;
      const countryRule = fp.country_rules?.[country.code];
      if (countryRule && countryRule.available === 0) continue;
      if (category && category !== 'all' && fp.category_slug !== category) continue;
      if (collection && !(fp.collection_tags || []).includes(collection)) continue;
      if (gender && gender !== 'All' && fp.gender !== gender && fp.gender !== 'Unisex') continue;
      if (q) {
        const hay = `${fp.name} ${fp.category_name} ${fp.brand || ''} ${fp.sku} ${fp.short_description}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      if (minP !== null && Number.isFinite(minP) && fp.price < minP) continue;
      if (maxP !== null && Number.isFinite(maxP) && fp.price > maxP) continue;
      if (minR !== null && Number.isFinite(minR) && fp.rating < minR) continue;
      addedMatches.push(fp);
    }

    return [...addedMatches, ...baseList];
  }, [catalogProducts, firestoreProducts, country.code, category, collection, gender, searchQuery, minPrice, maxPrice, minRating]);

  const selectedFallbackProduct = useMemo(() => {
    if (!selectedProductSlug) return null;
    const target = selectedProductSlug.toLowerCase();
    return (
      mergedAllProducts.find((p) => p.slug.toLowerCase() === target) ||
      firestoreProducts.find((p) => p.slug.toLowerCase() === target && !p.is_deleted) ||
      null
    );
  }, [selectedProductSlug, mergedAllProducts, firestoreProducts]);

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const featuredProducts = useMemo(
    () => mergedAllProducts.filter((p) => p.is_featured),
    [mergedAllProducts]
  );
  const wishlistProducts = useMemo(
    () => mergedAllProducts.filter((p) => wishlistIds.has(p.id)),
    [mergedAllProducts, wishlistIds]
  );

  const openWishlist = () => {
    if (!user) {
      openLoginPrompt(
        'Sign in to manage your saved wishlist.',
        { type: 'dashboard', tab: 'wishlist' },
        'login'
      );
      showToast('Sign in to manage your saved wishlist');
      return;
    }
    setDashboardTab('wishlist');
    navigate('dashboard');
  };

  const openAccount = () => {
    if (!user) {
      openLoginPrompt(
        'Sign in to view your orders, tracking, and saved addresses.',
        { type: 'dashboard', tab: 'profile' },
        'login'
      );
      return;
    }
    navigate('dashboard');
  };

  return (
    <div
      data-motion={settings.enable_animations ? settings.animation_speed || 'normal' : 'off'}
      className="min-h-screen flex bg-[#FDFCFF] dark:bg-[#110D1F] text-[#1E1733] dark:text-[#F4F1FA] overflow-x-hidden"
    >
      <Sidebar
        categories={categories}
        activeCategory={category}
        activeCollection={collection}
        currentView={view}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectCategory={handleSelectCategory}
        onSelectCollection={handleSelectCollection}
        onNavigate={(v) => {
          if (v === 'shop') handleClearFilters();
          navigate(v);
        }}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {settings.enable_country_bar !== false && (
          <CountryBar
            country={country}
            countries={countries}
            onCountryChange={setCountry}
          />
        )}
        <Header
          currentView={view}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={(q) => {
            setSearchQuery(q);
            setCategory('all');
            setCollection('');
            navigate('shop');
          }}
          onNavigate={(v) => {
            if (v === 'shop') handleClearFilters();
            navigate(v);
          }}
          onSelectCollection={handleSelectCollection}
          onOpenProduct={handleOpenProduct}
          wishlistCount={wishlistIds.size}
          cartCount={cartCount}
          cartBump={cartBump}
          user={user}
          onOpenAuth={openAccount}
          onOpenCartDrawer={() => setCartDrawerOpen(true)}
          onOpenWishlist={openWishlist}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          country={country}
          countries={countries}
          onCountryChange={setCountry}
        />

        <main className="flex-1 min-w-0">
          {view === 'home' && (
            <HomeView
              banners={banners}
              categories={categories}
              featuredProducts={featuredProducts}
              allProducts={mergedAllProducts}
              coupons={coupons}
              reviews={highlightReviews}
              loading={bootLoading}
              country={country}
              wishlistIds={wishlistIds}
              onSelectCategory={handleSelectCategory}
              onSelectCollection={handleSelectCollection}
              onOpenShop={() => {
                handleClearFilters();
                navigate('shop');
              }}
              onOpenProduct={handleOpenProduct}
              onAddToCart={(p, c, s) => handleAddToCart(p, c, s, 1, true)}
              onToggleWishlist={handleToggleWishlist}
              onQuickView={setQuickViewProduct}
            />
          )}

          {view === 'shop' && (
            <CatalogView
              categories={categories}
              products={mergedCatalogProducts}
              loading={catalogLoading || bootLoading}
              country={country}
              wishlistIds={wishlistIds}
              category={category}
              collection={collection}
              gender={gender}
              searchQuery={searchQuery}
              minPrice={minPrice}
              maxPrice={maxPrice}
              minRating={minRating}
              sortBy={sortBy}
              onCategoryChange={setCategory}
              onCollectionChange={setCollection}
              onGenderChange={setGender}
              onSearchChange={setSearchQuery}
              onMinPriceChange={setMinPrice}
              onMaxPriceChange={setMaxPrice}
              onMinRatingChange={setMinRating}
              onSortChange={setSortBy}
              onClearFilters={handleClearFilters}
              onOpenProduct={handleOpenProduct}
              onAddToCart={(p, c, s) => handleAddToCart(p, c, s, 1, true)}
              onToggleWishlist={handleToggleWishlist}
              onQuickView={setQuickViewProduct}
            />
          )}

          {view === 'mobiles' && (
            <MobilesView
              products={mergedAllProducts}
              coupons={coupons}
              settings={settings}
              country={country}
              loading={bootLoading}
              wishlistIds={wishlistIds}
              onOpenProduct={handleOpenProduct}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={(p, c, s) => handleAddToCart(p, c, s, 1, true)}
            />
          )}

          {view === 'product' && selectedProductSlug && (
            <ProductDetailView
              slug={selectedProductSlug}
              fallbackProduct={selectedFallbackProduct}
              user={user}
              country={country}
              settings={settings}
              wishlistIds={wishlistIds}
              onBack={handleBackFromProduct}
              onOpenProduct={handleOpenProduct}
              onAddToCart={(p, c, s, q) => handleAddToCart(p, c, s, q, true)}
              onBuyNow={handleBuyNow}
              onToggleWishlist={handleToggleWishlist}
              onQuickView={setQuickViewProduct}
            />
          )}

          {view === 'admin' && (
            <AdminPanel
              user={user}
              sqliteProducts={allProducts}
              firestoreProducts={firestoreProducts}
              firestoreSyncError={firestoreSyncError}
              onUserUpdated={setUser}
              onStorefrontChanged={() => {
                void refreshStorefront();
              }}
              onBackToStore={() => navigate('home')}
            />
          )}

          {view === 'cart' && (
            <CartPage
              items={cartItems}
              coupons={coupons}
              appliedCoupon={appliedCoupon}
              onApplyCoupon={setAppliedCoupon}
              onUpdateQty={handleUpdateCartQty}
              onRemove={handleRemoveCartItem}
              onContinueShopping={() => navigate('shop')}
              onProceedCheckout={handleProceedCheckout}
              onOpenProduct={handleOpenProduct}
            />
          )}

          {view === 'checkout' && user && (
            <CheckoutPage
              user={user}
              items={cartItems}
              appliedCoupon={appliedCoupon}
              defaultCountry={country}
              onOrderPlaced={handleOrderPlaced}
              onBackToCart={() => navigate('cart')}
            />
          )}

          {view === 'order-confirmation' && confirmedOrder && (
            <OrderConfirmation
              order={confirmedOrder}
              onTrackOrder={() => {
                setDashboardTab('tracking');
                navigate('dashboard');
              }}
              onContinueShopping={() => navigate('home')}
            />
          )}

          {view === 'dashboard' && user && (
            <CustomerDashboard
              user={user}
              activeTab={dashboardTab}
              country={country}
              cartItems={cartItems}
              wishlistProducts={wishlistProducts}
              wishlistIds={wishlistIds}
              darkMode={darkMode}
              onToggleDark={() => setDarkMode((d) => !d)}
              onTabChange={setDashboardTab}
              onUserUpdated={setUser}
              onLogout={handleLogout}
              onSwitchAccount={handleSwitchAccount}
              onOpenProduct={handleOpenProduct}
              onAddToCart={(p, c, s) => handleAddToCart(p, c, s, 1, true)}
              onToggleWishlist={handleToggleWishlist}
              onOpenCartPage={() => navigate('cart')}
              onQuickView={setQuickViewProduct}
            />
          )}

          {view === 'about' && <AboutDocsView />}
        </main>

        <Footer onNavigate={navigate} onSelectCategory={handleSelectCategory} />
      </div>

      <MobileBottomNav
        currentView={view}
        cartCount={cartCount}
        wishlistCount={wishlistIds.size}
        onNavigate={navigate}
        onOpenWishlist={openWishlist}
        onOpenCart={() => setCartDrawerOpen(true)}
        onOpenAccount={openAccount}
      />

      <CartDrawer
        open={cartDrawerOpen}
        items={cartItems}
        onClose={() => setCartDrawerOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveCartItem}
        onViewCart={() => navigate('cart')}
        onCheckout={handleProceedCheckout}
        onOpenProduct={handleOpenProduct}
      />

      <QuickViewModal
        product={quickViewProduct}
        country={country}
        wishlisted={quickViewProduct ? wishlistIds.has(quickViewProduct.id) : false}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(p, c, s, q) => handleAddToCart(p, c, s, q, true)}
        onBuyNow={handleBuyNow}
        onToggleWishlist={handleToggleWishlist}
        onViewDetails={handleOpenProduct}
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authInitialMode}
        promptContext={authPromptContext}
        defaultCountryCode={country.code}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingAuthAction(null);
          setAuthPromptContext('');
        }}
        onAuthenticated={handleAuthenticated}
        onAuthWarning={(msg) => showToast(msg, 'error')}
      />

      <div className="fixed bottom-16 lg:bottom-6 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-toast pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold ${
              t.tone === 'error'
                ? 'bg-rose-600 text-white'
                : 'bg-[#281B54] dark:bg-[#ECE6FA] text-white dark:text-[#281B54]'
            }`}
          >
            {t.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300 dark:text-emerald-700" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
