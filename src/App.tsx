import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest, setAuthToken } from './api';
import { auth, ensureFirestoreUserProfile, signOutFromFirebase } from './firebase';
import { getCountryByCode, type CountryOption } from './data/countries';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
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

  const [country, setCountry] = useState<CountryOption>(() => {
    try {
      const saved = localStorage.getItem(COUNTRY_KEY);
      return getCountryByCode(saved || 'IN');
    } catch {
      return getCountryByCode('IN');
    }
  });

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
  const [bootLoading, setBootLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Navigation & filters
  const [view, setView] = useState<AppView>('home');
  const [selectedProductSlug, setSelectedProductSlug] = useState<string>('');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('profile');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] = useState(false);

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

  // Load initial public storefront + session check
  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ banners: Banner[] }>('/api/banners'),
      apiRequest<{ categories: Category[] }>('/api/categories'),
      apiRequest<{ products: Product[] }>('/api/products'),
      apiRequest<{ coupons: Coupon[] }>('/api/coupons'),
      apiRequest<{ reviews: Review[] }>('/api/reviews/highlights'),
      apiRequest<{ user: User | null }>('/api/auth/me').catch(() => ({ user: null })),
    ])
      .then(async ([banRes, catRes, prodRes, coupRes, revRes, meRes]) => {
        if (!active) return;
        setBanners(banRes.banners);
        setCategories(catRes.categories);
        setAllProducts(prodRes.products);
        setCatalogProducts(prodRes.products);
        setCoupons(coupRes.coupons);
        setHighlightReviews(revRes.reviews);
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
  }, []);

  // Persist Firebase Google Auth sessions across refreshes
  useEffect(() => {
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

  // Persist guest / Google cart & wishlist locally
  useEffect(() => {
    if ((!user || user.authProvider === 'google') && !bootLoading) {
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
  }, [view, category, collection, gender, searchQuery, minPrice, maxPrice, minRating, sortBy]);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const navigate = (next: AppView) => {
    setView(next);
    scrollTop();
  };

  const handleSelectCategory = (slug: string) => {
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
    setSelectedProductSlug(slug);
    navigate('product');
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

  const isLocalAuthed = Boolean(user && user.authProvider !== 'google');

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
    } else {
      setCartItems((prev) => {
        const key = `${product.id}__${selColor}__${selSize}`;
        const existing = prev.find((i) => String(i.id) === key);
        if (existing) {
          return prev.map((i) =>
            String(i.id) === key
              ? { ...i, quantity: Math.min(product.stock, i.quantity + qty) }
              : i
          );
        }
        return [
          {
            id: key,
            product_id: product.id,
            slug: product.slug,
            sku: product.sku,
            name: product.name,
            price: product.price,
            original_price: product.original_price,
            discount_percent: product.discount_percent,
            stock: product.stock,
            quantity: Math.min(product.stock, qty),
            selected_color: selColor,
            selected_size: selSize,
            image_url: product.image_url,
            image_position: product.image_position,
            visual_kind: product.visual_kind,
            visual_accent: product.visual_accent,
            visual_bg: product.visual_bg,
            category_name: product.category_name,
          },
          ...prev,
        ];
      });
    }
    triggerCartBump();
    showToast(`Added ${product.name} to your bag`);
    if (openDrawer) setCartDrawerOpen(true);
  };

  const handleBuyNow = async (product: Product, color: string, size: string, qty = 1) => {
    await handleAddToCart(product, color, size, qty, false);
    if (!user) {
      setPendingCheckoutAfterAuth(true);
      setAuthInitialMode('register');
      setAuthModalOpen(true);
    } else {
      navigate('checkout');
    }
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
    } else {
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (next.has(productId)) {
          next.delete(productId);
          showToast('Removed from wishlist');
        } else {
          next.add(productId);
          showToast('Saved to wishlist');
        }
        return next;
      });
    }
  };

  const handleAuthenticated = async (authedUser: User, source: 'google' | 'local' = 'local') => {
    setUser(authedUser);
    if (authedUser.country_code) {
      setCountry(getCountryByCode(authedUser.country_code));
    }
    showToast(`Welcome, ${authedUser.name.split(' ')[0]}!`);

    if (source === 'google') {
      if (pendingCheckoutAfterAuth) {
        setPendingCheckoutAfterAuth(false);
        navigate('checkout');
      } else {
        setDashboardTab('profile');
        navigate('dashboard');
      }
      return;
    }

    const guestCartPayload = cartItems.map((i) => ({
      product_id: i.product_id,
      quantity: i.quantity,
      selected_color: i.selected_color,
      selected_size: i.selected_size,
    }));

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
      setWishlistIds(new Set(wishRes.items.map((p) => p.id)));
    } catch {
      // ignore sync edge errors
    }

    if (pendingCheckoutAfterAuth) {
      setPendingCheckoutAfterAuth(false);
      navigate('checkout');
    } else {
      setDashboardTab('profile');
      navigate('dashboard');
    }
  };

  const handleLogout = async () => {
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
    showToast('Signed out safely');
    navigate('home');
  };

  const handleProceedCheckout = () => {
    if (!user) {
      setPendingCheckoutAfterAuth(true);
      setAuthInitialMode('register');
      setAuthModalOpen(true);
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
    apiRequest<{ products: Product[] }>('/api/products')
      .then((res) => setAllProducts(res.products))
      .catch(() => {});
    navigate('order-confirmation');
    showToast(`Order ${order.order_number} confirmed!`);
  };

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const featuredProducts = useMemo(
    () => allProducts.filter((p) => p.is_featured),
    [allProducts]
  );
  const wishlistProducts = useMemo(
    () => allProducts.filter((p) => wishlistIds.has(p.id)),
    [allProducts, wishlistIds]
  );

  const openWishlist = () => {
    if (!user) {
      setAuthInitialMode('login');
      setAuthModalOpen(true);
      showToast('Sign in to manage your saved wishlist');
      return;
    }
    setDashboardTab('wishlist');
    navigate('dashboard');
  };

  const openAccount = () => {
    if (!user) {
      setAuthInitialMode('login');
      setAuthModalOpen(true);
      return;
    }
    navigate('dashboard');
  };

  return (
    <div className="min-h-screen flex bg-[#FDFCFF] dark:bg-[#110D1F] text-[#1E1733] dark:text-[#F4F1FA] overflow-x-hidden">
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
          onCountryChange={setCountry}
        />

        <main className="flex-1 min-w-0">
          {view === 'home' && (
            <HomeView
              banners={banners}
              categories={categories}
              featuredProducts={featuredProducts}
              allProducts={allProducts}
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
              products={catalogProducts}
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

          {view === 'product' && selectedProductSlug && (
            <ProductDetailView
              slug={selectedProductSlug}
              user={user}
              country={country}
              wishlistIds={wishlistIds}
              onBack={() => navigate('shop')}
              onOpenProduct={handleOpenProduct}
              onAddToCart={(p, c, s, q) => handleAddToCart(p, c, s, q, true)}
              onBuyNow={handleBuyNow}
              onToggleWishlist={handleToggleWishlist}
              onQuickView={setQuickViewProduct}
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
        defaultCountryCode={country.code}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingCheckoutAfterAuth(false);
        }}
        onAuthenticated={handleAuthenticated}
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
