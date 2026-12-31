import { useState } from 'react';
import {
  Shirt,
  Headphones,
  Smartphone,
  Home,
  Sparkles,
  ShoppingBag,
  BookOpen,
  Dumbbell,
  ArrowRight,
  Star,
  SlidersHorizontal,
  Crown,
  Flame,
  Gem,
  Tag,
  Check,
  Copy,
  Smile,
  Briefcase,
  Footprints,
  Watch,
  Gamepad2,
  Heart,
} from 'lucide-react';
import { HeroCarousel } from './HeroCarousel';
import { NewYear2027Banner } from './NewYear2027Banner';
import { ProductCard, ProductCardSkeleton } from './ProductCard';
import { COUNTRIES, formatLocalPrice, type CountryOption } from '../data/countries';
import type { Banner, Category, Coupon, Product, Review } from '../types';

interface HomeViewProps {
  banners: Banner[];
  categories: Category[];
  featuredProducts: Product[];
  allProducts: Product[];
  coupons?: Coupon[];
  reviews: Review[];
  loading: boolean;
  country?: CountryOption;
  wishlistIds: Set<number>;
  onSelectCategory: (slug: string) => void;
  onSelectCollection: (collection: string) => void;
  onOpenShop: () => void;
  onOpenProduct: (slug: string) => void;
  onAddToCart: (product: Product, color: string, size: string) => void;
  onToggleWishlist: (productId: number) => void;
  onQuickView?: (product: Product) => void;
}

const CAT_ICONS: Record<string, typeof Shirt> = {
  Crown,
  Shirt,
  Headphones,
  Smartphone,
  Home,
  Sparkles,
  ShoppingBag,
  BookOpen,
  Dumbbell,
  Smile,
  Briefcase,
  Footprints,
  Watch,
};

const CATEGORY_ROW_ORDER = [
  'pakistani-fashion',
  'indian-fashion',
  'western-fashion',
  'mobiles',
  'kids-wear',
  'gents-wear',
  'shoes-footwear',
  'accessories',
  'electronics',
  'fashion',
  'mobile-accessories',
  'home-kitchen',
  'beauty-personal-care',
  'grocery',
  'books-stationery',
  'sports-fitness',
];

const HOME_INTERLEAVE_ORDER = [
  'pakistani-fashion',
  'indian-fashion',
  'western-fashion',
  'mobiles',
  'kids-wear',
  'gents-wear',
  'shoes-footwear',
  'accessories',
  'electronics',
  'fashion',
  'beauty-personal-care',
  'home-kitchen',
  'mobile-accessories',
  'grocery',
  'books-stationery',
  'sports-fitness',
];

function hasTag(p: Product, tag: string) {
  return (p.collection_tags || []).includes(tag);
}

/**
 * Deterministic round-robin interleaver:
 * - Groups products by category_slug
 * - Inside each bucket, prefers products with real studio photos and higher ratings/reviews
 * - Picks one item per category following preferredOrder so homepage sections always mix
 *   clothing, kids, gents, footwear, accessories, mobiles & electronics
 * - Avoids repeating the same image URL both within a section AND across homepage sections
 *   via globalUsedImages whenever distinct photos exist
 */
function interleaveByCategory(
  list: Product[],
  preferredOrder: string[],
  limit: number,
  excludeIds?: Set<number>,
  globalUsedImages?: Set<string>
): Product[] {
  const buckets = new Map<string, Product[]>();
  const rankPool = excludeIds
    ? list.filter((p) => !excludeIds.has(p.id))
    : [...list];

  const source = rankPool.length >= limit ? rankPool : [...list];

  for (const p of source) {
    const key = p.category_slug || 'other';
    const arr = buckets.get(key) || [];
    arr.push(p);
    buckets.set(key, arr);
  }

  for (const [, arr] of buckets) {
    arr.sort((a, b) => {
      const aImg = a.image_url ? 0 : 1;
      const bImg = b.image_url ? 0 : 1;
      if (aImg !== bImg) return aImg - bImg;
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return b.review_count - a.review_count;
    });
  }

  const orderedKeys = [
    ...preferredOrder.filter((k) => buckets.has(k)),
    ...Array.from(buckets.keys()).filter((k) => !preferredOrder.includes(k)),
  ];

  const result: Product[] = [];
  const usedIds = new Set<number>();
  const usedImages = new Set<string>();

  let progressed = true;
  while (result.length < limit && progressed) {
    progressed = false;
    for (const key of orderedKeys) {
      if (result.length >= limit) break;
      const bucket = buckets.get(key);
      if (!bucket || bucket.length === 0) continue;

      // 1. Prefer an unused product whose image hasn't appeared anywhere on the homepage yet
      let idx = bucket.findIndex(
        (p) =>
          !usedIds.has(p.id) &&
          p.image_url &&
          !usedImages.has(p.image_url) &&
          (!globalUsedImages || !globalUsedImages.has(p.image_url))
      );
      // 2. Otherwise prefer a photo unique inside this section
      if (idx === -1) {
        idx = bucket.findIndex(
          (p) => !usedIds.has(p.id) && p.image_url && !usedImages.has(p.image_url)
        );
      }
      // 3. Fallback to any product with an image
      if (idx === -1) {
        idx = bucket.findIndex((p) => !usedIds.has(p.id) && p.image_url);
      }
      if (idx === -1) {
        idx = bucket.findIndex((p) => !usedIds.has(p.id));
      }
      if (idx === -1) continue;

      const [picked] = bucket.splice(idx, 1);
      usedIds.add(picked.id);
      if (picked.image_url) {
        usedImages.add(picked.image_url);
        globalUsedImages?.add(picked.image_url);
      }
      result.push(picked);
      progressed = true;
    }
  }

  return result;
}

export function HomeView({
  banners,
  categories,
  featuredProducts,
  allProducts,
  coupons = [],
  reviews,
  loading,
  country = COUNTRIES[0],
  wishlistIds,
  onSelectCategory,
  onSelectCollection,
  onOpenShop,
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
  onQuickView,
}: HomeViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [burstDealId, setBurstDealId] = useState<number | null>(null);

  const handleCopyCoupon = (code: string) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch {
      // ignore clipboard restrictions inside sandboxed iframes
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((curr) => (curr === code ? null : curr)), 2000);
  };

  const handleDealHeart = (id: number) => {
    onToggleWishlist(id);
    setBurstDealId(id);
    setTimeout(() => setBurstDealId((curr) => (curr === id ? null : curr)), 450);
  };

  // Put Mobiles right inside the main category row alongside Fashion & Electronics
  const sortedCategories = [...categories].sort((a, b) => {
    const ai = CATEGORY_ROW_ORDER.indexOf(a.slug);
    const bi = CATEGORY_ROW_ORDER.indexOf(b.slug);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.sort_order - b.sort_order;
  });

  // Track used photos across ALL homepage product grids so images don't repeat section-to-section
  const globalUsedImages = new Set<string>();

  // Curate balanced mixed sections: fashion -> mobile -> kids -> gents -> shoes -> accessories -> electronics
  const trendingPool = allProducts.filter(
    (p) => hasTag(p, 'trending') || p.badge === 'TRENDING' || Boolean(p.image_url)
  );
  const trendingProducts = interleaveByCategory(
    trendingPool,
    HOME_INTERLEAVE_ORDER,
    8,
    undefined,
    globalUsedImages
  );
  const usedIds = new Set(trendingProducts.map((p) => p.id));

  const newArrivalsPool = allProducts.filter((p) => p.is_new_arrival || hasTag(p, 'new'));
  const newArrivals = interleaveByCategory(
    newArrivalsPool.length >= 4 ? newArrivalsPool : allProducts,
    ['kids-wear', 'gents-wear', 'shoes-footwear', 'accessories', 'western-fashion', 'pakistani-fashion', 'mobiles', 'indian-fashion'],
    4,
    usedIds,
    globalUsedImages
  );
  newArrivals.forEach((p) => usedIds.add(p.id));

  const bestSellersPool = allProducts.filter((p) => p.is_bestseller || hasTag(p, 'bestseller'));
  const bestSellers = interleaveByCategory(
    bestSellersPool.length >= 4 ? bestSellersPool : allProducts,
    ['indian-fashion', 'shoes-footwear', 'electronics', 'accessories', 'gents-wear', 'mobiles', 'pakistani-fashion', 'kids-wear'],
    4,
    usedIds,
    globalUsedImages
  );
  bestSellers.forEach((p) => usedIds.add(p.id));

  const festivePool = allProducts.filter(
    (p) =>
      hasTag(p, 'festive') ||
      p.badge === 'FESTIVE' ||
      p.category_slug === 'pakistani-fashion' ||
      p.category_slug === 'indian-fashion' ||
      p.category_slug === 'kids-wear'
  );
  const festiveCollection = interleaveByCategory(
    festivePool,
    ['pakistani-fashion', 'indian-fashion', 'kids-wear', 'gents-wear'],
    4,
    usedIds,
    globalUsedImages
  );
  festiveCollection.forEach((p) => usedIds.add(p.id));

  const premiumPool = allProducts.filter((p) => hasTag(p, 'premium') || p.price >= 5500);
  const premiumCollection = interleaveByCategory(
    premiumPool.length >= 4 ? premiumPool : allProducts,
    ['accessories', 'shoes-footwear', 'gents-wear', 'mobiles', 'pakistani-fashion', 'electronics'],
    4,
    usedIds,
    globalUsedImages
  );
  premiumCollection.forEach((p) => usedIds.add(p.id));

  const featuredShow = interleaveByCategory(
    featuredProducts.length >= 4 ? featuredProducts : allProducts,
    ['western-fashion', 'kids-wear', 'gents-wear', 'shoes-footwear', 'accessories', 'mobiles', 'electronics', 'indian-fashion'],
    4,
    usedIds,
    globalUsedImages
  );

  const newDepartmentSpotlights = [
    {
      title: 'Kids Festive Wear',
      tag: 'Boys & Girls · Ages 2–14',
      slug: 'kids-wear',
      image: '/src/assets/images/kids_festive_wear_1798371847356.jpg',
      accent: 'from-[#2A194A]/90 via-[#2A194A]/30 to-transparent',
    },
    {
      title: 'Gents Linen & Smart Casual',
      tag: 'Tailored Menswear',
      slug: 'gents-wear',
      image: '/src/assets/images/gents_smart_casual_1798371847291.jpg',
      accent: 'from-[#172838]/90 via-[#172838]/30 to-transparent',
    },
    {
      title: 'Shoes & Footwear',
      tag: 'Heels, Loafers & Sneakers',
      slug: 'shoes-footwear',
      image: '/src/assets/images/womens_block_heels_1798371847710.jpg',
      accent: 'from-[#3B1D34]/90 via-[#3B1D34]/30 to-transparent',
    },
    {
      title: 'Watches & Accessories',
      tag: 'Handbags, Eyewear & Jewelry',
      slug: 'accessories',
      image: '/src/assets/images/luxury_accessories_flatlay_1798371848900.jpg',
      accent: 'from-[#1F1536]/90 via-[#1F1536]/30 to-transparent',
    },
  ];

  const fashionCollections = [
    {
      title: 'Pakistani Lawn & Chiffon',
      tag: 'Summer Edit',
      slug: 'pakistani-fashion',
      image: '/src/assets/images/pakistani_lawn_pastel_1798370920247.jpg',
      accent: 'from-[#17302A]/90 via-[#17302A]/30 to-transparent',
    },
    {
      title: 'Farshi Salwar & Festive',
      tag: 'New Silhouette',
      slug: 'pakistani-fashion',
      image: '/src/assets/images/pakistani_farshi_suit_1798370918819.jpg',
      accent: 'from-[#2D1A42]/90 via-[#2D1A42]/30 to-transparent',
    },
    {
      title: 'Chikankari & Organza Sarees',
      tag: 'Indian Heritage',
      slug: 'indian-fashion',
      image: '/src/assets/images/indian_designer_saree_1798370919338.jpg',
      accent: 'from-[#3B1826]/90 via-[#3B1826]/30 to-transparent',
    },
    {
      title: 'Dresses, Shirts & Denim',
      tag: 'Western Edit',
      slug: 'western-fashion',
      image: '/src/assets/images/western_dress_editorial_1798370919919.jpg',
      accent: 'from-[#231940]/90 via-[#231940]/30 to-transparent',
    },
  ];

  const renderSection = (
    kicker: string,
    title: string,
    items: Product[],
    collectionKey: string,
    icon?: React.ReactNode
  ) => (
    <section className="px-3 sm:px-4 lg:px-6 mt-7 sm:mt-9">
      <div className="flex items-end justify-between gap-3 mb-3 sm:mb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] sm:text-[10.5px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
            {icon}
            {kicker}
          </p>
          <h2 className="font-display text-xl sm:text-2xl lg:text-[26px] font-medium text-[#1F1733] dark:text-white mt-0.5">
            {title}
          </h2>
        </div>
        <button
          onClick={() => onSelectCollection(collectionKey)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
        >
          View all <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : items.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                country={country}
                animationIndex={idx}
                wishlisted={wishlistIds.has(product.id)}
                onOpenProduct={onOpenProduct}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
                onQuickView={onQuickView}
              />
            ))}
      </div>
    </section>
  );

  // Flipkart-inspired primary category icons (exact LUXORA theme colours)
  const primaryCategoryTiles: {
    key: string;
    label: string;
    icon: typeof Shirt;
    onClick: () => void;
    active?: boolean;
  }[] = [
    { key: 'for-you', label: 'For You', icon: ShoppingBag, onClick: onOpenShop, active: true },
    { key: 'fashion', label: 'Fashion', icon: Shirt, onClick: () => onSelectCategory('fashion') },
    { key: 'mobiles', label: 'Mobiles', icon: Smartphone, onClick: () => onSelectCategory('mobiles') },
    { key: 'gadgets', label: 'Gadgets', icon: Watch, onClick: () => onSelectCategory('mobile-accessories') },
    { key: 'electronics', label: 'Electronics', icon: Headphones, onClick: () => onSelectCategory('electronics') },
    { key: 'beauty', label: 'Beauty', icon: Sparkles, onClick: () => onSelectCategory('beauty-personal-care') },
    { key: 'home', label: 'Home', icon: Home, onClick: () => onSelectCategory('home-kitchen') },
    {
      key: 'gaming',
      label: 'Gaming',
      icon: Gamepad2,
      onClick: () => onSelectCategory('electronics'),
    },
  ];

  // Top discounted real products for the featured deals strip
  const topDeals = [...allProducts]
    .filter((p) => Boolean(p.image_url) && p.discount_percent > 0)
    .sort((a, b) => b.discount_percent - a.discount_percent || b.review_count - a.review_count)
    .slice(0, 6);

  const topDiscountPercent = topDeals.length > 0 ? topDeals[0].discount_percent : 0;
  const featuredCoupon =
    coupons.find((c) => c.code.toUpperCase() === 'LUXORA20') || coupons[0] || null;

  return (
    <div className="animate-page-in">
      {/* 1. Compact Icon Category Bar (Flipkart-inspired structure, LUXORA purple palette) */}
      <section className="px-3 sm:px-4 lg:px-6 pt-3" aria-label="Shop by category">
        <div className="bg-white dark:bg-[#19132E] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] px-2 sm:px-3 py-2 sm:py-2.5 shadow-xs">
          <div className="flex items-stretch justify-between gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
            {primaryCategoryTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.key}
                  type="button"
                  onClick={tile.onClick}
                  className="group flex flex-col items-center justify-center gap-1 sm:gap-1.5 min-w-[66px] sm:min-w-[78px] shrink-0 md:shrink md:flex-1 py-1 px-1.5 sm:py-1.5 sm:px-2 rounded-lg hover:bg-[#F5F1FC] dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <span
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${
                      tile.active
                        ? 'bg-[#281B54] text-white dark:bg-[#5B3A9E]'
                        : 'bg-[#F5F1FC] text-[#5B3A9E] dark:bg-[#251C42] dark:text-[#CBB8FA]'
                    }`}
                  >
                    <Icon className="w-5 h-5" strokeWidth={1.8} />
                  </span>
                  <span
                    className={`text-[11.5px] whitespace-nowrap leading-none ${
                      tile.active
                        ? 'font-bold text-[#281B54] dark:text-white'
                        : 'font-semibold text-[#403657] dark:text-[#CFC5E8]'
                    }`}
                  >
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Secondary full catalog links (preserves all existing LUXORA categories) */}
          <div className="mt-2 pt-2 border-t border-[#F0ECF7] dark:border-[#261E41] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={onOpenShop}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#DFD8EE] dark:border-[#362B5A] text-[11px] font-semibold text-[#281B54] dark:text-white hover:bg-[#F5F1FC] dark:hover:bg-white/5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3 h-3" />
              All ({allProducts.length})
            </button>
            {sortedCategories.map((cat) => {
              const Icon = CAT_ICONS[cat.icon] || ShoppingBag;
              return (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.slug)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-[#5A4F73] dark:text-[#C8BFE0] hover:bg-[#F4F0FA] dark:hover:bg-white/5 hover:text-[#281B54] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Icon className="w-3 h-3 text-[#6A4CA8] dark:text-[#B9A4ED]" strokeWidth={1.8} />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Animated Auto-Sliding Promotional Hero Banner */}
      <HeroCarousel
        banners={banners}
        onShopCategory={onSelectCategory}
        onExploreAll={onOpenShop}
      />

      {/* 2b. Premium Animated New Year 2027 Offer Slider */}
      <NewYear2027Banner
        topDiscountPercent={topDiscountPercent}
        featuredCoupon={featuredCoupon}
        saleEndIso={null}
        onShopSale={() => onSelectCollection('sale')}
        onSelectCategory={onSelectCategory}
        onExploreAll={onOpenShop}
      />

      {/* 3. Still Looking / Top Deals Showcase (2-col mobile, 3-col tablet, 6-col desktop & Chrome Desktop Site mode) */}
      {(loading || topDeals.length > 0) && (
        <section className="px-3 sm:px-4 lg:px-6 mt-4 sm:mt-5" aria-label="Top deals for you">
          <div className="rounded-2xl bg-[#281B54] dark:bg-[#1A1333] p-3 sm:p-4 shadow-sm border border-[#3E2D73]/50">
            <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3 px-0.5 sm:px-1">
              <div className="flex items-center gap-2 min-w-0">
                <Tag className="w-4 h-4 text-[#D9C7FF] shrink-0" />
                <h2 className="text-[14px] sm:text-[15px] font-semibold text-white tracking-wide truncate">
                  Top Deals picked for you
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectCollection('sale')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#DFD1FA] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                See all <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3">
              {loading
                ? Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white/95 dark:bg-[#231B40] p-2 flex flex-col gap-2"
                    >
                      <div className="w-full aspect-square rounded-lg shimmer-skeleton" />
                      <div className="h-2.5 w-2/3 rounded shimmer-skeleton" />
                      <div className="h-3.5 w-1/2 rounded shimmer-skeleton" />
                    </div>
                  ))
                : topDeals.map((deal, idx) => {
                    const wished = wishlistIds.has(deal.id);
                    const isBursting = burstDealId === deal.id;
                    const dealPrice = formatLocalPrice(deal.price, country);
                    const dealOrig = formatLocalPrice(deal.original_price, country);
                    return (
                      <article
                        key={deal.id}
                        style={{ animationDelay: `${Math.min(idx, 5) * 40}ms` }}
                        className="group animate-card-in flex flex-col w-full min-w-0 h-full overflow-hidden rounded-xl bg-white dark:bg-[#231B40] p-2 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md border border-transparent hover:border-[#CBB8FA]"
                      >
                        <div
                          onClick={() => onOpenProduct(deal.slug)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenProduct(deal.slug);
                            }
                          }}
                          className="relative w-full aspect-square rounded-lg overflow-hidden bg-[#F7F5FC] dark:bg-[#1A142F] shrink-0 cursor-pointer"
                        >
                          {deal.image_url && (
                            <img
                              src={deal.image_url}
                              alt={deal.name}
                              loading="lazy"
                              decoding="async"
                              className={`absolute inset-0 w-full h-full ${
                                deal.visual_kind === 'phone'
                                  ? 'object-contain p-1.5'
                                  : 'object-cover object-top'
                              } group-hover:scale-105 group-active:scale-[0.99] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]`}
                            />
                          )}
                          <span className="badge-sheen absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded bg-[#B84A73] text-white text-[9.5px] font-bold tabular-nums leading-none shadow-sm">
                            -{deal.discount_percent}%
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDealHeart(deal.id);
                            }}
                            aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                            className={`absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full flex items-center justify-center backdrop-blur-sm transition-transform cursor-pointer ${
                              isBursting ? 'animate-heart-pop' : 'active:scale-90'
                            } ${
                              wished
                                ? 'bg-white text-[#B84A73] shadow-sm'
                                : 'bg-white/85 dark:bg-[#1A142F]/80 text-[#5C5374] dark:text-[#D1C7E8] hover:text-[#B84A73]'
                            }`}
                          >
                            <Heart className="w-3 h-3" fill={wished ? 'currentColor' : 'none'} strokeWidth={2} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenProduct(deal.slug)}
                          className="mt-2 flex-1 flex flex-col items-start text-left min-w-0 w-full cursor-pointer"
                        >
                          <span className="text-[10px] uppercase tracking-[0.06em] text-[#6E6189] dark:text-[#AEA0D0] truncate w-full">
                            {deal.category_name}
                          </span>
                          <span className="text-[11.5px] sm:text-xs font-semibold text-[#1F1733] dark:text-white line-clamp-1 w-full mt-0.5 group-hover:text-[#5B3A9E] dark:group-hover:text-[#CBB8FA]">
                            {deal.name}
                          </span>
                          <div className="mt-auto pt-1 flex items-center justify-between gap-1 w-full tabular-nums">
                            <div className="flex items-baseline gap-1 min-w-0">
                              <span className="text-xs font-bold text-[#1F1733] dark:text-white whitespace-nowrap">
                                {dealPrice}
                              </span>
                              {deal.original_price > deal.price && (
                                <span className="text-[9.5px] text-[#9288AA] line-through truncate sm:hidden xl:inline">
                                  {dealOrig}
                                </span>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#2E224A] dark:text-[#E2DAF5] shrink-0">
                              <Star className="w-2.5 h-2.5 text-[#E0A12C] fill-[#E0A12C]" />
                              {deal.rating.toFixed(1)}
                            </span>
                          </div>
                        </button>
                      </article>
                    );
                  })}
            </div>
          </div>
        </section>
      )}

      {/* 4. Pakistani / Indian / Western Signature Fashion Triptych */}
      <section className="px-3 sm:px-4 lg:px-6 mt-5 sm:mt-6 grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <button
          onClick={() => onSelectCategory('pakistani-fashion')}
          className="group relative rounded-2xl overflow-hidden h-[215px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/pakistani_festive_suit_1798367909806.jpg"
            alt="Pakistani Designer Suits"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1B0F38]/90 via-[#1B0F38]/30 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#DFD1FA] font-semibold">
              Pakistani Fashion
            </p>
            <h3 className="font-display text-xl font-medium mt-0.5">
              Embroidered &amp; Lawn Suits
            </h3>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-white/95">
              Explore Collection <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </button>

        <button
          onClick={() => onSelectCategory('indian-fashion')}
          className="group relative rounded-2xl overflow-hidden h-[200px] sm:h-[220px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/indian_anarkali_suit_1798367909736.jpg"
            alt="Indian Anarkali & Chikankari Collection"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#36132E]/90 via-[#36132E]/30 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#FAD1E5] font-semibold">
              Indian Fashion
            </p>
            <h3 className="font-display text-xl font-medium mt-0.5">
              Chikankari, Anarkali &amp; Sarees
            </h3>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-white/95">
              Explore Collection <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </button>

        <button
          onClick={() => onSelectCategory('western-fashion')}
          className="group relative rounded-2xl overflow-hidden h-[200px] sm:h-[220px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/western_coord_denim_1798370921451.jpg"
            alt="Western Fashion Shirts, Denim & Dresses"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1336]/90 via-[#1A1336]/30 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D7CEFC] font-semibold">
              Western Fashion
            </p>
            <h3 className="font-display text-xl font-medium mt-0.5">
              Dresses, Denim &amp; Shirts
            </h3>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-white/95">
              Explore Collection <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </button>
      </section>

      {/* 4. Trending Now (Balanced Mix: Clothes -> Mobile -> Kids -> Gents -> Shoes -> Accessories) */}
      {renderSection(
        'Fashion, Mobiles, Kids & Lifestyle Mix',
        'Trending Now',
        trendingProducts,
        'trending',
        <Flame className="w-3.5 h-3.5 text-rose-500" />
      )}

      {/* 4b. New Departments 4-Card Spotlight Grid */}
      <section className="px-3 sm:px-4 lg:px-7 mt-9" aria-label="Explore new departments">
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#6D45BA]" />
              Newly Expanded Departments
            </p>
            <h2 className="font-display text-xl sm:text-2xl lg:text-[28px] font-medium text-[#1F1733] dark:text-white mt-0.5">
              Kids, Gents, Footwear &amp; Accessories
            </h2>
          </div>
          <button
            onClick={onOpenShop}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Browse all <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {newDepartmentSpotlights.map((dept) => (
            <button
              key={dept.title}
              onClick={() => onSelectCategory(dept.slug)}
              className="group relative rounded-2xl overflow-hidden h-[195px] sm:h-[230px] text-left cursor-pointer border border-[#ECE8F4] dark:border-[#2C224A] shadow-sm"
            >
              <img
                src={dept.image}
                alt={dept.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
              />
              <div className={`absolute inset-0 bg-gradient-to-t ${dept.accent}`} />
              <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/85 font-semibold">
                  {dept.tag}
                </p>
                <h3 className="font-display text-lg font-medium leading-snug mt-0.5">
                  {dept.title}
                </h3>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-white/95">
                  Shop Now <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 5. Dedicated Fashion Collections & Exclusive Fashion Offers */}
      <section className="px-3 sm:px-4 lg:px-6 mt-9 sm:mt-10">
        <div className="flex items-end justify-between gap-3 mb-3 sm:mb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] sm:text-[10.5px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
              <Tag className="w-3.5 h-3.5 text-[#6D45BA]" />
              Exclusive Apparel Deals
            </p>
            <h2 className="font-display text-xl sm:text-2xl lg:text-[26px] font-medium text-[#1F1733] dark:text-white mt-0.5">
              Fashion Collections &amp; Offers
            </h2>
          </div>
          <button
            onClick={() => onSelectCollection('sale')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            View sale <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {fashionCollections.map((col) => (
            <button
              key={col.title}
              onClick={() => onSelectCategory(col.slug)}
              className="group relative rounded-2xl overflow-hidden h-[195px] sm:h-[235px] text-left cursor-pointer border border-[#ECE8F4] dark:border-[#2C224A]"
            >
              <img
                src={col.image}
                alt={col.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
              <div className={`absolute inset-0 bg-gradient-to-t ${col.accent}`} />
              <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                <p className="text-[10px] uppercase tracking-[0.18em] text-white/85 font-semibold">
                  {col.tag}
                </p>
                <h3 className="font-display text-lg font-medium leading-snug mt-0.5">
                  {col.title}
                </h3>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-white/95">
                  Shop now <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {coupons.length > 0 && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {coupons.slice(0, 4).map((c) => {
              const isCopied = copiedCode === c.code;
              return (
                <div
                  key={c.code}
                  className="p-3.5 rounded-xl bg-[#F7F3FD] dark:bg-[#1B1433] border border-[#E5DAF8] dark:border-[#322656] flex items-start justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[0.14em] text-[#4E2E96] dark:text-[#CBB8FA]">
                      {c.code}
                    </p>
                    <p className="text-[11.5px] text-[#4C4266] dark:text-[#CFC5E8] mt-1 leading-snug">
                      {c.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(c.code)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#271E47] border border-[#DDD1F3] dark:border-[#3F316D] text-[10.5px] font-semibold text-[#281B54] dark:text-white hover:bg-[#EFE8FB] dark:hover:bg-[#32265C] cursor-pointer transition-colors"
                    aria-label={`Copy coupon code ${c.code}`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Dual Campaign Showcase */}
      <section className="px-3 sm:px-4 lg:px-6 mt-9 sm:mt-10 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <button
          onClick={() => onSelectCollection('festive')}
          className="group relative rounded-2xl overflow-hidden h-[245px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/velvet_wedding_collection_1798367910008.jpg"
            alt="Luxury Velvet Wedding & Festive Collection"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(25,14,56,0.9) 0%, rgba(39,22,82,0.52) 55%, transparent 100%)',
            }}
          />
          <div className="relative z-10 h-full p-6 sm:p-7 flex flex-col justify-center max-w-xs">
            <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#E6D4F8] font-semibold">
              Wedding &amp; Festive
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-medium text-white mt-1.5 leading-tight">
              Velvet &amp; Zardozi Couture
            </h3>
            <p className="text-xs text-[#DFD7F2] mt-2">
              Rich micro-velvet suits, bridal shararas, and heirloom shawls.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              Shop Festive <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </button>

        <button
          onClick={() => onSelectCategory('electronics')}
          className="group relative rounded-2xl overflow-hidden h-[220px] sm:h-[250px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/hero_headphones_purple_1798366505761.jpg"
            alt="Wireless Headphones Collection"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(25,14,56,0.9) 0%, rgba(39,22,82,0.58) 52%, transparent 100%)',
            }}
          />
          <div className="relative z-10 h-full p-6 sm:p-7 flex flex-col justify-center max-w-xs">
            <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#D7CBF5] font-semibold">
              Special Offer
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-medium text-white mt-1.5 leading-tight">
              Studio Audio &amp; Wearables
            </h3>
            <p className="text-xs text-[#DFD7F2] mt-2">
              Up to 35% off active noise-cancelling headphones and smartwatches.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              Shop Electronics <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </button>
      </section>

      {/* 7. Mixed Product Sections */}
      {renderSection('Fresh Drops', 'New Arrivals', newArrivals, 'new')}
      {renderSection('Top Rated', 'Best Sellers', bestSellers, 'bestseller')}
      {renderSection(
        'Celebration Edit',
        'Festive Collection',
        festiveCollection,
        'festive',
        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
      )}
      {renderSection(
        'Atelier Luxury',
        'Premium Collection',
        premiumCollection,
        'premium',
        <Gem className="w-3.5 h-3.5 text-[#6D45BA]" />
      )}

      {/* 8. Men's & Everyday Favorites Banner */}
      <section className="px-3 sm:px-4 lg:px-7 mt-10">
        <button
          onClick={() => onOpenShop()}
          className="group relative w-full rounded-2xl overflow-hidden h-[200px] sm:h-[220px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/mens_ethnic_kurta_1798367911639.jpg"
            alt="Men's Ethnic & Everyday Collection"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1D123A]/92 via-[#2B1B54]/65 to-transparent" />
          <div className="relative z-10 h-full px-6 sm:px-10 flex flex-col justify-center max-w-md">
            <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#E0D2FA] font-semibold">
              Men &amp; Women · {allProducts.length}+ Styles
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-medium text-white mt-1 leading-tight">
              Worldwide Fashion Delivered to Your Door
            </h3>
            <p className="text-xs text-[#DFD7F2] mt-2">
              Shipping to India, Pakistan, UAE, UK, USA, Canada, Europe &amp; more.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              Browse Full Catalog <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </button>
      </section>

      {/* 9. Featured Favorites (Mixed Across Categories) */}
      {renderSection('Curated Edit', 'Featured Favorites', featuredShow, 'featured')}

      {/* 10. Animated Marquee Strip */}
      <div className="mt-12 overflow-hidden bg-[#281B54] text-[#EDE7FA] py-2.5 border-y border-white/10">
        <div className="flex w-max animate-marquee items-center gap-10 text-[11px] font-semibold tracking-[0.22em] uppercase">
          {Array.from({ length: 2 }).map((_, dup) => (
            <div key={dup} className="flex items-center gap-10 shrink-0">
              <span>{allProducts.length}+ Unique Fashion, Mobile &amp; Lifestyle Picks</span>
              <span aria-hidden="true">·</span>
              <span>Worldwide Shipping To 14 Countries</span>
              <span aria-hidden="true">·</span>
              <span>Use LUXORA20 For 20% Off</span>
              <span aria-hidden="true">·</span>
              <span>Pakistani, Indian &amp; Western Collections</span>
              <span aria-hidden="true">·</span>
              <span>Cash On Delivery &amp; Demo UPI</span>
              <span aria-hidden="true">·</span>
            </div>
          ))}
        </div>
      </div>

      {/* 11. Customer Reviews */}
      {reviews.length > 0 && (
        <section className="px-3 sm:px-4 lg:px-7 mt-11">
          <div className="mb-5">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
              Verified Feedback
            </p>
            <h2 className="font-display text-2xl sm:text-[28px] font-medium text-[#1F1733] dark:text-white mt-0.5">
              Loved by Shoppers
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {reviews.slice(0, 3).map((rev) => (
              <article
                key={rev.id}
                className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#E0A12C]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5" fill="currentColor" />
                    ))}
                  </div>
                  <h3 className="text-sm font-semibold text-[#1F1733] dark:text-white mt-2.5">
                    {rev.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#5F5577] dark:text-[#B9AFD1] mt-1.5">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
                <div className="pt-3 border-t border-[#F2EEF8] dark:border-[#271F43] flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#281B54] dark:text-white">
                    {rev.author_name}
                  </span>
                  {rev.product_slug && (
                    <button
                      onClick={() => onOpenProduct(rev.product_slug!)}
                      className="text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline truncate max-w-[140px] cursor-pointer"
                    >
                      {rev.product_name}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
