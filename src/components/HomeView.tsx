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
} from 'lucide-react';
import { HeroCarousel } from './HeroCarousel';
import { ProductCard, ProductCardSkeleton } from './ProductCard';
import { COUNTRIES, type CountryOption } from '../data/countries';
import type { Banner, Category, Product, Review } from '../types';

interface HomeViewProps {
  banners: Banner[];
  categories: Category[];
  featuredProducts: Product[];
  allProducts: Product[];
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
};

function hasTag(p: Product, tag: string) {
  return (p.collection_tags || []).includes(tag);
}

export function HomeView({
  banners,
  categories,
  featuredProducts,
  allProducts,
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
  // Curate distinct 4–8 item sections favoring products with real studio photos first
  const prioritizePhotos = (list: Product[]) =>
    [...list].sort((a, b) => (a.image_url ? 0 : 1) - (b.image_url ? 0 : 1));

  const trendingProducts = prioritizePhotos(
    allProducts.filter((p) => hasTag(p, 'trending') || p.badge === 'TRENDING')
  ).slice(0, 8);

  const newArrivals = prioritizePhotos(
    allProducts.filter((p) => p.is_new_arrival || hasTag(p, 'new'))
  ).slice(0, 4);

  const bestSellers = prioritizePhotos(
    allProducts.filter((p) => p.is_bestseller || hasTag(p, 'bestseller'))
  ).slice(0, 4);

  const festiveCollection = prioritizePhotos(
    allProducts.filter(
      (p) =>
        hasTag(p, 'festive') ||
        p.badge === 'FESTIVE' ||
        p.category_slug === 'pakistani-fashion' ||
        p.category_slug === 'indian-fashion'
    )
  ).slice(0, 4);

  const premiumCollection = prioritizePhotos(
    allProducts.filter((p) => hasTag(p, 'premium') || p.price >= 5500)
  ).slice(0, 4);

  const featuredShow = featuredProducts.slice(0, 4);

  const renderSection = (
    kicker: string,
    title: string,
    items: Product[],
    collectionKey: string,
    icon?: React.ReactNode
  ) => (
    <section className="px-3 sm:px-4 lg:px-7 mt-9">
      <div className="flex items-end justify-between gap-3 mb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
            {icon}
            {kicker}
          </p>
          <h2 className="font-display text-xl sm:text-2xl lg:text-[28px] font-medium text-[#1F1733] dark:text-white mt-0.5">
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

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : items.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                country={country}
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

  return (
    <div className="animate-page-in">
      {/* 1. Animated Auto-Sliding Hero Carousel */}
      <HeroCarousel
        banners={banners}
        onShopCategory={onSelectCategory}
        onExploreAll={onOpenShop}
      />

      {/* 2. Animated Category Icon Strip */}
      <section className="px-3 sm:px-4 lg:px-7 mt-5">
        <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#19132E] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] p-2.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenShop}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFD8EE] dark:border-[#362B5A] text-xs font-semibold text-[#281B54] dark:text-white hover:bg-[#F5F1FC] dark:hover:bg-white/5 cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              All ({allProducts.length})
            </button>
            <div className="h-5 w-px bg-[#ECE8F4] dark:bg-[#2E244D] mx-0.5 hidden sm:block" />
            {categories.map((cat) => {
              const Icon = CAT_ICONS[cat.icon] || ShoppingBag;
              return (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.slug)}
                  className="group inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#4D4466] dark:text-[#CFC5E8] hover:bg-[#F4F0FA] dark:hover:bg-white/5 hover:text-[#281B54] dark:hover:text-white transition-all cursor-pointer whitespace-nowrap"
                >
                  <Icon
                    className="w-3.5 h-3.5 text-[#6A4CA8] dark:text-[#B9A4ED] transition-transform duration-200 group-hover:scale-125 group-hover:-rotate-6"
                    strokeWidth={1.8}
                  />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Pakistani / Indian / Western Signature Fashion Triptych */}
      <section className="px-3 sm:px-4 lg:px-7 mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => onSelectCategory('pakistani-fashion')}
          className="group relative rounded-2xl overflow-hidden h-[200px] sm:h-[220px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/pakistani_festive_suit_1798367909806.jpg"
            alt="Pakistani Designer Suits"
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-108"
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
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-108"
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
            src="/src/assets/images/hero_fashion_lavender_1798366506023.jpg"
            alt="Western Fashion & Streetwear"
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-108"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1336]/90 via-[#1A1336]/30 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D7CEFC] font-semibold">
              Western Fashion
            </p>
            <h3 className="font-display text-xl font-medium mt-0.5">
              Dresses, Denim &amp; Sneakers
            </h3>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-white/95">
              Explore Collection <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </button>
      </section>

      {/* 4. Trending Now */}
      {renderSection(
        'Viral & Most Loved',
        'Trending Now',
        trendingProducts,
        'trending',
        <Flame className="w-3.5 h-3.5 text-rose-500" />
      )}

      {/* 5. Dual Campaign Showcase */}
      <section className="px-3 sm:px-4 lg:px-7 mt-10 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <button
          onClick={() => onSelectCollection('festive')}
          className="group relative rounded-2xl overflow-hidden h-[220px] sm:h-[250px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/velvet_wedding_collection_1798367910008.jpg"
            alt="Luxury Velvet Wedding & Festive Collection"
            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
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
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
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

      {/* 6. Separate Sections: New Arrivals, Best Sellers, Festive Collection, Premium Collection */}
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

      {/* 7. Men's & Everyday Favorites Banner */}
      <section className="px-3 sm:px-4 lg:px-7 mt-10">
        <button
          onClick={() => onOpenShop()}
          className="group relative w-full rounded-2xl overflow-hidden h-[200px] sm:h-[220px] text-left cursor-pointer shadow-sm"
        >
          <img
            src="/src/assets/images/mens_ethnic_kurta_1798367911639.jpg"
            alt="Men's Ethnic & Everyday Collection"
            className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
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

      {/* 8. Featured Favorites */}
      {renderSection('Curated Edit', 'Featured Favorites', featuredShow, 'featured')}

      {/* 9. Animated Marquee Strip */}
      <div className="mt-12 overflow-hidden bg-[#281B54] text-[#EDE7FA] py-2.5 border-y border-white/10">
        <div className="flex w-max animate-marquee items-center gap-10 text-[11px] font-semibold tracking-[0.22em] uppercase">
          {Array.from({ length: 2 }).map((_, dup) => (
            <div key={dup} className="flex items-center gap-10 shrink-0">
              <span>{allProducts.length}+ Unique Fashion &amp; Lifestyle Picks</span>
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

      {/* 10. Customer Reviews */}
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
