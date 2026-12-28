import {
  Sparkles,
  Shirt,
  Headphones,
  Smartphone,
  Home,
  ShoppingBag,
  BookOpen,
  Dumbbell,
  Tag,
  FileText,
  ArrowRight,
  X,
  Star,
  Crown,
  Flame,
  Gem,
  Smile,
  Briefcase,
  Footprints,
  Watch,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { Category } from '../types';

interface SidebarProps {
  categories: Category[];
  activeCategory: string;
  activeCollection: string;
  currentView: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectCategory: (slug: string) => void;
  onSelectCollection: (collection: string) => void;
  onNavigate: (view: 'home' | 'shop' | 'about') => void;
}

const ICON_MAP: Record<string, typeof Shirt> = {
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

export function Sidebar({
  categories,
  activeCategory,
  activeCollection,
  currentView,
  mobileOpen,
  onCloseMobile,
  onSelectCategory,
  onSelectCollection,
  onNavigate,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-[#281B54] dark:bg-[#171030] text-white select-none">
      {/* Brand */}
      <div className="relative pt-7 pb-6 px-5 flex flex-col items-center">
        <button
          onClick={() => {
            onNavigate('home');
            onCloseMobile();
          }}
          className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-lg p-1"
          aria-label="LUXORA Home"
        >
          <BrandMark tone="light" />
        </button>
        <button
          onClick={onCloseMobile}
          className="lg:hidden absolute top-4 right-4 p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-0.5" aria-label="Product categories">
        <SidebarItem
          icon={Flame}
          label="Trending Now"
          active={currentView === 'shop' && activeCollection === 'trending'}
          onClick={() => {
            onSelectCollection('trending');
            onCloseMobile();
          }}
        />
        <SidebarItem
          icon={Star}
          label="New Arrivals"
          active={currentView === 'shop' && activeCollection === 'new'}
          onClick={() => {
            onSelectCollection('new');
            onCloseMobile();
          }}
        />
        <SidebarItem
          icon={Sparkles}
          label="Festive Edit"
          active={currentView === 'shop' && activeCollection === 'festive'}
          onClick={() => {
            onSelectCollection('festive');
            onCloseMobile();
          }}
        />
        <SidebarItem
          icon={Gem}
          label="Premium Collection"
          active={currentView === 'shop' && activeCollection === 'premium'}
          onClick={() => {
            onSelectCollection('premium');
            onCloseMobile();
          }}
        />
        <div className="my-2.5 mx-2 h-px bg-white/10" />
        {categories.map((cat) => {
          const Icon = ICON_MAP[cat.icon] || ShoppingBag;
          const isActive =
            (cat.slug === 'mobiles' && currentView === 'mobiles') ||
            (currentView === 'shop' && activeCategory === cat.slug && !activeCollection);
          return (
            <SidebarItem
              key={cat.id}
              icon={Icon}
              label={cat.name}
              active={isActive}
              onClick={() => {
                onSelectCategory(cat.slug);
                onCloseMobile();
              }}
            />
          );
        })}
        <div className="my-2.5 mx-2 h-px bg-white/10" />
        <SidebarItem
          icon={Tag}
          label="Sale & Offers"
          active={currentView === 'shop' && activeCollection === 'sale'}
          onClick={() => {
            onSelectCollection('sale');
            onCloseMobile();
          }}
        />
        <SidebarItem
          icon={FileText}
          label="Project Docs"
          active={currentView === 'about'}
          onClick={() => {
            onNavigate('about');
            onCloseMobile();
          }}
        />
      </nav>

      {/* Bottom Promo Card matching Reference 1 */}
      <div className="p-4">
        <div
          className="rounded-xl p-5 text-white relative overflow-hidden"
          style={{
            background:
              'linear-gradient(155deg, rgba(126,103,168,0.42) 0%, rgba(74,44,133,0.58) 55%, rgba(40,27,84,0.95) 100%)',
          }}
        >
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#E2D9F5] font-medium">
            New Season
          </p>
          <p className="font-display text-3xl font-semibold mt-1 tracking-tight tabular-nums">
            20% OFF
          </p>
          <p className="text-xs text-[#DFD5F2] mt-1 leading-relaxed">
            Use code <span className="font-semibold text-white">LUXORA20</span> on orders above ₹1,999
          </p>
          <button
            onClick={() => {
              onSelectCollection('sale');
              onCloseMobile();
            }}
            className="mt-4 inline-flex items-center gap-2 bg-[#ECE6FA] text-[#281B54] hover:bg-white transition-colors px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Shop Now
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[236px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen z-30 shadow-xl shadow-[#180E38]/10">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#120C26]/55 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[82vw] h-full animate-drawer-left shadow-2xl z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

interface SidebarItemProps {
  icon: typeof Shirt;
  label: string;
  active: boolean;
  onClick: () => void;
}

function SidebarItem({ icon: Icon, label, active, onClick }: SidebarItemProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13.5px] font-medium transition-all duration-150 cursor-pointer text-left ${
        active
          ? 'bg-[#7E67A8] text-white shadow-sm shadow-black/15'
          : 'text-[#DCD4F0] hover:bg-white/10 hover:text-white'
      }`}
    >
      <Icon className="w-[17px] h-[17px] shrink-0 opacity-90" strokeWidth={1.75} />
      <span className="truncate whitespace-nowrap">{label}</span>
    </button>
  );
}
