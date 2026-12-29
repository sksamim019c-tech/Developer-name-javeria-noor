import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Smartphone,
  RotateCw,
  SlidersHorizontal,
  Tag,
  Heart,
  Star,
  ArrowRight,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react';
import { formatLocalPrice, type CountryOption } from '../data/countries';
import type { Coupon, Product, StoreSettings } from '../types';

interface MobilesViewProps {
  products: Product[];
  coupons: Coupon[];
  settings: StoreSettings;
  country: CountryOption;
  loading: boolean;
  wishlistIds: Set<number>;
  initialOs?: 'all' | 'android' | 'ios';
  onOpenProduct: (slug: string) => void;
  onToggleWishlist: (productId: number) => void;
  onAddToCart: (product: Product, color: string, size: string) => void;
}

const PAGE_SIZE = 12;

export function MobilesView({
  products,
  coupons,
  settings,
  country,
  loading,
  wishlistIds,
  initialOs = 'all',
  onOpenProduct,
  onToggleWishlist,
  onAddToCart,
}: MobilesViewProps) {
  const [osTab, setOsTab] = useState<'all' | 'android' | 'ios'>(initialOs);
  const [brand, setBrand] = useState('all');
  const [ram, setRam] = useState('all');
  const [storage, setStorage] = useState('all');
  const [maxPrice, setMaxPrice] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const mobileProducts = useMemo(
    () => products.filter((p) => p.category_slug === 'mobiles' && !p.is_hidden),
    [products]
  );

  const brands = useMemo(() => {
    const base = osTab === 'all' ? mobileProducts : mobileProducts.filter((p) => p.os_type === osTab);
    return Array.from(new Set(base.map((p) => p.brand).filter(Boolean) as string[])).sort();
  }, [mobileProducts, osTab]);

  const ramOptions = useMemo(
    () => Array.from(new Set(mobileProducts.map((p) => p.ram_gb || 0).filter((v) => v > 0))).sort((a, b) => a - b),
    [mobileProducts]
  );

  const storageOptions = useMemo(
    () => Array.from(new Set(mobileProducts.map((p) => p.storage_gb || 0).filter((v) => v > 0))).sort((a, b) => a - b),
    [mobileProducts]
  );

  const filtered = useMemo(() => {
    let list = mobileProducts.slice();
    if (osTab !== 'all') list = list.filter((p) => p.os_type === osTab);
    if (brand !== 'all') list = list.filter((p) => (p.brand || '').toLowerCase() === brand.toLowerCase());
    if (ram !== 'all') list = list.filter((p) => p.ram_gb === Number(ram));
    if (storage !== 'all') list = list.filter((p) => p.storage_gb === Number(storage));
    if (maxPrice !== 'all') list = list.filter((p) => p.price <= Number(maxPrice));

    if (sortBy === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'newest') list.sort((a, b) => Number(b.is_new_arrival) - Number(a.is_new_arrival) || b.id - a.id);
    else list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || b.review_count - a.review_count);
    return list;
  }, [mobileProducts, osTab, brand, ram, storage, maxPrice, sortBy]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [osTab, brand, ram, storage, maxPrice, sortBy]);

  // Smooth infinite scroll without jumping page position
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || visibleCount >= filtered.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setLoadingMore(true);
          window.setTimeout(() => {
            setVisibleCount((prev) => Math.min(filtered.length, prev + PAGE_SIZE));
            setLoadingMore(false);
          }, 220);
        }
      },
      { rootMargin: '260px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [filtered.length, visibleCount]);

  const androidCount = mobileProducts.filter((p) => p.os_type === 'android').length;
  const iphoneCount = mobileProducts.filter((p) => p.os_type === 'ios').length;
  const visibleItems = filtered.slice(0, visibleCount);
  const offersPhones = mobileProducts.filter((p) => p.discount_percent >= 8).slice(0, 6);

  const clearFilters = () => {
    setBrand('all');
    setRam('all');
    setStorage('all');
    setMaxPrice('all');
    setSortBy('featured');
  };

  return (
    <section className={`px-3 sm:px-4 lg:px-7 py-4 sm:py-6 pb-20 lg:pb-12 ${settings.enable_animations ? 'animate-page-in' : ''}`}>
      {/* Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#23154A] via-[#3A2273] to-[#5B3A9E] text-white p-5 sm:p-7 lg:p-9 mb-6 shadow-md">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] bg-white/15 px-3 py-1 rounded-full">
            <Smartphone className="w-3.5 h-3.5" />
            Verified Smartphone Store · {mobileProducts.length} Real Models
          </span>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold mt-3 leading-tight">
            Mobiles: iPhone &amp; Android Flagships
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-2 leading-relaxed max-w-xl">
            Compare authentic RAM, storage, cameras, and genuine bank/exchange offers. Swipe or drag flagship phones in interactive 360° view.
          </p>

          {/* OS Section Tabs */}
          <div className="flex flex-wrap items-center gap-2 mt-5">
            <button
              type="button"
              onClick={() => { setOsTab('all'); setBrand('all'); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                osTab === 'all'
                  ? 'bg-white text-[#2A1857] shadow'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              All Mobiles ({mobileProducts.length})
            </button>
            <button
              type="button"
              onClick={() => { setOsTab('android'); setBrand('all'); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                osTab === 'android'
                  ? 'bg-white text-[#2A1857] shadow'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              Android Phones ({androidCount})
            </button>
            <button
              type="button"
              onClick={() => { setOsTab('ios'); setBrand('all'); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                osTab === 'ios'
                  ? 'bg-white text-[#2A1857] shadow'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              iPhone ({iphoneCount})
            </button>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-3 absolute right-6 lg:right-10 bottom-0 top-0 pointer-events-none opacity-95">
          <img
            src="/src/assets/images/iphone_quarter_angle_1798369803049.jpg"
            alt="iPhone flagship"
            loading="eager"
            decoding="async"
            className="w-36 lg:w-44 h-36 lg:h-44 object-contain rounded-2xl bg-[#F5F3FA] shadow-xl -rotate-6"
          />
          <img
            src="/src/assets/images/android_quarter_angle_1798369805119.jpg"
            alt="Android flagship"
            loading="eager"
            decoding="async"
            className="w-36 lg:w-44 h-36 lg:h-44 object-contain rounded-2xl bg-[#F5F3FA] shadow-xl rotate-6 translate-y-4"
          />
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="bg-white dark:bg-[#19132E] border border-[#E9E3F5] dark:border-[#2E244E] rounded-2xl p-3 sm:p-4 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((f) => !f)}
            className="inline-flex md:hidden items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F4EFFC] dark:bg-[#271E45] text-[#281B54] dark:text-white text-xs font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>

          <div className={`${filtersOpen ? 'flex' : 'hidden'} md:flex flex-wrap items-center gap-2.5 w-full md:w-auto`}>
            <select
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              aria-label="Filter by brand"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs font-medium text-[#1F1733] dark:text-white"
            >
              <option value="all">All Brands</option>
              {brands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            <select
              value={ram}
              onChange={(e) => setRam(e.target.value)}
              aria-label="Filter by RAM"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs font-medium text-[#1F1733] dark:text-white"
            >
              <option value="all">Any RAM</option>
              {ramOptions.map((r) => (
                <option key={r} value={r}>{r} GB RAM</option>
              ))}
            </select>

            <select
              value={storage}
              onChange={(e) => setStorage(e.target.value)}
              aria-label="Filter by storage"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs font-medium text-[#1F1733] dark:text-white"
            >
              <option value="all">Any Storage</option>
              {storageOptions.map((s) => (
                <option key={s} value={s}>{s >= 1024 ? `${s / 1024} TB` : `${s} GB`}</option>
              ))}
            </select>

            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              aria-label="Filter by max price"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs font-medium text-[#1F1733] dark:text-white"
            >
              <option value="all">Any Price</option>
              <option value="30000">Under ₹30,000</option>
              <option value="50000">Under ₹50,000</option>
              <option value="80000">Under ₹80,000</option>
              <option value="120000">Under ₹1,20,000</option>
            </select>

            {(brand !== 'all' || ram !== 'all' || storage !== 'all' || maxPrice !== 'all') && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-[11px] text-[#7A6C99] dark:text-[#AEA0D0] hidden sm:inline">
              {filtered.length} phones
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort phones"
              className="h-9 px-3 rounded-lg bg-[#FAF8FE] dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-xs font-semibold text-[#281B54] dark:text-white"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
              <option value="newest">Newest Launch</option>
            </select>
          </div>
        </div>
      </div>

      {/* Phones Grid: 2 cols mobile, 3 cols tablet/laptop, 4 cols desktop, 5 on xl */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-[#F3EFFA] dark:bg-[#1E1736] h-72 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-14 rounded-2xl border border-dashed border-[#D8CFF0] dark:border-[#342958]">
          <Smartphone className="w-9 h-9 mx-auto text-[#7E67A8] mb-2" />
          <p className="text-sm font-semibold text-[#281B54] dark:text-white">No matching phones found</p>
          <p className="text-xs text-[#70618F] dark:text-[#AEA0D0] mt-1">Try loosening RAM, storage, or price filters.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 px-4 py-2 rounded-lg bg-[#5B3A9E] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4">
            {visibleItems.map((phone) => {
              const wish = wishlistIds.has(phone.id);
              const has360 = Boolean(phone.frames_360 && phone.frames_360.length >= 3);
              const storageLabel =
                (phone.storage_gb || 0) >= 1024
                  ? `${(phone.storage_gb || 0) / 1024} TB`
                  : `${phone.storage_gb || 0} GB`;

              return (
                <article
                  key={phone.id}
                  className={`group rounded-2xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] overflow-hidden flex flex-col justify-between ${
                    settings.enable_animations ? 'hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200' : ''
                  }`}
                >
                  <div>
                    <div
                      onClick={() => onOpenProduct(phone.slug)}
                      className="relative aspect-square bg-[#F5F3FA] dark:bg-[#221A3B] overflow-hidden cursor-pointer p-2.5 sm:p-4"
                    >
                      <img
                        src={phone.image_url || ''}
                        alt={phone.name}
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-full object-contain ${
                          settings.enable_animations ? 'group-hover:scale-105 transition-transform duration-300' : ''
                        }`}
                      />
                      {has360 && (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-[#281B54]/90 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                          <RotateCw className="w-2.5 h-2.5" /> 360°
                        </span>
                      )}
                      {phone.discount_percent > 0 && (
                        <span
                          className={`absolute bottom-2 left-2 bg-[#9E3F65] text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            settings.enable_animations ? 'animate-pulse' : ''
                          }`}
                        >
                          {phone.discount_percent}% OFF
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(phone.id);
                        }}
                        aria-label={wish ? 'Remove from wishlist' : 'Save to wishlist'}
                        className={`absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/90 dark:bg-[#19132E]/90 flex items-center justify-center shadow-sm cursor-pointer ${
                          wish ? 'text-[#B84A73]' : 'text-[#6A5C8A] dark:text-[#C5B7E8]'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" fill={wish ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="p-2.5 sm:p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6A4BA8] dark:text-[#BFA8F5] truncate">
                          {phone.brand || phone.sub_category}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1F1733] dark:text-white shrink-0">
                          <Star className="w-2.5 h-2.5 text-[#E0A12C]" fill="currentColor" />
                          {phone.rating.toFixed(1)}
                        </span>
                      </div>

                      <h3
                        onClick={() => onOpenProduct(phone.slug)}
                        className="text-xs sm:text-[13px] font-semibold text-[#1F1733] dark:text-white line-clamp-2 min-h-[2.4em] cursor-pointer hover:text-[#5B3A9E] dark:hover:text-[#C8B2FA]"
                      >
                        {phone.name}
                      </h3>

                      <div className="flex flex-wrap gap-1">
                        {(phone.ram_gb || 0) > 0 && (
                          <span className="text-[9px] sm:text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F3EFFA] dark:bg-[#281E47] text-[#4C3973] dark:text-[#D1C4F0]">
                            {phone.ram_gb}GB RAM
                          </span>
                        )}
                        {(phone.storage_gb || 0) > 0 && (
                          <span className="text-[9px] sm:text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F3EFFA] dark:bg-[#281E47] text-[#4C3973] dark:text-[#D1C4F0]">
                            {storageLabel}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-1.5 pt-0.5 tabular-nums">
                        <span className="text-sm sm:text-base font-extrabold text-[#1F1733] dark:text-white">
                          {formatLocalPrice(phone.price, country)}
                        </span>
                        {phone.original_price > phone.price && (
                          <span className="text-[10px] sm:text-[11px] text-[#8E84A5] line-through">
                            {formatLocalPrice(phone.original_price, country)}
                          </span>
                        )}
                      </div>
                      <p className={`text-[10px] font-medium ${phone.stock > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}`}>
                        {phone.stock > 5 ? `In stock (${phone.stock})` : phone.stock > 0 ? `Only ${phone.stock} left` : 'Out of stock'}
                      </p>
                    </div>
                  </div>

                  <div className="p-2.5 sm:p-3.5 pt-0 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(phone.slug)}
                      className="w-full h-8 sm:h-9 rounded-lg bg-[#4E2A96] hover:bg-[#3E207B] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      View Details
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={phone.stock === 0}
                      onClick={() =>
                        onAddToCart(
                          phone,
                          phone.colors[0]?.name || '',
                          phone.sizes[0] || ''
                        )
                      }
                      className="w-full h-7 sm:h-8 rounded-lg border border-[#DCD2EE] dark:border-[#392D62] text-[#4B317F] dark:text-[#D1C4F0] text-[10px] sm:text-[11px] font-semibold hover:bg-[#F5F0FC] dark:hover:bg-white/5 disabled:opacity-45 cursor-pointer"
                    >
                      Add to Bag
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Infinite scroll anchor */}
          <div ref={sentinelRef} className="mt-6 flex flex-col items-center justify-center min-h-[44px]">
            {visibleCount < filtered.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((v) => Math.min(filtered.length, v + PAGE_SIZE))}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F3EFFA] dark:bg-[#241B40] border border-[#DDD3F0] dark:border-[#382C61] text-xs font-semibold text-[#3C2673] dark:text-[#DFD4FA] cursor-pointer"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Show more phones ({filtered.length - visibleCount} remaining)
              </button>
            )}
          </div>
        </>
      )}

      {/* Offers for You Section (scroll below) */}
      {settings.enable_more_offers && (
        <section className="mt-10 pt-8 border-t border-[#ECE7F5] dark:border-[#2C224A]">
          <div className="flex items-center gap-2 mb-1">
            <Tag className="w-4 h-4 text-[#9E3F65]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9E3F65] dark:text-[#E59BB8]">
              Offers for You
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1733] dark:text-white">
            {settings.mobile_offers_headline}
          </h2>

          {/* Verified coupon cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            {coupons.map((c) => (
              <div
                key={c.code}
                className="p-4 rounded-xl bg-[#FAF7FE] dark:bg-[#1C1533] border border-[#E6DDF4] dark:border-[#312654] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#281B54] dark:bg-[#7E67A8] text-white text-[10px] font-bold tracking-wider">
                    {c.code}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                </div>
                <p className="text-xs font-semibold text-[#1F1733] dark:text-white">{c.description}</p>
                <p className="text-[11px] text-[#6E608D] dark:text-[#B1A3D2]">
                  Min order {formatLocalPrice(c.min_order, country)}
                  {c.max_discount > 0 ? ` · Max off ${formatLocalPrice(c.max_discount, country)}` : ''}
                </p>
              </div>
            ))}
          </div>

          {/* Transparent final price offer breakdown on phones */}
          {offersPhones.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-5">
              {offersPhones.map((phone) => (
                <button
                  key={phone.id}
                  type="button"
                  onClick={() => onOpenProduct(phone.slug)}
                  className="text-left flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#19132E] border border-[#EAE4F5] dark:border-[#2E244E] hover:border-[#5B3A9E] transition-colors cursor-pointer"
                >
                  <img
                    src={phone.image_url || ''}
                    alt={phone.name}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 rounded-lg bg-[#F5F3FA] object-contain p-1 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-bold text-[#1F1733] dark:text-white truncate">{phone.name}</p>
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span className="text-sm font-extrabold text-[#4E2A96] dark:text-[#CBB8FA]">
                        {formatLocalPrice(phone.price, country)}
                      </span>
                      <span className="text-[10px] text-[#8E84A5] line-through">
                        {formatLocalPrice(phone.original_price, country)}
                      </span>
                      <span className="text-[10px] font-bold text-[#9E3F65]">{phone.discount_percent}% off</span>
                    </div>
                    <p className="text-[10px] text-[#6E608D] dark:text-[#B1A3D2] line-clamp-2">
                      {phone.offer_terms || 'Transparent retail price with official brand warranty.'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </section>
  );
}
