interface BrandMarkProps {
  tone?: 'light' | 'dark';
  compact?: boolean;
}

export function BrandMark({ tone = 'light', compact = false }: BrandMarkProps) {
  const fg = tone === 'light' ? 'text-white' : 'text-[#281B54] dark:text-white';
  const sub = tone === 'light' ? 'text-[#C8BBE4]' : 'text-[#6A5A91] dark:text-[#B8A9DC]';

  return (
    <div className="flex flex-col items-center select-none">
      <svg
        width={compact ? 30 : 42}
        height={compact ? 30 : 42}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={fg}
        aria-hidden="true"
      >
        <path
          d="M32 10C37 18 39 27 32 36C25 27 27 18 32 10Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M32 36C22 33 14 25 13 15C22 17 29 25 32 36Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M32 36C42 33 50 25 51 15C42 17 35 25 32 36Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M32 39C20 40 12 36 8 29C17 27 26 31 32 39Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M32 39C44 40 52 36 56 29C47 27 38 31 32 39Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M22 46C28 49 36 49 42 46"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="32" cy="53" r="1.8" fill="currentColor" />
      </svg>
      <span
        className={`font-display font-semibold whitespace-nowrap ${compact ? 'text-[15px] tracking-[0.1em] mt-0.5' : 'text-[19px] tracking-[0.12em] mt-1.5'} leading-none ${fg}`}
      >
        SEFA Bazaar
      </span>
      {!compact && (
        <span className={`text-[10px] tracking-[0.34em] uppercase mt-1.5 font-medium ${sub}`}>
          Commerce
        </span>
      )}
    </div>
  );
}
