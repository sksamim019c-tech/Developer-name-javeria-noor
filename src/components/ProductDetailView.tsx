import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  ShoppingBag,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  CheckCircle2,
  Zap,
  Globe,
  Tag,
} from 'lucide-react';
import { apiRequest } from '../api';
import {
  COUNTRIES,
  formatCountryLocalTime,
  formatLocalPrice,
  getEstimatedDeliveryRange,
  type CountryOption,
} from '../data/countries';
import { ProductVisual } from './ProductVisual';
import { Phone360Viewer } from './Phone360Viewer';
import { ProductCard } from './ProductCard';
import type { Coupon, Product, Review, StoreSettings, User } from '../types';

interface ProductDetailViewProps {
  slug: string;
  fallbackProduct?: Product | null;
  user: User | null;
  country?: CountryOption;
  settings?: StoreSettings;
  wishlistIds: Set<number>;
  onBack: () => void;
  onOpenProduct: (slug: string) => void;
  onAddToCart: (product: Product, color: string, size: string, qty: number) => void;
  onBuyNow: (product: Product, color: string, size: string, qty: number) => void;
  onToggleWishlist: (productId: number) => void;
  onQuickView?: (product: Product) => void;
}

const DEFAULT_SETTINGS: StoreSettings = {
  enable_similar_products: true,
  enable_more_offers: true,
  enable_animations: true,
  mobile_offers_headline: 'Genuine Bank, Exchange & No-Cost EMI Deals',
};

export function ProductDetailView({
  slug,
  fallbackProduct = null,
  user,
  country = COUNTRIES[0],
  settings = DEFAULT_SETTINGS,
  wishlistIds,
  onBack,
  onOpenProduct,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onQuickView,
}: ProductDetailViewProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [activeSlide, setActiveSlide] = useState(0);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revName, setRevName] = useState(user?.name ?? '');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revMsg, setRevMsg] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setRevMsg('');
    setActiveSlide(0);

    // If this product came directly from Firestore (added via EarnShop Admin APK), render immediately
    if (fallbackProduct && fallbackProduct.source === 'firestore') {
      setProduct(fallbackProduct);
      setReviews([]);
      setRelated([]);
      setOffers([]);
      setSelectedColor(fallbackProduct.colors[0]?.name ?? '');
      setSelectedSize(fallbackProduct.sizes[0] ?? '');
      setQty(1);
      setLoading(false);
      return;
    }

    apiRequest<{ product: Product; reviews: Review[]; related: Product[]; offers?: Coupon[] }>(
      `/api/products/${encodeURIComponent(slug)}`
    )
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setReviews(res.reviews);
        setRelated(res.related);
        setOffers(res.offers || []);
        setSelectedColor(res.product.colors[0]?.name ?? '');
        setSelectedSize(res.product.sizes[0] ?? '');
        setQty(1);
      })
      .catch((err) => {
        if (!active) return;
        if (fallbackProduct) {
          setProduct(fallbackProduct);
          setSelectedColor(fallbackProduct.colors[0]?.name ?? '');
          setSelectedSize(fallbackProduct.sizes[0] ?? '');
          setQty(1);
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load product.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, fallbackProduct]);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setRevSubmitting(true);
    setRevMsg('');
    try {
      const res = await apiRequest<{ reviews: Review[] }>(
        `/api/products/${encodeURIComponent(product.slug)}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({
            rating: revRating,
            title: revTitle,
            comment: revComment,
            author_name: user ? user.name : revName || 'Guest Shopper',
          }),
        }
      );
      setReviews(res.reviews);
      setRevTitle('');
      setRevComment('');
      setRevMsg('Thank you! Your review has been published.');
    } catch (err) {
      setRevMsg(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setRevSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="px-4 lg:px-7 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8 animate-pulse">
        <div className="aspect-[4/4.2] bg-[#F1EDF7] dark:bg-[#231C3D] rounded-2xl" />
        <div className="space-y-4">
          <div className="h-4 w-28 bg-[#ECE7F5] dark:bg-[#2B234A] rounded" />
          <div className="h-10 w-3/4 bg-[#E6E0F2] dark:bg-[#312854] rounded" />
          <div className="h-6 w-40 bg-[#ECE7F5] dark:bg-[#2B234A] rounded" />
          <div className="h-24 w-full bg-[#F1EDF7] dark:bg-[#231C3D] rounded" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="px-4 lg:px-7 py-16 text-center">
        <p className="font-display text-2xl text-[#281B54] dark:text-white">
          {error || 'Product not found'}
        </p>
        <button
          onClick={onBack}
          className="mt-4 px-5 py-2.5 rounded-lg bg-[#5B3A9E] text-white text-xs font-semibold cursor-pointer"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const wishlisted = wishlistIds.has(product.id);
  const activeColorHex =
    product.colors.find((c) => c.name === selectedColor)?.hex ?? product.visual_accent;

  // Build multi-angle gallery slides (studio view + zoomed detail + alternate color silhouettes)
  const gallerySlides: { label: string; imageUrl: string | null; pos?: string; accent: string; scale?: string }[] = [
    {
      label: 'Studio View',
      imageUrl: product.image_url,
      pos: product.image_position || 'center',
      accent: activeColorHex,
    },
    ...(product.image_url
      ? [
          {
            label: 'Fabric & Detail',
            imageUrl: product.image_url,
            pos: 'center 25%',
            accent: activeColorHex,
            scale: 'scale-150',
          },
        ]
      : []),
    ...product.colors.slice(0, 3).map((c) => ({
      label: c.name,
      imageUrl: null,
      accent: c.hex,
    })),
  ];

  const currentSlide = gallerySlides[activeSlide] || gallerySlides[0];

  return (
    <div className="px-3 sm:px-4 lg:px-6 py-4 sm:py-6 pb-32 lg:pb-10 animate-page-in">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to products
      </button>

      {/* Main Split: Stacked on mobile, Sticky Visual Left + Purchase Module Right on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-3">
          {product.category_slug === 'mobiles' || (product.frames_360 && product.frames_360.length >= 3) || (product.gallery && product.gallery.length > 1) ? (
            <Phone360Viewer
              name={product.name}
              primaryImage={product.image_url}
              gallery={product.gallery}
              frames360={product.frames_360}
              badge={product.badge}
              enableAnimations={settings.enable_animations}
            />
          ) : (
            <>
              <div className="relative rounded-2xl overflow-hidden border border-[#ECE8F4] dark:border-[#2C224A] aspect-[4/4.1] group cursor-zoom-in">
                <div className={`w-full h-full transition-transform duration-700 ${currentSlide.scale || 'group-hover:scale-110'}`}>
                  <ProductVisual
                    imageUrl={currentSlide.imageUrl}
                    imagePosition={currentSlide.pos}
                    visualKind={product.visual_kind}
                    visualAccent={currentSlide.accent}
                    visualBg={product.visual_bg}
                    alt={`${product.name} - ${currentSlide.label}`}
                    className="w-full h-full"
                  />
                </div>
                {product.badge && (
                  <span className="absolute top-3.5 left-3.5 bg-[#281B54] text-white text-[11px] font-semibold tracking-wider px-3 py-1 rounded shadow">
                    {product.badge}
                  </span>
                )}
                <span className="absolute bottom-3 left-3 bg-white/90 dark:bg-[#1A132F]/90 text-[#281B54] dark:text-[#E5DDF7] text-[10px] font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
                  {currentSlide.label} · Hover to zoom
                </span>
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {gallerySlides.map((slide, idx) => (
                  <button
                    key={`${slide.label}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveSlide(idx);
                      const matchedColor = product.colors.find((c) => c.name === slide.label);
                      if (matchedColor) setSelectedColor(matchedColor.name);
                    }}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      idx === activeSlide
                        ? 'border-[#5B3A9E] ring-2 ring-[#5B3A9E]/25 scale-[1.03]'
                        : 'border-[#E7E0F3] dark:border-[#312654] opacity-80 hover:opacity-100'
                    }`}
                    title={slide.label}
                  >
                    <div className={slide.scale ? 'w-full h-full scale-125' : 'w-full h-full'}>
                      <ProductVisual
                        imageUrl={slide.imageUrl}
                        imagePosition={slide.pos}
                        visualKind={product.visual_kind}
                        visualAccent={slide.accent}
                        visualBg={product.visual_bg}
                        alt={slide.label}
                        className="w-full h-full"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#7D6E9C] dark:text-[#B1A0D9] font-semibold">
              {product.category_name}
              {product.sub_category ? ` · ${product.sub_category}` : ''}
              {product.gender ? ` · ${product.gender}` : ''}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-medium text-[#1F1733] dark:text-white mt-1.5 leading-tight">
              {product.name}
            </h1>
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#281B54] dark:bg-[#5B3A9E] text-white text-xs font-bold tabular-nums">
                {product.rating.toFixed(1)}
                <Star className="w-3.5 h-3.5 text-[#E0A12C] fill-[#E0A12C]" />
              </span>
              <span className="text-xs text-[#7D7396] dark:text-[#A498C2] tabular-nums">
                {product.review_count} ratings · {reviews.length} reviews
              </span>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {product.stock > 5
                  ? `In Stock (${product.stock} available)`
                  : product.stock > 0
                  ? `Only ${product.stock} left`
                  : 'Out of Stock'}
              </span>
            </div>
          </div>

          {(() => {
            const countryRule = product.country_rules?.[country.code.toUpperCase()];
            const isCountryBlocked = countryRule && countryRule.available === 0;
            const localPriceStr = formatLocalPrice(product.price, country, countryRule?.local_price);
            const localOrigStr = formatLocalPrice(product.original_price, country, countryRule?.local_original_price);
            const estRange = country.supported
              ? getEstimatedDeliveryRange(country.deliveryDays, country.timezone)
              : 'Unavailable';
            const localClock = formatCountryLocalTime(country.timezone);
            return (
              <>
                <div className="flex flex-wrap items-baseline gap-3 pb-4 border-b border-[#ECE8F4] dark:border-[#2C224A] tabular-nums">
                  {product.original_price > product.price && (
                    <span className="text-sm font-bold text-[#9E3F65] dark:text-[#E59BB8]">
                      ↓ {product.discount_percent}% off
                    </span>
                  )}
                  {product.original_price > product.price && (
                    <span className="text-base text-[#8D84A5] line-through">
                      {localOrigStr}
                    </span>
                  )}
                  <span className="text-3xl font-bold text-[#1F1733] dark:text-white">
                    {localPriceStr}
                  </span>
                  {country.code !== 'IN' && (
                    <span className="text-xs text-[#7B6D99] dark:text-[#A798C8]">
                      (Base: ₹{Math.round(product.price).toLocaleString('en-IN')} INR)
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-[#F6F2FD] dark:bg-[#1C1535] border border-[#E6DCF8] dark:border-[#312656] text-xs text-[#3C3159] dark:text-[#D9CFF2] flex flex-col gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {country.flag} Deliver to {country.name} ({country.currency})
                    </span>
                    {localClock && (
                      <span className="text-[11px] text-[#7A6A9B] dark:text-[#A998CF]">
                        Local time: {localClock}
                      </span>
                    )}
                  </div>
                  <p className={isCountryBlocked || !country.supported ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-[#5C507A] dark:text-[#C5BAE0]'}>
                    {isCountryBlocked
                      ? `Currently not available for delivery in ${country.name}. Switch country to view availability.`
                      : country.supported
                      ? `Estimated arrival: ${estRange} (${country.deliveryDays}) · Shipping ${formatLocalPrice(country.shippingINR, country)} (Free above ${formatLocalPrice(country.freeShippingAboveINR, country)})`
                      : 'Delivery to this country is not currently available.'}
                  </p>
                  {countryRule?.offer_note && (
                    <p className="text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">
                      {country.flag} {countryRule.offer_note}
                    </p>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-[#4F4668] dark:text-[#C5BCD9]">
                  {product.description}
                </p>

                {product.offer_terms && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                    <Tag className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Available Offer Terms</p>
                      <p className="leading-relaxed mt-0.5">{product.offer_terms}</p>
                    </div>
                  </div>
                )}
              </>
            );
          })()}

          {/* Colors */}
          {product.colors.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#281B54] dark:text-white mb-2">
                Colour:{' '}
                <span className="font-normal text-[#6C6384] dark:text-[#B3A8CE]">
                  {selectedColor}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => {
                      setSelectedColor(c.name);
                      const foundIdx = gallerySlides.findIndex((s) => s.label === c.name);
                      if (foundIdx >= 0 && activeSlide > 0) setActiveSlide(foundIdx);
                    }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      selectedColor === c.name
                        ? 'border-[#5B3A9E] bg-[#F5F1FC] dark:bg-[#2B204B] text-[#281B54] dark:text-white'
                        : 'border-[#E6E0F2] dark:border-[#312654] text-[#5F5577] dark:text-[#C0B6D8] hover:border-[#B6A5DB]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sizes / Variants */}
          {product.sizes.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#281B54] dark:text-white mb-2">
                Variant / Size:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`min-w-[54px] px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      selectedSize === s
                        ? 'bg-[#281B54] dark:bg-[#7E67A8] text-white border-[#281B54] dark:border-[#7E67A8]'
                        : 'bg-white dark:bg-[#1E1736] border-[#DFD8EE] dark:border-[#342958] text-[#3B3153] dark:text-[#D5CBEB] hover:border-[#5B3A9E]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions (Desktop) */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[#DFD8EE] dark:border-[#342958] rounded-lg bg-[#F9F7FD] dark:bg-[#1F1838]">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-11 flex items-center justify-center text-[#281B54] dark:text-white hover:bg-[#EFEBF7] dark:hover:bg-white/10 rounded-l-lg cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-11 flex items-center justify-center text-[#281B54] dark:text-white hover:bg-[#EFEBF7] dark:hover:bg-white/10 rounded-r-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              disabled={product.stock === 0}
              onClick={() => onAddToCart(product, selectedColor, selectedSize, qty)}
              className="flex-1 min-w-[150px] h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] disabled:opacity-45 text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Bag
            </button>

            <button
              disabled={product.stock === 0}
              onClick={() => onBuyNow(product, selectedColor, selectedSize, qty)}
              className="flex-1 min-w-[140px] h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#281B54] hover:bg-[#1E1342] dark:bg-[#ECE6FA] dark:text-[#281B54] dark:hover:bg-white disabled:opacity-45 text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              Buy Now
            </button>

            <button
              onClick={() => onToggleWishlist(product.id)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`w-11 h-11 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                wishlisted
                  ? 'border-[#D98BA6] bg-[#FDF0F5] text-[#B84A73] dark:bg-[#B84A73]/20'
                  : 'border-[#DFD8EE] dark:border-[#342958] text-[#5C5374] dark:text-[#CFC5E8] hover:border-[#5B3A9E]'
              }`}
            >
              <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Delivery Assurances */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-2">
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8F6FC] dark:bg-[#1D1635] text-xs">
              <Globe className="w-4 h-4 text-[#5B3A9E] dark:text-[#C5B0F5] shrink-0" />
              <span className="text-[#4B4263] dark:text-[#CEC5E4]">
                {country.flag} {country.supported ? country.deliveryDays : 'Delivery unavailable'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8F6FC] dark:bg-[#1D1635] text-xs">
              <RotateCcw className="w-4 h-4 text-[#5B3A9E] dark:text-[#C5B0F5] shrink-0" />
              <span className="text-[#4B4263] dark:text-[#CEC5E4]">30-day easy returns</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8F6FC] dark:bg-[#1D1635] text-xs">
              <ShieldCheck className="w-4 h-4 text-[#5B3A9E] dark:text-[#C5B0F5] shrink-0" />
              <span className="text-[#4B4263] dark:text-[#CEC5E4]">
                Free above {formatLocalPrice(country.freeShippingAboveINR || 999, country)}
              </span>
            </div>
          </div>

          {/* Specifications */}
          <div className="rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] overflow-hidden">
            <div className="px-4 py-3 bg-[#F8F6FC] dark:bg-[#1E1736] border-b border-[#ECE8F4] dark:border-[#2C224A]">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#281B54] dark:text-white">
                Product Specifications
              </h2>
            </div>
            <dl className="divide-y divide-[#F0ECF7] dark:divide-[#261E41]">
              {Object.entries(product.specs).map(([key, value]) => (
                <div key={key} className="grid grid-cols-3 px-4 py-2.5 text-xs">
                  <dt className="font-medium text-[#706788] dark:text-[#A69AC4]">{key}</dt>
                  <dd className="col-span-2 text-[#1F1733] dark:text-white font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#6B5D8A] dark:text-[#ACA0C9]">
            <Truck className="w-4 h-4 text-[#5B3A9E]" />
            <span>
              Worldwide express dispatch from SEFA Bazaar ateliers to {country.name}.
            </span>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-10 sm:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-medium text-[#1F1733] dark:text-white">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#6E6488] dark:text-[#A99EC4]">
              Be the first to share your thoughts about this item.
            </p>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[#E0A12C]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5"
                        fill={i < rev.rating ? 'currentColor' : 'none'}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#7D7396] dark:text-[#A498C2]">
                    {rev.author_name} {rev.verified ? '· Verified Buyer' : ''}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#1F1733] dark:text-white mt-2">
                  {rev.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#5F5577] dark:text-[#B9AFD1] mt-1">
                  {rev.comment}
                </p>
              </article>
            ))
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="p-5 rounded-xl bg-[#FAF8FE] dark:bg-[#19132E] border border-[#ECE8F4] dark:border-[#2C224A] space-y-3.5"
          >
            <h3 className="text-sm font-semibold text-[#281B54] dark:text-white">Write a Review</h3>
            {!user && (
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                placeholder="Your name"
                className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-base sm:text-xs text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
              />
            )}
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#6B6184] dark:text-[#B0A5CA]">Your rating:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    className="p-0.5 text-[#E0A12C] cursor-pointer"
                    aria-label={`${star} stars`}
                  >
                    <Star className="w-5 h-5" fill={star <= revRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              required
              minLength={2}
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Review headline"
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-base sm:text-xs text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
            />
            <textarea
              required
              minLength={6}
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share what you liked about quality, fit, or delivery..."
              className="w-full p-3 rounded-lg bg-white dark:bg-[#221A3D] border border-[#E2DAEF] dark:border-[#342958] text-base sm:text-xs text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E] resize-none"
            />
            <button
              type="submit"
              disabled={revSubmitting}
              className="w-full h-10 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {revSubmitting ? 'Publishing...' : 'Submit Review'}
            </button>
            {revMsg && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {revMsg}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Similar Mobiles / Related Products */}
      {settings.enable_similar_products && related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-medium text-[#1F1733] dark:text-white mb-5">
            {product.category_slug === 'mobiles' ? 'Similar Mobiles' : 'Related Products'}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                country={country}
                wishlisted={wishlistIds.has(item.id)}
                onOpenProduct={onOpenProduct}
                onAddToCart={(p, c, s) => onAddToCart(p, c, s, 1)}
                onToggleWishlist={onToggleWishlist}
                onQuickView={onQuickView}
              />
            ))}
          </div>
        </section>
      )}

      {/* More Offers Section */}
      {settings.enable_more_offers && offers.length > 0 && (
        <section className="mt-12 pt-8 border-t border-[#ECE7F5] dark:border-[#2C224A]">
          <h2 className="font-display text-2xl font-medium text-[#1F1733] dark:text-white mb-4">
            More Offers
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {offers.map((c) => (
              <div
                key={c.code}
                className="p-4 rounded-xl bg-[#FAF7FE] dark:bg-[#1C1533] border border-[#E6DDF4] dark:border-[#312654] space-y-1"
              >
                <span className="inline-block px-2 py-0.5 rounded bg-[#281B54] dark:bg-[#7E67A8] text-white text-[10px] font-bold tracking-wider">
                  {c.code}
                </span>
                <p className="text-xs font-semibold text-[#1F1733] dark:text-white">{c.description}</p>
                <p className="text-[11px] text-[#6E608D] dark:text-[#B1A3D2]">
                  Min order {formatLocalPrice(c.min_order, country)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Bottom Buy Bar (sits cleanly above MobileBottomNav) */}
      <div className="lg:hidden fixed bottom-[56px] left-0 right-0 z-20 bg-white/95 dark:bg-[#151028]/95 backdrop-blur-md border-t border-[#ECE8F4] dark:border-[#2B2148] px-3 py-2 flex items-center gap-2 shadow-[0_-4px_16px_rgba(40,27,84,0.08)]">
        <div className="min-w-0 pr-1">
          <p className="text-[10px] text-[#7A6A9B] dark:text-[#A998CF] leading-none">Total</p>
          <p className="text-sm font-bold text-[#1F1733] dark:text-white tabular-nums whitespace-nowrap mt-0.5">
            {formatLocalPrice(product.price * qty, country, product.country_rules?.[country.code.toUpperCase()]?.local_price ? product.country_rules[country.code.toUpperCase()].local_price! * qty : undefined)}
          </p>
        </div>
        <button
          disabled={product.stock === 0}
          onClick={() => onAddToCart(product, selectedColor, selectedSize, qty)}
          className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Add to Cart
        </button>
        <button
          disabled={product.stock === 0}
          onClick={() => onBuyNow(product, selectedColor, selectedSize, qty)}
          className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#281B54] dark:bg-[#ECE6FA] text-white dark:text-[#281B54] disabled:opacity-45 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Zap className="w-3.5 h-3.5" />
          Buy Now
        </button>
      </div>
    </div>
  );
}
