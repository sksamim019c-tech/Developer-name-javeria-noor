import { Home, LayoutGrid, Heart, ShoppingBag, User } from 'lucide-react';
import type { AppView } from '../types';

interface MobileBottomNavProps {
  currentView: AppView;
  cartCount: number;
  cartBump?: boolean;
  wishlistCount: number;
  onNavigate: (view: AppView) => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenAccount: () => void;
}

export function MobileBottomNav({
  currentView,
  cartCount,
  cartBump = false,
  wishlistCount,
  onNavigate,
  onOpenWishlist,
  onOpenCart,
  onOpenAccount,
}: MobileBottomNavProps) {
  const itemCls = (active: boolean) =>
    `relative flex flex-col items-center justify-center gap-0.5 flex-1 py-2 text-[10px] font-medium transition-colors cursor-pointer ${
      active ? 'text-[#5B3A9E] dark:text-[#C8B2FA]' : 'text-[#6D6386] dark:text-[#9D92B8]'
    }`;

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#151028]/95 backdrop-blur-md border-t border-[#ECE8F4] dark:border-[#2B2148] flex items-stretch min-h-14 pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_rgba(40,27,84,0.06)]"
      aria-label="Mobile navigation"
    >
      <button onClick={() => onNavigate('home')} className={itemCls(currentView === 'home')}>
        <Home className="w-[18px] h-[18px]" strokeWidth={1.8} />
        <span>Home</span>
      </button>
      <button onClick={() => onNavigate('shop')} className={itemCls(currentView === 'shop' || currentView === 'mobiles')}>
        <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={1.8} />
        <span>Categories</span>
      </button>
      <button onClick={onOpenWishlist} className={itemCls(false)}>
        <Heart className="w-[18px] h-[18px]" strokeWidth={1.8} />
        {wishlistCount > 0 && (
          <span className="absolute top-1.5 right-[26%] w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
            {wishlistCount}
          </span>
        )}
        <span>Wishlist</span>
      </button>
      <button onClick={onOpenCart} className={itemCls(currentView === 'cart')}>
        <ShoppingBag className={`w-[18px] h-[18px] ${cartBump ? 'animate-bag-swing' : ''}`} strokeWidth={1.8} />
        {cartCount > 0 && (
          <span
            className={`absolute top-1.5 right-[26%] w-4 h-4 rounded-full bg-[#281B54] dark:bg-[#9D7EE8] text-white text-[9px] font-bold flex items-center justify-center tabular-nums ${
              cartBump ? 'animate-bump' : ''
            }`}
          >
            {cartCount}
          </span>
        )}
        <span>Cart</span>
      </button>
      <button onClick={onOpenAccount} className={itemCls(currentView === 'dashboard')}>
        <User className="w-[18px] h-[18px]" strokeWidth={1.8} />
        <span>Account</span>
      </button>
    </nav>
  );
}
