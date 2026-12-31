import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Truck, RotateCcw, ShieldCheck, Tag } from 'lucide-react';
import type { Banner } from '../types';

interface HeroCarouselProps {
  banners: Banner[];
  onShopCategory: (category: string) => void;
  onExploreAll: () => void;
}

export function HeroCarousel({ banners, onShopCategory, onExploreAll }: HeroCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || banners.length <= 1) return;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 6200);
    return () => clearInterval(id);
  }, [paused, banners.length]);

  if (banners.length === 0) {
    return (
      <div className="h-[210px] sm:h-[330px] lg:h-[385px] shimmer-skeleton rounded-xl sm:rounded-2xl mx-3 lg:mx-6 mt-3 sm:mt-4" />
    );
  }

  const banner = banners[index % banners.length];
  const isLight = banner.theme === 'light' || banner.theme === 'blush';

  return (
    <section
      className="relative overflow-hidden mx-3 lg:mx-6 mt-3 sm:mt-4 rounded-xl sm:rounded-2xl shadow-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured promotions"
    >
      <div className="relative min-h-[210px] sm:min-h-[330px] lg:h-[385px] flex items-center">
        {/* Background photography */}
        <img
          key={banner.id}
          src={banner.image_url}
          alt={`${banner.title} ${banner.accent_title}`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
        />

        {/* Measured readability scrim */}
        <div
          className="absolute inset-0"
          style={{
            background: isLight
              ? 'linear-gradient(90deg, rgba(244,242,250,0.95) 0%, rgba(244,242,250,0.82) 38%, rgba(244,242,250,0.12) 72%, rgba(244,242,250,0.0) 100%)'
              : 'linear-gradient(90deg, rgba(24,14,52,0.92) 0%, rgba(34,20,74,0.74) 44%, rgba(34,20,74,0.16) 76%, rgba(24,14,52,0.08) 100%)',
          }}
        />

        {/* Copy block */}
        <div className="relative z-10 w-full max-w-2xl px-4 sm:px-10 lg:px-14 py-6 sm:py-10">
          <p
            className={`text-[10px] sm:text-[11px] font-semibold tracking-[0.2em] uppercase ${
              isLight ? 'text-[#5B3A9E]' : 'text-[#D6C8F8]'
            }`}
          >
            {banner.kicker}
          </p>

          <h1
            className={`font-display mt-1.5 sm:mt-2.5 text-[clamp(1.45rem,4vw,3.55rem)] leading-[1.08] font-medium text-balance ${
              isLight ? 'text-[#201738]' : 'text-white'
            }`}
          >
            {banner.title}{' '}
            <span
              className={`block italic font-medium ${
                isLight ? 'text-[#5B3A9E]' : 'text-[#D9C7FF]'
              }`}
            >
              {banner.accent_title}
            </span>
          </h1>

          <p
            className={`mt-2 sm:mt-4 text-xs sm:text-[15px] leading-relaxed max-w-md line-clamp-2 sm:line-clamp-none ${
              isLight ? 'text-[#4F4668]' : 'text-[#E3DCF5]'
            }`}
          >
            {banner.subtitle}
          </p>

          <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={() => onShopCategory(banner.target_category)}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-150 cursor-pointer whitespace-nowrap ${
                isLight
                  ? 'bg-[#5B3A9E] text-white hover:bg-[#492C85] shadow-md shadow-[#5B3A9E]/25'
                  : 'bg-[#ECE6FA] text-[#281B54] hover:bg-white shadow-md shadow-black/20'
              }`}
            >
              {banner.cta_label}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onExploreAll}
              className={`inline-flex items-center px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wide border transition-colors cursor-pointer whitespace-nowrap ${
                isLight
                  ? 'border-[#5B3A9E]/45 text-[#372268] bg-white/70 hover:bg-white'
                  : 'border-white/35 text-white bg-white/10 hover:bg-white/20'
              }`}
            >
              {banner.secondary_label || 'Explore All'}
            </button>
          </div>

          {/* Trust Row matching Reference 1 */}
          <div
            className={`hidden sm:flex items-center gap-6 mt-6 text-[11.5px] ${
              isLight ? 'text-[#4A4162]' : 'text-[#DCD4F0]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 opacity-85" strokeWidth={1.7} />
              <div>
                <p className="font-semibold leading-tight">Free Shipping</p>
                <p className="opacity-75 leading-tight">Orders over ₹999</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 opacity-85" strokeWidth={1.7} />
              <div>
                <p className="font-semibold leading-tight">Easy Returns</p>
                <p className="opacity-75 leading-tight">30-day return window</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 opacity-85" strokeWidth={1.7} />
              <div>
                <p className="font-semibold leading-tight">Secure Checkout</p>
                <p className="opacity-75 leading-tight">Verified demo payments</p>
              </div>
            </div>
          </div>
        </div>

        {/* Floating callout card on desktop matching Reference 1 */}
        {banner.price_note && (
          <button
            onClick={() => onShopCategory(banner.target_category)}
            className="hidden xl:flex items-center gap-3.5 absolute top-8 right-8 bg-white/92 dark:bg-[#1C1534]/92 backdrop-blur-md rounded-xl p-3.5 pr-5 shadow-lg shadow-[#281B54]/10 border border-white/60 dark:border-white/10 text-left hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="w-11 h-11 rounded-lg bg-[#5B3A9E] text-white flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A6A9B] dark:text-[#B9A7DA]">
                Trending
              </p>
              <p className="text-xs font-semibold text-[#1F1733] dark:text-white mt-0.5">
                {banner.price_note}
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#5B3A9E] dark:text-[#CBB8FA] font-medium mt-0.5">
                Shop the look <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        )}

        {/* Carousel arrows */}
        {banners.length > 1 && (
          <>
            <button
              onClick={() => setIndex((prev) => (prev - 1 + banners.length) % banners.length)}
              aria-label="Previous banner"
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 dark:bg-[#1C1534]/80 hover:bg-white text-[#281B54] dark:text-white items-center justify-center shadow-sm transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIndex((prev) => (prev + 1) % banners.length)}
              aria-label="Next banner"
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 dark:bg-[#1C1534]/80 hover:bg-white text-[#281B54] dark:text-white items-center justify-center shadow-sm transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {/* Dots */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  onClick={() => setIndex(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                    i === index % banners.length
                      ? `w-7 ${isLight ? 'bg-[#5B3A9E]' : 'bg-white'}`
                      : `w-2 ${isLight ? 'bg-[#5B3A9E]/35 hover:bg-[#5B3A9E]/60' : 'bg-white/45 hover:bg-white/80'}`
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
