import { useState } from 'react';
import { Minus, Plus, Trash2, Tag, ArrowRight, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { apiRequest, BASE_DELIVERY_CHARGE, formatINR, FREE_SHIPPING_THRESHOLD } from '../api';
import { ProductVisual } from './ProductVisual';
import type { CartItem, Coupon } from '../types';

interface CartPageProps {
  items: CartItem[];
  coupons: Coupon[];
  appliedCoupon: Coupon | null;
  onApplyCoupon: (coupon: Coupon | null) => void;
  onUpdateQty: (id: number | string, qty: number) => void;
  onRemove: (id: number | string) => void;
  onContinueShopping: () => void;
  onProceedCheckout: () => void;
  onOpenProduct: (slug: string) => void;
}

export function CartPage({
  items,
  coupons,
  appliedCoupon,
  onApplyCoupon,
  onUpdateQty,
  onRemove,
  onContinueShopping,
  onProceedCheckout,
  onOpenProduct,
}: CartPageProps) {
  const [codeInput, setCodeInput] = useState(appliedCoupon?.code ?? '');
  const [couponError, setCouponError] = useState('');
  const [applying, setApplying] = useState(false);

  const mrpTotal = items.reduce((s, i) => s + i.original_price * i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const productSavings = Math.max(0, mrpTotal - subtotal);

  let couponDiscount = 0;
  let deliveryCharge = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : BASE_DELIVERY_CHARGE;

  if (appliedCoupon && subtotal >= appliedCoupon.min_order) {
    if (appliedCoupon.discount_type === 'percent') {
      const raw = Math.round((subtotal * appliedCoupon.discount_value) / 100);
      couponDiscount = appliedCoupon.max_discount > 0 ? Math.min(raw, appliedCoupon.max_discount) : raw;
    } else if (appliedCoupon.discount_type === 'flat') {
      couponDiscount = Math.min(subtotal, appliedCoupon.discount_value);
    } else if (appliedCoupon.discount_type === 'shipping') {
      deliveryCharge = 0;
    }
  }
  const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryCharge);

  async function handleApply(codeToTry: string) {
    setCouponError('');
    setApplying(true);
    try {
      const res = await apiRequest<{ coupon: Coupon }>('/api/coupons/apply', {
        method: 'POST',
        body: JSON.stringify({ code: codeToTry, subtotal }),
      });
      onApplyCoupon(res.coupon);
      setCodeInput(res.coupon.code);
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Unable to apply coupon.');
    } finally {
      setApplying(false);
    }
  }

  if (items.length === 0) {
    return (
      <section className="px-4 lg:px-7 py-16 text-center animate-page-in">
        <div className="max-w-md mx-auto bg-white dark:bg-[#1A142F] rounded-2xl border border-[#ECE8F4] dark:border-[#2C224A] p-10">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#F3EFFA] dark:bg-[#231B40] text-[#5B3A9E] dark:text-[#C5B0F5] flex items-center justify-center mb-4">
            <ShoppingBag className="w-8 h-8" strokeWidth={1.6} />
          </div>
          <h1 className="font-display text-2xl text-[#1F1733] dark:text-white">Your Shopping Bag is Empty</h1>
          <p className="text-sm text-[#6E6488] dark:text-[#A99EC4] mt-2">
            Discover timeless fashion, smart tech, and lifestyle picks crafted for everyday comfort.
          </p>
          <button
            onClick={onContinueShopping}
            className="mt-6 px-6 py-2.5 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-semibold cursor-pointer"
          >
            Explore Catalog
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 lg:px-7 py-6 animate-page-in">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
            Review Items
          </p>
          <h1 className="font-display text-3xl font-medium text-[#1F1733] dark:text-white mt-0.5">
            Shopping Bag ({items.reduce((s, i) => s + i.quantity, 0)})
          </h1>
        </div>
        <button
          onClick={onContinueShopping}
          className="text-xs font-semibold text-[#5B3A9E] dark:text-[#CBB8FA] hover:underline cursor-pointer"
        >
          Continue Shopping
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Line items */}
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col sm:flex-row gap-4 p-4 bg-white dark:bg-[#1A142F] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A]"
            >
              <button
                onClick={() => onOpenProduct(item.slug)}
                className="w-full sm:w-28 h-40 sm:h-28 rounded-xl overflow-hidden shrink-0 border border-[#F0ECF7] dark:border-[#2E244D] cursor-pointer"
              >
                <ProductVisual
                  imageUrl={item.image_url}
                  imagePosition={item.image_position}
                  visualKind={item.visual_kind}
                  visualAccent={item.visual_accent}
                  visualBg={item.visual_bg}
                  alt={item.name}
                  className="w-full h-full"
                />
              </button>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#7D6E9C] dark:text-[#AA9BD1] font-medium">
                      {item.category_name}
                    </p>
                    <button
                      onClick={() => onOpenProduct(item.slug)}
                      className="text-left text-base font-semibold text-[#1F1733] dark:text-white hover:text-[#5B3A9E] cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <p className="text-xs text-[#7A7094] dark:text-[#A498C2] mt-0.5">
                      {[item.selected_color, item.selected_size].filter(Boolean).join(' · ') || 'Standard Edition'}
                    </p>
                  </div>
                  <button
                    onClick={() => onRemove(item.id)}
                    className="p-2 rounded-lg text-[#8D84A5] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F2EEF8] dark:border-[#271F43]">
                  <div className="inline-flex items-center rounded-lg border border-[#E2DAEF] dark:border-[#342958]">
                    <button
                      onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
                      className="w-8 h-8 flex items-center justify-center text-[#281B54] dark:text-white hover:bg-[#F5F1FC] dark:hover:bg-white/10 rounded-l-lg cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center text-xs font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => onUpdateQty(item.id, Math.min(item.stock, item.quantity + 1))}
                      className="w-8 h-8 flex items-center justify-center text-[#281B54] dark:text-white hover:bg-[#F5F1FC] dark:hover:bg-white/10 rounded-r-lg cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-base font-bold text-[#1F1733] dark:text-white">
                      {formatINR(item.price * item.quantity)}
                    </span>
                    {item.original_price > item.price && (
                      <span className="text-xs text-[#9288AA] line-through">
                        {formatINR(item.original_price * item.quantity)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Summary & Coupons */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-4">
            <h2 className="text-sm font-semibold text-[#281B54] dark:text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#5B3A9E] dark:text-[#C5B0F5]" />
              Apply Coupon Code
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleApply(codeInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="e.g. LUXORA20"
                className="flex-1 h-9 px-3 rounded-lg bg-[#F8F6FC] dark:bg-[#231B40] border border-[#E2DAEF] dark:border-[#342958] text-xs font-mono uppercase text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
              />
              <button
                type="submit"
                disabled={applying || !codeInput.trim()}
                className="px-4 h-9 rounded-lg bg-[#281B54] dark:bg-[#7E67A8] text-white text-xs font-semibold hover:bg-[#3A2775] disabled:opacity-45 cursor-pointer"
              >
                Apply
              </button>
            </form>
            {couponError && <p className="text-xs text-rose-600 dark:text-rose-400">{couponError}</p>}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 rounded-lg">
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {appliedCoupon.code} applied
                </span>
                <button
                  onClick={() => {
                    onApplyCoupon(null);
                    setCodeInput('');
                  }}
                  className="underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-semibold text-[#7A7094] dark:text-[#A498C2]">
                Available Demo Coupons
              </p>
              {coupons.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => handleApply(c.code)}
                  className="w-full text-left p-2.5 rounded-lg border border-dashed border-[#D6CBEB] dark:border-[#3B2E63] hover:bg-[#F7F4FC] dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <span className="text-xs font-mono font-bold text-[#5B3A9E] dark:text-[#CBB8FA]">
                    {c.code}
                  </span>
                  <span className="block text-[11px] text-[#6D6386] dark:text-[#A99EC4]">
                    {c.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-[#1A142F] border border-[#ECE8F4] dark:border-[#2C224A] space-y-3">
            <h2 className="text-sm font-semibold text-[#281B54] dark:text-white">Order Summary</h2>
            <dl className="space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-[#5F5577] dark:text-[#BFB5D8]">
                <dt>Total MRP</dt>
                <dd>{formatINR(mrpTotal)}</dd>
              </div>
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <dt>Product Discount</dt>
                <dd>−{formatINR(productSavings)}</dd>
              </div>
              <div className="flex justify-between text-[#5F5577] dark:text-[#BFB5D8]">
                <dt>Subtotal</dt>
                <dd className="font-semibold text-[#1F1733] dark:text-white">{formatINR(subtotal)}</dd>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>Coupon ({appliedCoupon?.code})</dt>
                  <dd>−{formatINR(couponDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#5F5577] dark:text-[#BFB5D8]">
                <dt>Delivery Charge</dt>
                <dd className={deliveryCharge === 0 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : ''}>
                  {deliveryCharge === 0 ? 'FREE' : formatINR(deliveryCharge)}
                </dd>
              </div>
              <div className="pt-3 border-t border-[#ECE8F4] dark:border-[#2C224A] flex justify-between text-base font-bold text-[#1F1733] dark:text-white">
                <dt>Grand Total</dt>
                <dd>{formatINR(grandTotal)}</dd>
              </div>
            </dl>
            <button
              onClick={onProceedCheckout}
              className="w-full h-11 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
