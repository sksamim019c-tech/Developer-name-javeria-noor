import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Heart,
  User as UserIcon,
  ShoppingBag,
  Menu,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { apiRequest } from '../api';
import { COUNTRIES, formatLocalPrice, type CountryOption } from '../data/countries';
import { ProductVisual } from './ProductVisual';
import { CountrySelector } from './CountrySelector';
import type { AppView, User } from '../types';

interface SuggestItem {
  id: number;
  slug: string;
  name: string;
  price: number;
  image_url: string | null;
  image_position?: string;
  visual_kind: string;
  visual_accent: string;
  visual_bg: string;
  category_name: string;
}

interface HeaderProps {
  currentView: AppView;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onNavigate: (view: AppView) => void;
  onSelectCollection: (collection: string) => void;
  onOpenProduct: (slug: string) => void;
  wishlistCount: number;
  cartCount: number;
  cartBump: boolean;
  user: User | null;
  onOpenAuth: () => void;
  onOpenCartDrawer: () => void;
  onOpenWishlist: () => void;
  onOpenMobileMenu: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  country?: CountryOption;
  countries?: CountryOption[];
  onCountryChange?: (c: CountryOption) => void;
}

export function Header({
  currentView,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onSelectCollection,
  onOpenProduct,
  wishlistCount,
  cartCount,
  cartBump,
  user,
  onOpenAuth,
  onOpenCartDrawer,
  onOpenWishlist,
  onOpenMobileMenu,
  darkMode,
  onToggleDark,
  country = COUNTRIES[0],
  countries = COUNTRIES,
  onCountryChange,
}: HeaderProps) {
  const [suggestions, setSuggestions] = useState<SuggestItem[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest<{ suggestions: SuggestItem[] }>(
          `/api/products/suggest?q=${encodeURIComponent(trimmed)}`
        );
        setSuggestions(res.suggestions);
      } catch {
        setSuggestions([]);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const navItems: { label: string; active: boolean; onClick: () => void }[] = [
    { label: 'Home', active: currentView === 'home', onClick: () => onNavigate('home') },
    { label: 'Shop', active: currentView === 'shop', onClick: () => onNavigate('shop') },
    {
      label: 'New',
      active: false,
      onClick: () => onSelectCollection('new'),
    },
    {
      label: 'Offers',
      active: false,
      onClick: () => onSelectCollection('sale'),
    },
    { label: 'About', active: currentView === 'about', onClick: () => onNavigate('about') },
  ];

  return (
    <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#140F26]/95 backdrop-blur-md border-b border-[#ECE8F4] dark:border-[#2A2048]">
      <div className="px-4 lg:px-7 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile hamburger + Primary Nav Links */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 -ml-1 rounded-lg text-[#281B54] dark:text-[#EAE4F7] hover:bg-[#F4F1FA] dark:hover:bg-white/10"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={() => onNavigate('home')}
            className="lg:hidden font-display font-semibold tracking-[0.18em] text-lg text-[#281B54] dark:text-white whitespace-nowrap shrink-0"
          >
            LUXORA
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {navItems.map((item) => (
              <button
                key={item.label}
                onClick={item.onClick}
                className={`relative text-[13px] font-medium tracking-wide whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors ${
                  item.active
                    ? 'text-[#4D2F93] dark:text-[#CBB8FA] font-semibold'
                    : 'text-[#49405E] dark:text-[#C3BAD9] hover:text-[#281B54] dark:hover:text-white'
                }`}
              >
                {item.label}
                {item.active && (
                  <span className="block h-[2px] w-full bg-[#5B3A9E] dark:bg-[#B497F5] rounded-full mt-0.5" />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Center/Right: Sticky Search Bar with Suggestions */}
        <div className="flex-1 max-w-[340px] relative hidden sm:block" ref={searchRef}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setShowSuggest(false);
              onSearchSubmit(searchQuery);
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-[#7C7196] dark:text-[#9D91BD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setShowSuggest(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setShowSuggest(true);
              }}
              placeholder="Search for products..."
              className="w-full h-10 pl-10 pr-8 rounded-full bg-[#F7F5FC] dark:bg-[#1F1838] border border-[#E6E0F2] dark:border-[#342958] text-sm text-[#1E1733] dark:text-white placeholder:text-[#867C9E] focus:outline-none focus:border-[#5B3A9E] dark:focus:border-[#9E82E8] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setSuggestions([]);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#867C9E] hover:text-[#281B54] dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {showSuggest && suggestions.length > 0 && (
            <div className="absolute top-12 left-0 right-0 bg-white dark:bg-[#1C1534] rounded-xl shadow-xl border border-[#ECE8F4] dark:border-[#312654] overflow-hidden z-40">
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setShowSuggest(false);
                    onOpenProduct(s.slug);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-[#F5F1FC] dark:hover:bg-white/5 text-left transition-colors cursor-pointer"
                >
                  <ProductVisual
                    imageUrl={s.image_url}
                    imagePosition={s.image_position}
                    visualKind={s.visual_kind}
                    visualAccent={s.visual_accent}
                    visualBg={s.visual_bg}
                    alt={s.name}
                    className="w-10 h-10 rounded-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1E1733] dark:text-white truncate">
                      {s.name}
                    </p>
                    <p className="text-xs text-[#7C7196] dark:text-[#A89CC6] truncate">
                      {s.category_name}
                    </p>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#4D2F93] dark:text-[#CBB8FA] whitespace-nowrap">
                    {formatLocalPrice(s.price, country)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Action Icons */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {onCountryChange && (
            <div className="hidden lg:block">
              <CountrySelector
                value={country.code}
                countries={countries}
                onChange={onCountryChange}
                compact
              />
            </div>
          )}
          <button
            onClick={onToggleDark}
            className="p-2 rounded-full text-[#403657] dark:text-[#D9D0EF] hover:bg-[#F4F1FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          <button
            onClick={onOpenWishlist}
            className="relative p-2 rounded-full text-[#403657] dark:text-[#D9D0EF] hover:bg-[#F4F1FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Wishlist"
          >
            <Heart className="w-[19px] h-[19px]" strokeWidth={1.8} />
            {wishlistCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#5B3A9E] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            onClick={onOpenAuth}
            className="flex items-center gap-1.5 p-2 sm:px-2.5 rounded-full text-[#403657] dark:text-[#D9D0EF] hover:bg-[#F4F1FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={user ? 'Customer Dashboard' : 'Sign In'}
          >
            <UserIcon className="w-[19px] h-[19px]" strokeWidth={1.8} />
            {user && (
              <span className="hidden xl:inline text-xs font-semibold max-w-[90px] truncate whitespace-nowrap">
                {user.name.split(' ')[0]}
              </span>
            )}
          </button>

          <button
            onClick={onOpenCartDrawer}
            className="relative p-2 rounded-full text-[#403657] dark:text-[#D9D0EF] hover:bg-[#F4F1FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Shopping Bag"
          >
            <ShoppingBag className={`w-[19px] h-[19px] ${cartBump ? 'animate-bump' : ''}`} strokeWidth={1.8} />
            {cartCount > 0 && (
              <span
                className={`absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#281B54] dark:bg-[#9D7EE8] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums ${
                  cartBump ? 'animate-bump' : ''
                }`}
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile search row */}
      <div className="sm:hidden px-4 pb-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit(searchQuery);
          }}
          className="relative"
        >
          <Search className="w-4 h-4 text-[#7C7196] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products..."
            className="w-full h-9 pl-9 pr-4 rounded-full bg-[#F7F5FC] dark:bg-[#1F1838] border border-[#E6E0F2] dark:border-[#342958] text-sm text-[#1E1733] dark:text-white placeholder:text-[#867C9E] focus:outline-none focus:border-[#5B3A9E]"
          />
        </form>
      </div>
    </header>
  );
}
