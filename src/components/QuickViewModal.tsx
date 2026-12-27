import { useState, useEffect } from 'react';
import { X, Star, Heart, ShoppingBag, Zap, ArrowRight, Check, ShieldCheck, Truck } from 'lucide-react';
import type { Product } from '../types';
import type { CountryOption } from '../data/countries';
import { formatLocalPrice } from '../data/countries';
import { ProductVisual } from './ProductVisual';

interface QuickViewModalProps {
  product: Product | null;
  country: CountryOption;
  wishlisted: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, color: string, size: string, qty: number) => void;
  onBuyNow: (product: Product, color: string, size: string, qty: number) => void;
  onToggleWishlist: (productId: number) => void;
  onViewDetails: (slug: string) => void;
}

export function QuickViewModal({
  product,
  country,
  wishlisted,
  onClose,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onViewDetails,
}: QuickViewModalProps) {
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [addedAnim, setAddedAnim] = useState(false);

  useEffect(() => {
    if (product) {
      setColor(product.colors[0]?.name || '');
      setSize(product.sizes[0] || '');
      setQty(1);
      setAddedAnim(false);
    }
  }, [product]);

  if (!product) return null;

  const selectedHex = product.colors.find((c) => c.name === color)?.hex || product.visual_accent;

  const handleAdd = () => {
    onAddToCart(product, color, size, qty);
    setAddedAnim(true);
    setTimeout(() => setAddedAnim(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6 bg-[#130D24]/60 backdrop-blur-sm animate-[fadeSlideUp_0.22s_ease-out]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#191229] border border-[#E5DDF4] dark:border-[#342954] shadow-2xl grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white/90 dark:bg-[#23193A]/90 border border-[#E4DDF3] dark:border-[#3C2F61] flex items-center justify-center text-[#3A2E57] dark:text-[#DDD2F5] hover:bg-[#5B33A6] hover:text-white transition-colors cursor-pointer"
          aria-label="Close quick view"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Visual Showcase */}
        <div
          className="relative aspect-[4/4] md:aspect-auto md:min-h-[420px] overflow-hidden group"
          style={{ backgroundColor: product.visual_bg }}
        >
          <ProductVisual
            imageUrl={product.image_url}
            imagePosition={product.image_position}
            visualKind={product.visual_kind}
            visualAccent={selectedHex}
            visualBg={product.visual_bg}
            alt={product.name}
            className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-110"
          />
          {product.discount_percent > 0 && (
            <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-[#4F2A99] text-white text-[11px] font-bold tracking-wide shadow-md">
              {product.discount_percent}% OFF
            </span>
          )}
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            className={`absolute bottom-3.5 right-3.5 w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-90 cursor-pointer ${
              wishlisted
                ? 'bg-rose-500 text-white'
                : 'bg-white/95 dark:bg-[#241A3B]/95 text-[#4B3970] dark:text-[#DDD1F5]'
            }`}
            aria-label="Toggle wishlist"
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Details Panel */}
        <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#6D47B5] dark:text-[#BCA3F0]">
              <span>{product.category_name}</span>
              {product.gender && (
                <>
                  <span>·</span>
                  <span>{product.gender}</span>
                </>
              )}
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1F1733] dark:text-white leading-snug">
              {product.name}
            </h2>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 text-amber-500">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span className="text-sm font-bold text-[#241B3B] dark:text-white ml-0.5">
                  {product.rating.toFixed(1)}
                </span>
              </div>
              <span className="text-xs text-[#7B6D99] dark:text-[#A495C4]">
                ({product.review_count} verified reviews)
              </span>
              <span
                className={`ml-auto text-xs font-semibold ${
                  product.stock > 5
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : product.stock > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600'
                }`}
              >
                {product.stock > 5 ? 'In Stock' : product.stock > 0 ? `Only ${product.stock} left` : 'Out of Stock'}
              </span>
            </div>

            <div className="flex items-baseline gap-2.5 pt-1">
              <span className="text-2xl font-extrabold text-[#2B1858] dark:text-white">
                {formatLocalPrice(product.price, country)}
              </span>
              {product.original_price > product.price && (
                <span className="text-sm line-through text-[#9486B2]">
                  {formatLocalPrice(product.original_price, country)}
                </span>
              )}
              {country.code !== 'IN' && (
                <span className="text-[11px] text-[#7D6E9B] dark:text-[#A697C5]">
                  (₹{Math.round(product.price).toLocaleString('en-IN')})
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#5E5278] dark:text-[#C5B8DF] leading-relaxed">
              {product.description}
            </p>

            {/* Color Selector */}
            {product.colors.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#3B2E59] dark:text-[#D5C9EE]">
                  Colour: <span className="font-normal text-[#7B6D99]">{color}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {product.colors.map((c) => {
                    const active = c.name === color;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setColor(c.name)}
                        title={c.name}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          active
                            ? 'border-[#542CA0] scale-110 ring-2 ring-[#542CA0]/25'
                            : 'border-white dark:border-[#2C2147] shadow-sm hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {product.sizes.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#3B2E59] dark:text-[#D5C9EE]">
                  Size: <span className="font-normal text-[#7B6D99]">{size}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        s === size
                          ? 'bg-[#4E2A96] border-[#4E2A96] text-white shadow-sm'
                          : 'bg-[#F8F5FC] dark:bg-[#221938] border-[#E1D8F1] dark:border-[#392C5C] text-[#3B2E59] dark:text-[#D6CAF0] hover:border-[#6A45AD]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-4 text-[11px] text-[#6B5D8A] dark:text-[#AFA0CE] pt-1">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-[#6A45AD]" />
                {country.supported ? country.deliveryDays : 'Delivery unavailable'}
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#6A45AD]" />
                Quality checked
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#EFEAF8] dark:border-[#2C2247]">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-[#DFD6F0] dark:border-[#392C5C] bg-[#FAF8FE] dark:bg-[#130D24] h-11">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-full text-sm font-bold text-[#4A3B6E] dark:text-[#CFC2EC] cursor-pointer"
                >
                  −
                </button>
                <span className="w-7 text-center text-sm font-bold text-[#211A33] dark:text-white">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  className="w-8 h-full text-sm font-bold text-[#4A3B6E] dark:text-[#CFC2EC] cursor-pointer"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                disabled={product.stock < 1}
                onClick={handleAdd}
                className="flex-1 h-11 rounded-xl bg-[#4E2A96] hover:bg-[#3F1F80] disabled:opacity-50 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                {addedAnim ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                {addedAnim ? 'Added to Bag' : 'Add to Bag'}
              </button>
              <button
                type="button"
                disabled={product.stock < 1}
                onClick={() => {
                  onClose();
                  onBuyNow(product, color, size, qty);
                }}
                className="flex-1 h-11 rounded-xl bg-[#F4EEFD] hover:bg-[#E7DCFA] dark:bg-[#2F2152] dark:hover:bg-[#3B2A66] border border-[#D4C4F1] dark:border-[#4A367A] text-[#452189] dark:text-[#E1D5FA] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                Buy Now
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onViewDetails(product.slug);
              }}
              className="w-full py-1.5 text-xs font-semibold text-[#5E39A8] dark:text-[#C5AEF4] hover:underline inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              View Full Product Details
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
