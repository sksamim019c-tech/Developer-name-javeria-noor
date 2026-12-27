import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { formatINR, FREE_SHIPPING_THRESHOLD } from '../api';
import { ProductVisual } from './ProductVisual';
import type { CartItem } from '../types';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: number | string, qty: number) => void;
  onRemove: (id: number | string) => void;
  onViewCart: () => void;
  onCheckout: () => void;
  onOpenProduct: (slug: string) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onViewCart,
  onCheckout,
  onOpenProduct,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const mrpTotal = items.reduce((s, i) => s + i.original_price * i.quantity, 0);
  const savings = Math.max(0, mrpTotal - subtotal);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#140D2A]/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative w-full max-w-md h-full bg-white dark:bg-[#17112B] shadow-2xl flex flex-col animate-drawer-right z-10">
        {/* Header */}
        <div className="px-5 py-4 bg-[#281B54] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5" />
            <h2 className="text-sm font-semibold tracking-wide">
              Shopping Bag ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="px-5 py-3 bg-[#F6F2FC] dark:bg-[#20183B] border-b border-[#ECE8F4] dark:border-[#2E244D]">
          <p className="text-xs text-[#3C2F5C] dark:text-[#DDD4F2]">
            {remaining === 0
              ? 'You unlocked free express delivery on this order.'
              : `Add ${formatINR(remaining)} more for free express delivery.`}
          </p>
          <div className="mt-2 h-1.5 rounded-full bg-[#DFD5F2] dark:bg-[#312654] overflow-hidden">
            <div
              className="h-full bg-[#5B3A9E] dark:bg-[#A689F0] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#F3EFFA] dark:bg-[#231B40] flex items-center justify-center text-[#7E67A8] mb-3">
                <ShoppingBag className="w-7 h-7" strokeWidth={1.6} />
              </div>
              <p className="font-display text-lg text-[#281B54] dark:text-white">Your bag is empty</p>
              <p className="text-xs text-[#736A8C] dark:text-[#A99EC4] mt-1 max-w-xs">
                Explore curated fashion, wireless audio, beauty &amp; daily essentials.
              </p>
              <button
                onClick={onClose}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#5B3A9E] text-white text-xs font-semibold cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex gap-3.5 pb-4 border-b border-[#F1EDF7] dark:border-[#261E41]"
              >
                <button
                  onClick={() => {
                    onClose();
                    onOpenProduct(item.slug);
                  }}
                  className="w-20 h-20 rounded-xl overflow-hidden shrink-0 cursor-pointer border border-[#ECE8F4] dark:border-[#2E244D]"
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
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => {
                        onClose();
                        onOpenProduct(item.slug);
                      }}
                      className="text-left text-sm font-semibold text-[#1F1733] dark:text-white hover:text-[#5B3A9E] truncate cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <button
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#8E84A6] hover:text-rose-600 p-0.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {(item.selected_color || item.selected_size) && (
                    <p className="text-[11px] text-[#7A7094] dark:text-[#A498C2] mt-0.5">
                      {[item.selected_color, item.selected_size].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center rounded-lg border border-[#E2DAEF] dark:border-[#342958]">
                      <button
                        onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#281B54] dark:text-white hover:bg-[#F5F1FC] dark:hover:bg-white/10 rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQty(item.id, Math.min(item.stock, item.quantity + 1))}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#281B54] dark:text-white hover:bg-[#F5F1FC] dark:hover:bg-white/10 rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#1F1733] dark:text-white tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer totals */}
        {items.length > 0 && (
          <div className="p-5 bg-[#FAF8FE] dark:bg-[#1C1534] border-t border-[#ECE8F4] dark:border-[#2C224A] space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#5F5577] dark:text-[#BFB5D8]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#1F1733] dark:text-white tabular-nums">
                  {formatINR(subtotal)}
                </span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Product savings</span>
                  <span className="tabular-nums">−{formatINR(savings)}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  onClose();
                  onViewCart();
                }}
                className="h-10 rounded-lg border border-[#5B3A9E] text-[#5B3A9E] dark:text-[#CBB8FA] dark:border-[#7E67A8] hover:bg-[#F4F0FA] dark:hover:bg-white/5 text-xs font-semibold cursor-pointer"
              >
                View Full Bag
              </button>
              <button
                onClick={() => {
                  onClose();
                  onCheckout();
                }}
                className="h-10 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Checkout <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
