import { useEffect, useState } from 'react';
import { SlidersHorizontal, LayoutGrid, List, X, RotateCcw, Search, ChevronDown } from 'lucide-react';
import { ProductCard, ProductCardSkeleton } from './ProductCard';
import { COUNTRIES, type CountryOption } from '../data/countries';
import type { Category, Product } from '../types';

interface CatalogViewProps {
  categories: Category[];
  products: Product[];
  loading: boolean;
  country?: CountryOption;
  wishlistIds: Set<number>;
  category: string;
  collection: string;
  gender: string;
  searchQuery: string;
  minPrice: string;
  maxPrice: string;
  minRating: string;
  sortBy: string;
  onCategoryChange: (c: string) => void;
  onCollectionChange: (c: string) => void;
  onGenderChange: (g: string) => void;
  onSearchChange: (q: string) => void;
  onMinPriceChange: (v: string) => void;
  onMaxPriceChange: (v: string) => void;
  onMinRatingChange: (v: string) => void;
  onSortChange: (s: string) => void;
  onClearFilters: () => void;
  onOpenProduct: (slug: string) => void;
  onAddToCart: (product: Product, color: string, size: string) => void;
  onToggleWishlist: (productId: number) => void;
  onQuickView?: (product: Product) => void;
}

const PAGE_SIZE = 24;

export function CatalogView({
  categories,
  products,
  loading,
  country = COUNTRIES[0],
  wishlistIds,
  category,
  collection,
  gender,
  searchQuery,
  minPrice,
  maxPrice,
  minRating,
  sortBy,
  onCategoryChange,
  onCollectionChange,
  onGenderChange,
  onSearchChange,
  onMinPriceChange,
  onMaxPriceChange,
  onMinRatingChange,
  onSortChange,
  onClearFilters,
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
  onQuickView,
}: CatalogViewProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [category, collection, gender, searchQuery, minPrice, maxPrice, minRating, sortBy]);

  const hasFilters = Boolean(
    (category && category !== 'all') ||
      collection ||
      (gender && gender !== 'All') ||
      searchQuery.trim() ||
      minPrice ||
      maxPrice ||
      minRating
  );

  const heading =
    collection === 'trending'
      ? 'Trending Now'
      : collection === 'festive'
      ? 'Festive & Wedding Collection'
      : collection === 'premium'
      ? 'Premium Atelier Collection'
      : collection === 'new'
      ? 'New Arrivals'
      : collection === 'sale'
      ? 'Seasonal Offers & Sale'
      : collection === 'bestseller'
      ? 'Best-Selling Picks'
      : category && category !== 'all'
      ? categories.find((c) => c.slug === category)?.name || 'Collection'
      : searchQuery.trim()
      ? `Results for "${searchQuery.trim()}"`
      : 'All Collections';

  const displayedProducts = products.slice(0, visibleCount);
  const hasMore = visibleCount < products.length;

  return (
    <section className="px-3 sm:px-4 lg:px-7 py-5 sm:py-6 pb-20 lg:pb-6 animate-page-in">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4 sm:mb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6A9B] dark:text-[#A998CF] font-semibold">
            SEFA Bazaar Catalog
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F1733] dark:text-white mt-0.5">
            {heading}
          </h1>
        </div>
        <p className="text-xs text-[#6E6488] dark:text-[#A89BC4] tabular-nums">
          {loading
            ? 'Loading products...'
            : `Showing ${displayedProducts.length} of ${products.length} items`}
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-[#19132E] rounded-xl border border-[#ECE8F4] dark:border-[#2C224A] p-3 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowFilters((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFD8EE] dark:border-[#362B5A] text-xs font-semibold text-[#281B54] dark:text-white hover:bg-[#F5F1FC] dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              FILTER
            </button>

            <select
              value={category}
              onChange={(e) => {
                onCollectionChange('');
                onCategoryChange(e.target.value);
              }}
              aria-label="Filter by category"
              className="h-9 px-2.5 rounded-lg bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958] text-xs font-medium text-[#2A2040] dark:text-[#EAE4F7] focus:outline-none focus:border-[#5B3A9E] max-w-[175px]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.product_count ?? 0})
                </option>
              ))}
            </select>

            <select
              value={gender}
              onChange={(e) => onGenderChange(e.target.value)}
              aria-label="Filter by gender"
              className="h-9 px-2.5 rounded-lg bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958] text-xs font-medium text-[#2A2040] dark:text-[#EAE4F7] focus:outline-none focus:border-[#5B3A9E]"
            >
              <option value="All">Women &amp; Men</option>
              <option value="Women">Women</option>
              <option value="Men">Men</option>
              <option value="Unisex">Unisex</option>
            </select>

            <select
              value={minRating}
              onChange={(e) => onMinRatingChange(e.target.value)}
              aria-label="Filter by minimum rating"
              className="h-9 px-2.5 rounded-lg bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958] text-xs font-medium text-[#2A2040] dark:text-[#EAE4F7] focus:outline-none focus:border-[#5B3A9E]"
            >
              <option value="">Any Rating</option>
              <option value="4.8">4.8★ &amp; above</option>
              <option value="4.5">4.5★ &amp; above</option>
              <option value="4">4.0★ &amp; above</option>
            </select>

            {hasFilters && (
              <button
                onClick={onClearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-[#9E3F65] dark:text-[#E59BB8] hover:bg-[#FDF0F5] dark:hover:bg-[#9E3F65]/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear all
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="Sort products"
              className="h-9 px-2.5 rounded-lg bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958] text-xs font-medium text-[#2A2040] dark:text-[#EAE4F7] focus:outline-none focus:border-[#5B3A9E]"
            >
              <option value="featured">Featured</option>
              <option value="popularity">Popularity</option>
              <option value="rating">Top Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest First</option>
            </select>

            <div className="hidden sm:flex items-center rounded-lg border border-[#E6E0F2] dark:border-[#342958] p-0.5 bg-[#F8F6FC] dark:bg-[#221A3D]">
              <button
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#5B3A9E] text-white'
                    : 'text-[#6D6386] dark:text-[#A89BC4] hover:text-[#281B54] dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#5B3A9E] text-white'
                    : 'text-[#6D6386] dark:text-[#A89BC4] hover:text-[#281B54] dark:hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Expandable filter row */}
        {showFilters && (
          <div className="mt-3 pt-3 border-t border-[#F0ECF7] dark:border-[#281F44] flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-[#6C6384] dark:text-[#A89BC4]">Price (₹):</span>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => onMinPriceChange(e.target.value)}
                placeholder="Min"
                className="w-20 h-8 px-2 rounded-lg bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958] text-base sm:text-xs tabular-nums text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
              />
              <span className="text-xs text-[#8E84A6]">to</span>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => onMaxPriceChange(e.target.value)}
                placeholder="Max"
                className="w-20 h-8 px-2 rounded-lg bg-[#F8F6FC] dark:bg-[#221A3D] border border-[#E6E0F2] dark:border-[#342958] text-base sm:text-xs tabular-nums text-[#1F1733] dark:text-white focus:outline-none focus:border-[#5B3A9E]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 ml-0 sm:ml-auto">
              {[
                { key: '', label: 'All' },
                { key: 'trending', label: 'Trending' },
                { key: 'festive', label: 'Festive' },
                { key: 'premium', label: 'Premium' },
                { key: 'bestseller', label: 'Best Sellers' },
                { key: 'new', label: 'New Arrivals' },
                { key: 'sale', label: '25%+ Off' },
              ].map((col) => (
                <button
                  key={col.key || 'all'}
                  onClick={() => onCollectionChange(col.key)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    collection === col.key
                      ? 'bg-[#281B54] dark:bg-[#7E67A8] text-white'
                      : 'bg-[#F5F2FA] dark:bg-[#231B40] text-[#4E4466] dark:text-[#CFC5E8] hover:bg-[#EAE3F6] dark:hover:bg-[#312654]'
                  }`}
                >
                  {col.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {searchQuery.trim() && (
          <div className="mt-2.5 flex items-center gap-2 text-xs text-[#5B3A9E] dark:text-[#CBB8FA]">
            <Search className="w-3.5 h-3.5" />
            <span>Filtering by &ldquo;{searchQuery.trim()}&rdquo;</span>
            <button
              onClick={() => onSearchChange('')}
              className="p-0.5 rounded hover:bg-[#EFEBF7] dark:hover:bg-white/10 cursor-pointer"
              aria-label="Remove search filter"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Product Grid / List — 2 cards per row on mobile */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white dark:bg-[#1A142F] rounded-2xl border border-[#ECE8F4] dark:border-[#2C224A] p-12 text-center">
          <p className="font-display text-xl text-[#281B54] dark:text-white">
            No matching products found
          </p>
          <p className="text-sm text-[#6E6488] dark:text-[#A99EC4] mt-2">
            Try clearing a price range or exploring a different category.
          </p>
          <button
            onClick={onClearFilters}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#5B3A9E] hover:bg-[#492C85] text-white text-xs font-semibold cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {displayedProducts.map((product, idx) => (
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
          {hasMore && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white dark:bg-[#1E1736] border border-[#DFD6F0] dark:border-[#392C5C] text-[#3B2173] dark:text-[#D5C6F7] hover:bg-[#F5F0FC] dark:hover:bg-[#2A2048] text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                Load More Products ({products.length - visibleCount} remaining)
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="space-y-4">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                country={country}
                wishlisted={wishlistIds.has(product.id)}
                viewMode="list"
                onOpenProduct={onOpenProduct}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
                onQuickView={onQuickView}
              />
            ))}
          </div>
          {hasMore && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white dark:bg-[#1E1736] border border-[#DFD6F0] dark:border-[#392C5C] text-[#3B2173] dark:text-[#D5C6F7] hover:bg-[#F5F0FC] text-xs font-bold shadow-sm cursor-pointer"
              >
                Load More ({products.length - visibleCount} remaining)
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
