import { useState } from 'react';
import { Eye, Heart, ShoppingBag, Star, Check } from 'lucide-react';
import { formatLocalPrice, type CountryOption, COUNTRIES } from '../data/countries';
import { ProductVisual } from './ProductVisual';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  wishlisted: boolean;
  country?: CountryOption;
  viewMode?: 'grid' | 'list';
  onOpenProduct: (slug: string) => void;
  onAddToCart: (product: Product, color: string, size: string) => void;
  onToggleWishlist: (productId: number) => void;
  onQuickView?: (product: Product) => void;
  animationIndex?: number;
}

export function ProductCard({
  product,
  wishlisted,
  country = COUNTRIES[0],
  viewMode = 'grid',
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
  onQuickView,
  animationIndex = 0,
}: ProductCardProps) {
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name ?? '');
  const [added, setAdded] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const defaultSize = product.sizes[0] ?? '';
  const countryRule = product.country_rules?.[country.code.toUpperCase()];
  const localPriceStr = formatLocalPrice(product.price, country, countryRule?.local_price);
  const localOrigStr = formatLocalPrice(
    product.original_price,
    country,
    countryRule?.local_original_price
  );

  const handleBagClick = () => {
    onAddToCart(product, selectedColor, defaultSize);
    setAdded(true);
    setTimeout(() => setAdded(false), 1000);
  };

  const handleHeartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleWishlist(product.id);
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 450);
  };

  if (viewMode === 'list') {
    return (
      <article className="group flex flex-col sm:flex-row bg-white dark:bg-[#1A142F] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] overflow-hidden hover:shadow-md hover:border-[#D7CBEF] dark:hover:border-[#493877] transition-all duration-200">
        <button
          onClick={() => onOpenProduct(product.slug)}
          className="relative sm:w-52 h-52 sm:h-auto shrink-0 cursor-pointer overflow-hidden"
        >
          <ProductVisual
            imageUrl={product.image_url}
            imagePosition={product.image_position}
            visualKind={product.visual_kind}
            visualAccent={product.visual_accent}
            visualBg={product.visual_bg}
            alt={product.name}
            className="w-full h-full"
            subtleZoom
          />
          {product.badge && (
            <span className="absolute top-3 left-3 bg-[#281B54] text-white text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded">
              {product.badge}
            </span>
          )}
        </button>

        <div className="flex-1 p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#7A6A9B] dark:text-[#A998CF] font-medium">
                  {product.sub_category || product.category_name}
                </p>
                <button
                  onClick={() => onOpenProduct(product.slug)}
                  className="text-left text-base font-semibold text-[#1F1733] dark:text-white hover:text-[#5B3A9E] dark:hover:text-[#CBB8FA] transition-colors mt-0.5 cursor-pointer"
                >
                  {product.name}
                </button>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onQuickView && (
                  <button
                    onClick={() => onQuickView(product)}
                    aria-label={`Quick view ${product.name}`}
                    className="p-2 rounded-full text-[#7C7196] hover:text-[#5B3A9E] hover:bg-[#F5F1FC] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={handleHeartClick}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  className={`p-2 rounded-full transition-transform cursor-pointer ${
                    heartBurst ? 'scale-125' : ''
                  } ${
                    wishlisted
                      ? 'text-[#B84A73] bg-[#FDF0F5] dark:bg-[#B84A73]/20'
                      : 'text-[#8C82A4] hover:text-[#5B3A9E] hover:bg-[#F5F1FC] dark:hover:bg-white/10'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>
            <p className="text-sm text-[#635A7B] dark:text-[#B5ABCF] mt-2 line-clamp-2">
              {product.short_description}
            </p>
            <div className="flex items-center gap-1.5 mt-3">
              <div className="flex items-center text-[#E0A12C]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className="w-3.5 h-3.5"
                    fill={i < Math.round(product.rating) ? 'currentColor' : 'none'}
                    strokeWidth={1.7}
                  />
                ))}
              </div>
              <span className="text-xs text-[#7C7196] dark:text-[#A498C2] tabular-nums">
                {product.rating.toFixed(1)} ({product.review_count})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1EDF7] dark:border-[#271F43]">
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="text-lg font-bold text-[#1F1733] dark:text-white">
                {localPriceStr}
              </span>
              {product.original_price > product.price && (
                <>
                  <span className="text-xs text-[#8D84A5] line-through">
                    {localOrigStr}
                  </span>
                  <span className="text-xs font-semibold text-[#9E3F65] dark:text-[#E59BB8]">
                    {product.discount_percent}% off
                  </span>
                </>
              )}
            </div>
            <button
              disabled={product.stock === 0}
              onClick={handleBagClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] disabled:opacity-45 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
              {product.stock === 0 ? 'Out of Stock' : added ? 'Added!' : 'Add to Bag'}
            </button>
          </div>
        </div>
      </article>
    );
  }

  const staggerDelay = `${Math.min(animationIndex, 7) * 35}ms`;

  return (
    <article
      style={{ animationDelay: staggerDelay }}
      className="group animate-card-in flex flex-col w-full min-w-0 h-full bg-white dark:bg-[#1A142F] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] overflow-hidden transition-all duration-300 sm:hover:-translate-y-1 hover:shadow-xl hover:shadow-[#281B54]/10 dark:hover:shadow-black/35 hover:border-[#D7CBEF] dark:hover:border-[#493877]"
    >
      {/* Studio Image Area */}
      <div className="relative aspect-[4/4.5] w-full shrink-0 overflow-hidden">
        <button
          onClick={() => onOpenProduct(product.slug)}
          className="w-full h-full block cursor-pointer focus:outline-none"
          aria-label={`View ${product.name}`}
        >
          <ProductVisual
            imageUrl={product.image_url}
            imagePosition={product.image_position}
            visualKind={product.visual_kind}
            visualAccent={product.visual_accent}
            visualBg={product.visual_bg}
            alt={product.name}
            className="w-full h-full"
            subtleZoom
          />
        </button>

        {/* Top-left animated discount or collection badge */}
        <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 flex flex-col items-start gap-1">
          {product.badge && (
            <span className="bg-[#281B54]/92 text-white text-[9px] sm:text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded shadow-sm">
              {product.badge}
            </span>
          )}
          {product.discount_percent > 0 && !product.badge?.includes('%') && (
            <span className="badge-sheen bg-[#B84A73]/95 text-white text-[9.5px] sm:text-[10px] font-bold tracking-wide px-1.5 py-0.5 rounded tabular-nums shadow-sm">
              -{product.discount_percent}%
            </span>
          )}
        </div>

        {/* Floating Wishlist + Quick View actions */}
        <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 flex flex-col gap-1.5">
          <button
            onClick={handleHeartClick}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center backdrop-blur-sm transition-all duration-200 cursor-pointer ${
              heartBurst ? 'animate-heart-pop' : 'hover:scale-110 active:scale-95'
            } ${
              wishlisted
                ? 'bg-white text-[#B84A73] shadow-sm'
                : 'bg-white/85 dark:bg-[#1A142F]/80 text-[#5C5374] dark:text-[#D1C7E8] hover:text-[#B84A73] hover:bg-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill={wishlisted ? 'currentColor' : 'none'} strokeWidth={1.9} />
          </button>

          {onQuickView && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              aria-label={`Quick view ${product.name}`}
              title="Quick View"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center backdrop-blur-sm bg-white/85 dark:bg-[#1A142F]/80 text-[#5C5374] dark:text-[#D1C7E8] hover:text-[#5B3A9E] hover:bg-white transition-all sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Product Metadata — tight & crisp on 2-col mobile */}
      <div className="flex-1 p-2.5 sm:p-3.5 flex flex-col">
        <p className="text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.12em] text-[#7D6E9C] dark:text-[#AA9BD1] font-medium truncate">
          {product.sub_category || product.category_name}
        </p>

        <button
          onClick={() => onOpenProduct(product.slug)}
          className="text-left text-[12.5px] sm:text-[14.5px] font-semibold text-[#1F1733] dark:text-white leading-snug mt-0.5 hover:text-[#5B3A9E] dark:hover:text-[#CBB8FA] transition-colors line-clamp-2 sm:line-clamp-1 min-h-[2.45em] sm:min-h-0 cursor-pointer"
        >
          {product.name}
        </button>

        <p className="hidden sm:block text-xs text-[#6B6184] dark:text-[#B3A9CC] mt-1 line-clamp-1 leading-relaxed">
          {product.short_description}
        </p>

        <div className="flex items-center gap-1 mt-1.5">
          <Star className="w-3 h-3 text-[#E0A12C] fill-[#E0A12C]" />
          <span className="text-[11px] font-semibold text-[#2E224A] dark:text-[#E2DAF5] tabular-nums">
            {product.rating.toFixed(1)}
          </span>
          <span className="text-[10.5px] text-[#7D7396] dark:text-[#A498C2] tabular-nums">
            ({product.review_count})
          </span>
        </div>

        {/* Price + Swatches + Bag Button */}
        <div className="mt-auto pt-2 flex items-end justify-between gap-1.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5 tabular-nums">
              <span className="text-[13.5px] sm:text-[15.5px] font-bold text-[#1F1733] dark:text-white">
                {localPriceStr}
              </span>
              {product.original_price > product.price && (
                <span className="text-[10px] sm:text-[11px] text-[#9288AA] line-through">
                  {localOrigStr}
                </span>
              )}
            </div>

            {product.colors.length > 0 && (
              <div className="flex items-center gap-1 sm:gap-1.5 mt-1.5">
                {product.colors.slice(0, 3).map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      onClick={() => setSelectedColor(c.name)}
                      title={c.name}
                      aria-label={`Select color ${c.name}`}
                      className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border transition-transform cursor-pointer ${
                        active
                          ? 'ring-2 ring-offset-1 ring-[#5B3A9E] dark:ring-offset-[#1A142F] scale-105 border-white'
                          : 'border-black/15 dark:border-white/20 hover:scale-110'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            )}
          </div>

          <button
            disabled={product.stock === 0}
            onClick={handleBagClick}
            aria-label={`Add ${product.name} to bag`}
            title={product.stock === 0 ? 'Out of stock' : 'Add to bag'}
            className={`hidden sm:flex w-9 h-9 rounded-full active:scale-90 disabled:opacity-40 text-white items-center justify-center shadow-sm transition-all cursor-pointer shrink-0 ${
              added
                ? 'bg-emerald-600 shadow-emerald-600/30 animate-bag-swing'
                : 'bg-[#5B3A9E] hover:bg-[#492C85] shadow-[#5B3A9E]/30'
            }`}
          >
            {added ? (
              <Check className="w-4 h-4" strokeWidth={2.5} />
            ) : (
              <ShoppingBag className="w-4 h-4" strokeWidth={1.9} />
            )}
          </button>
        </div>

        {/* Clear compact full-width Add to Cart button on mobile only */}
        <button
          disabled={product.stock === 0}
          onClick={handleBagClick}
          className={`sm:hidden mt-2 w-full h-8 rounded-lg active:scale-[0.98] disabled:opacity-40 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer ${
            added
              ? 'bg-emerald-600 shadow-emerald-600/25 animate-bag-swing'
              : 'bg-[#5B3A9E] hover:bg-[#492C85] shadow-[#5B3A9E]/25'
          }`}
        >
          {added ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>Added!</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>{product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-white dark:bg-[#1A142F] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] overflow-hidden">
      <div className="aspect-[4/4.5] shimmer-skeleton" />
      <div className="p-2.5 sm:p-3.5 space-y-2">
        <div className="h-2.5 w-14 rounded shimmer-skeleton" />
        <div className="h-3.5 w-4/5 rounded shimmer-skeleton" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-4 w-16 rounded shimmer-skeleton" />
          <div className="hidden sm:block w-8 h-8 rounded-full shimmer-skeleton" />
        </div>
        <div className="sm:hidden h-8 w-full rounded-lg shimmer-skeleton mt-1.5" />
      </div>
    </div>
  );
}
