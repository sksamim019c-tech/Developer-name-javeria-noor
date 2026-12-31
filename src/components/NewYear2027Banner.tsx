import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Copy, Check, Sparkles } from 'lucide-react';
import type { Coupon } from '../types';

interface NewYear2027BannerProps {
  topDiscountPercent?: number;
  featuredCoupon?: Coupon | null;
  /** Optional real ISO deadline string. Countdown renders ONLY when a valid future deadline is passed. */
  saleEndIso?: string | null;
  onShopSale: () => void;
  onSelectCategory: (slug: string) => void;
  onExploreAll: () => void;
}

interface SlideConfig {
  id: string;
  kicker: string;
  yearTag: string;
  headline: string;
  accent: string;
  description: string;
  ctaLabel: string;
  secondaryLabel: string;
  gradientClass: string;
  imageUrl?: string;
  imageAlt?: string;
  action: 'sale' | 'fashion' | 'all';
}

const SPARKLES = [
  { top: '12%', left: '54%', size: 4, delay: '0s', duration: '2.6s' },
  { top: '24%', left: '68%', size: 5, delay: '0.7s', duration: '3.2s' },
  { top: '16%', left: '84%', size: 4, delay: '1.2s', duration: '2.8s' },
  { top: '38%', left: '91%', size: 3.5, delay: '0.3s', duration: '3.4s' },
  { top: '52%', left: '61%', size: 3, delay: '1.5s', duration: '2.9s' },
  { top: '68%', left: '78%', size: 4.5, delay: '0.5s', duration: '3.1s' },
  { top: '76%', left: '90%', size: 3.5, delay: '1.9s', duration: '2.7s' },
  { top: '30%', left: '46%', size: 3, delay: '1.1s', duration: '3.6s' },
  { top: '82%', left: '56%', size: 4, delay: '0.2s', duration: '3.0s' },
  { top: '46%', left: '74%', size: 5, delay: '1.6s', duration: '2.5s' },
];

function computeRemaining(endIso?: string | null) {
  if (!endIso) return null;
  const target = Date.parse(endIso);
  if (!Number.isFinite(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return { days, hours, mins, secs };
}

export function NewYear2027Banner({
  topDiscountPercent = 0,
  featuredCoupon,
  saleEndIso = null,
  onShopSale,
  onSelectCategory,
  onExploreAll,
}: NewYear2027BannerProps) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [remaining, setRemaining] = useState(() => computeRemaining(saleEndIso));

  const discountLabel =
    topDiscountPercent >= 10 ? `Up to ${topDiscountPercent}% off` : 'Seasonal Offers';

  const slides: SlideConfig[] = useMemo(
    () => [
      {
        id: 'ny2027-grand',
        kicker: 'New Year Celebration',
        yearTag: '2027',
        headline: 'Grand Festive Sale',
        accent: discountLabel,
        description:
          'Curated Pakistani, Indian & Western couture, flagship mobiles, audio gear, and everyday luxury.',
        ctaLabel: 'Shop Now',
        secondaryLabel: 'View All Deals',
        gradientClass:
          'from-[#1B0F38] via-[#2F1A63] to-[#4A1D4B]',
        imageUrl: '/src/assets/images/new_year_2027_royal_bg_1798736269931.jpg',
        imageAlt: 'New Year 2027 royal purple, sapphire blue, rose pink and champagne gold celebration backdrop',
        action: 'sale',
      },
      {
        id: 'ny2027-gifts',
        kicker: 'The Gifting Edit',
        yearTag: '2027',
        headline: 'Signature Gift Boxes & Bags',
        accent: featuredCoupon ? `Use ${featuredCoupon.code}` : 'Curated Sets',
        description:
          'Festive wear, watches, beauty essentials, and studio accessories wrapped for the new season.',
        ctaLabel: 'Shop Gifts',
        secondaryLabel: 'Explore Catalog',
        gradientClass:
          'from-[#16102E] via-[#27205E] to-[#3B1F54]',
        imageUrl: '/src/assets/images/new_year_2027_gifts_bags_1798736270878.jpg',
        imageAlt: 'Luxury royal purple and indigo shopping bags and wrapped gift boxes with gold satin ribbons',
        action: 'all',
      },
      {
        id: 'ny2027-couture',
        kicker: 'Winter Finale Edit',
        yearTag: '2027',
        headline: 'Velvet, Lawn & Festive Wear',
        accent: 'Fresh Arrivals',
        description:
          'Elevate your wardrobe with embroidered suits, anarkalis, sarees, and tailored menswear.',
        ctaLabel: 'Shop Fashion',
        secondaryLabel: 'Browse Sale',
        gradientClass:
          'from-[#2A1038] via-[#3A1B5C] to-[#1D2B5C]',
        action: 'fashion',
      },
    ],
    [discountLabel, featuredCoupon]
  );

  // Auto-advance promotional slider
  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  // Only tick countdown if a real future deadline ISO is configured
  useEffect(() => {
    if (!saleEndIso) {
      setRemaining(null);
      return;
    }
    setRemaining(computeRemaining(saleEndIso));
    const id = window.setInterval(() => {
      setRemaining(computeRemaining(saleEndIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [saleEndIso]);

  const slide = slides[active % slides.length];

  const handlePrimary = () => {
    if (slide.action === 'fashion') onSelectCategory('pakistani-fashion');
    else if (slide.action === 'all') onExploreAll();
    else onShopSale();
  };

  const handleSecondary = () => {
    if (slide.action === 'fashion') onShopSale();
    else onExploreAll();
  };

  const handleCopy = () => {
    if (!featuredCoupon) return;
    try {
      navigator.clipboard?.writeText(featuredCoupon.code);
    } catch {
      // ignore clipboard restrictions inside sandboxed iframes
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      className="px-3 sm:px-4 lg:px-6 mt-4 sm:mt-5"
      aria-label="New Year 2027 shopping sale"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div
        className={`relative overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br ${slide.gradientClass} shadow-lg shadow-[#241347]/20 dark:shadow-black/40 transition-colors duration-500`}
      >
        {/* Soft ambient luxury glow accents (purple, sapphire blue, dusty rose, gold) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#D4AF37]/16 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-[#C95E93]/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-56 h-56 rounded-full bg-[#3D65C4]/14 blur-3xl"
        />

        {/* Bespoke local festive artwork backdrop */}
        {slide.imageUrl && (
          <img
            key={slide.imageUrl}
            src={slide.imageUrl}
            alt={slide.imageAlt || ''}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-right transition-opacity duration-500 opacity-90"
          />
        )}

        {/* Measured readability scrim keeping left headline WCAG crisp on every screen size */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(18,10,40,0.94) 0%, rgba(28,15,60,0.82) 48%, rgba(36,18,74,0.35) 78%, rgba(18,10,40,0.18) 100%)',
          }}
        />

        {/* Lightweight golden sparkling particles (compositor-only opacity/transform) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {SPARKLES.map((sp, i) => (
            <span
              key={i}
              className="animate-sparkle absolute rounded-full"
              style={{
                top: sp.top,
                left: sp.left,
                width: sp.size,
                height: sp.size,
                animationDelay: sp.delay,
                animationDuration: sp.duration,
                background: 'radial-gradient(circle, #FFF5CC 0%, #E5C158 55%, transparent 100%)',
                boxShadow: '0 0 8px rgba(229,193,88,0.65)',
              }}
            />
          ))}
        </div>

        {/* Main responsive content grid */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-4 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 lg:py-9">
          {/* Left: Premium 2027 Typography & CTAs */}
          <div key={slide.id} className="md:col-span-7 lg:col-span-7 animate-offer-reveal min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F2D98A]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{slide.kicker}</span>
              <span aria-hidden="true" className="text-white/40">·</span>
              <span className="text-[#E4D8FF] tracking-[0.14em] normal-case font-medium">
                {remaining ? 'Limited-time offer' : 'Live now'}
              </span>
            </div>

            <div className="mt-2 flex items-baseline flex-wrap gap-x-3 gap-y-0.5">
              <span
                className="font-display animate-gold-glow text-[clamp(2.35rem,6vw,4.15rem)] font-bold leading-none tracking-tight tabular-nums text-transparent bg-clip-text"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, #FFF3C4 0%, #E5BF56 38%, #F8E39A 66%, #C89B2D 100%)',
                }}
              >
                {slide.yearTag}
              </span>
              <h2 className="font-display text-[clamp(1.25rem,3vw,2.15rem)] font-medium text-white leading-tight text-balance">
                {slide.headline}
              </h2>
            </div>

            <p className="mt-1.5 text-sm sm:text-base font-semibold text-[#F6DE99]">
              {slide.accent}
            </p>

            <p className="mt-2 text-xs sm:text-[13.5px] text-[#DFD7F2] leading-relaxed max-w-lg line-clamp-2 sm:line-clamp-none">
              {slide.description}
            </p>

            {/* Optional real countdown timer — ONLY rendered when a valid future saleEndIso is configured */}
            {remaining && (
              <div
                className="mt-3.5 inline-flex items-center gap-2 sm:gap-2.5 text-white tabular-nums"
                aria-label="Time remaining in sale"
              >
                {[
                  { label: 'Days', val: remaining.days },
                  { label: 'Hrs', val: remaining.hours },
                  { label: 'Min', val: remaining.mins },
                  { label: 'Sec', val: remaining.secs },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="min-w-[44px] sm:min-w-[50px] px-2 py-1.5 rounded-lg bg-white/10 border border-[#E5C158]/35 backdrop-blur-sm text-center"
                  >
                    <div className="text-sm sm:text-base font-bold leading-none text-[#FCEAB0]">
                      {String(unit.val).padStart(2, '0')}
                    </div>
                    <div className="text-[9px] uppercase tracking-wider text-white/70 mt-0.5">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Action buttons & real coupon copy */}
            <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrimary}
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-lg text-xs font-bold tracking-wide text-[#1E123B] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] shadow-md shadow-[#D4AF37]/25 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, #F8E49D 0%, #DFB448 55%, #EFCB6A 100%)',
                }}
              >
                {slide.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleSecondary}
                className="inline-flex items-center px-4 sm:px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-white/10 hover:bg-white/18 border border-white/25 backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {slide.secondaryLabel}
              </button>

              {featuredCoupon && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-semibold text-[#FCEAB0] bg-[#180E33]/60 hover:bg-[#180E33]/85 border border-[#E5C158]/40 transition-colors cursor-pointer whitespace-nowrap"
                  aria-label={`Copy coupon code ${featuredCoupon.code}`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied {featuredCoupon.code}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span className="tracking-wider">{featuredCoupon.code}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Right: Custom Lightweight Animated Gift Box, Shopping Bag & Floating Tag Illustrations */}
          <div className="md:col-span-5 lg:col-span-5 flex items-center justify-center md:justify-end">
            <div className="relative w-full max-w-[300px] sm:max-w-[340px] h-[145px] sm:h-[185px] md:h-[210px] select-none pointer-events-none">
              {/* Floating Discount Tag 1 */}
              {topDiscountPercent >= 10 && (
                <div className="animate-float-gentle absolute top-1 left-2 sm:left-0 z-20 rounded-xl px-3 py-1.5 bg-[#2A144E]/88 border border-[#E5C158]/50 backdrop-blur-md shadow-lg shadow-black/30">
                  <div className="text-[9.5px] uppercase tracking-[0.14em] text-[#F2D98A] font-semibold leading-none">
                    Save Up To
                  </div>
                  <div className="text-base sm:text-lg font-bold text-white tabular-nums leading-tight">
                    {topDiscountPercent}% Off
                  </div>
                </div>
              )}

              {/* Floating Coupon Tag 2 */}
              {featuredCoupon && (
                <div
                  className="animate-float-slow absolute bottom-2 left-4 sm:left-6 z-20 rounded-lg px-2.5 py-1.5 bg-gradient-to-r from-[#B84A73]/90 to-[#5B3A9E]/90 border border-white/25 backdrop-blur-md shadow-lg shadow-black/25"
                  style={{ animationDelay: '0.8s' }}
                >
                  <div className="text-[10px] font-bold tracking-[0.12em] text-white leading-none">
                    {featuredCoupon.code}
                  </div>
                </div>
              )}

              {/* Animated Luxury Gift Box SVG */}
              <svg
                viewBox="0 0 120 120"
                className="animate-float-slow absolute bottom-1 right-[40%] w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_14px_24px_rgba(10,4,26,0.55)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="nyBoxBody" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6D45BA" />
                    <stop offset="100%" stopColor="#2F1960" />
                  </linearGradient>
                  <linearGradient id="nyGoldRibbon" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFF2B8" />
                    <stop offset="55%" stopColor="#DFB448" />
                    <stop offset="100%" stopColor="#B88A1E" />
                  </linearGradient>
                </defs>
                {/* Bow loops */}
                <path
                  d="M60 32 C42 12, 26 24, 38 34 C46 39, 56 36, 60 32 Z"
                  fill="url(#nyGoldRibbon)"
                />
                <path
                  d="M60 32 C78 12, 94 24, 82 34 C74 39, 64 36, 60 32 Z"
                  fill="url(#nyGoldRibbon)"
                />
                {/* Box lid */}
                <rect x="20" y="34" width="80" height="18" rx="4" fill="#4C2B91" stroke="#E5C158" strokeOpacity="0.45" />
                {/* Box body */}
                <rect x="26" y="52" width="68" height="54" rx="5" fill="url(#nyBoxBody)" stroke="#FFFFFF" strokeOpacity="0.18" />
                {/* Vertical & lid gold ribbons */}
                <rect x="54" y="34" width="12" height="72" fill="url(#nyGoldRibbon)" />
                <rect x="26" y="72" width="68" height="10" fill="url(#nyGoldRibbon)" fillOpacity="0.92" />
              </svg>

              {/* Animated Luxury Shopping Bag SVG */}
              <svg
                viewBox="0 0 120 130"
                className="animate-float-gentle absolute top-2 right-1 sm:right-2 w-24 h-28 sm:w-28 sm:h-32 drop-shadow-[0_16px_26px_rgba(10,4,26,0.55)]"
                style={{ animationDelay: '0.45s' }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="nyBagFront" x1="0" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#B84A73" />
                    <stop offset="55%" stopColor="#6D358A" />
                    <stop offset="100%" stopColor="#2A1754" />
                  </linearGradient>
                  <linearGradient id="nyBagHandle" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#F8E39B" />
                    <stop offset="100%" stopColor="#CFA034" />
                  </linearGradient>
                </defs>
                {/* Bag handle */}
                <path
                  d="M42 40 C42 16, 78 16, 78 40"
                  fill="none"
                  stroke="url(#nyBagHandle)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                {/* Side gusset */}
                <polygon points="88,38 102,46 98,116 88,112" fill="#211242" />
                {/* Front body */}
                <path
                  d="M24 38 L88 38 L92 114 L20 114 Z"
                  rx="6"
                  fill="url(#nyBagFront)"
                  stroke="#E5C158"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                {/* Subtle gold crest diamond */}
                <polygon points="56,64 66,76 56,88 46,76" fill="none" stroke="url(#nyBagHandle)" strokeWidth="2.2" />
                <circle cx="56" cy="76" r="3" fill="#FFF2B8" />
                {/* Handle eyelets */}
                <circle cx="42" cy="46" r="2.8" fill="#FCEAB0" />
                <circle cx="70" cy="46" r="2.8" fill="#FCEAB0" />
              </svg>
            </div>
          </div>
        </div>

        {/* Slide navigation controls */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setActive((prev) => (prev - 1 + slides.length) % slides.length)}
              aria-label="Previous offer slide"
              className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#180E33]/55 hover:bg-[#180E33]/85 text-white border border-white/20 items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActive((prev) => (prev + 1) % slides.length)}
              aria-label="Next offer slide"
              className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#180E33]/55 hover:bg-[#180E33]/85 text-white border border-white/20 items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="relative z-20 px-4 sm:px-8 lg:px-10 pb-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {slides.map((s, idx) => {
                  const isActive = idx === active % slides.length;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActive(idx)}
                      aria-label={`Show offer slide ${idx + 1}: ${s.headline}`}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive ? 'w-7 bg-[#F2D272]' : 'w-2 bg-white/35 hover:bg-white/60'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] tracking-[0.16em] uppercase text-white/60 tabular-nums">
                {String((active % slides.length) + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
            </div>

            {/* Auto-advance thin gold progress bar */}
            {!paused && (
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/10 z-20">
                <div
                  key={`${slide.id}-${active}`}
                  className="h-full animate-slide-progress"
                  style={{
                    backgroundImage: 'linear-gradient(90deg, #B88A1E, #FCEAB0, #C95E93)',
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
