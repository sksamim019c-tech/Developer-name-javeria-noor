interface OrderTrackingIllustrationProps {
  /** Current stage index from ORDER_STAGES (0 = placed, 5 = delivered) */
  stageIndex: number;
  totalStages: number;
}

/**
 * Lightweight, theme-adaptive inline SVG illustration depicting parcel transit progress.
 * Zero external dependencies, compositor-only animations, respects reduced-motion.
 */
export function OrderTrackingIllustration({
  stageIndex,
  totalStages,
}: OrderTrackingIllustrationProps) {
  const maxIdx = Math.max(1, totalStages - 1);
  const ratio = Math.max(0, Math.min(1, stageIndex / maxIdx));
  // Truck travels horizontally from x=46 to x=254 across the 360px viewBox
  const truckX = 46 + ratio * 208;
  const delivered = stageIndex >= maxIdx;

  return (
    <div className="w-full rounded-xl bg-gradient-to-r from-[#F6F2FC] via-[#FAF7FE] to-[#F3EFFB] dark:from-[#21183D] dark:via-[#1C1434] dark:to-[#241944] border border-[#E7DFF5] dark:border-[#322656] px-4 py-3 overflow-hidden">
      <svg
        viewBox="0 0 360 88"
        className="w-full h-[76px] sm:h-[88px] block"
        role="img"
        aria-label={`Order transit progress: stage ${stageIndex + 1} of ${totalStages}`}
      >
        <defs>
          <linearGradient id="trkRoadActive" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5B3A9E" />
            <stop offset="65%" stopColor="#9B6CE0" />
            <stop offset="100%" stopColor="#DFB448" />
          </linearGradient>
        </defs>

        {/* Background dashed route */}
        <line
          x1="44"
          y1="66"
          x2="316"
          y2="66"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="3"
          strokeDasharray="6 6"
          className="text-[#5B3A9E] dark:text-[#CBB8FA]"
        />

        {/* Active animated progress route */}
        <line
          x1="44"
          y1="66"
          x2={44 + ratio * 272}
          y2="66"
          stroke="url(#trkRoadActive)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="10 6"
          className={delivered ? '' : 'animate-route-dash'}
        />

        {/* Warehouse / Dispatch Origin */}
        <g transform="translate(22, 34)">
          <rect x="2" y="10" width="28" height="22" rx="3" fill="#5B3A9E" />
          <polygon points="0,12 16,2 32,12" fill="#281B54" />
          <rect x="11" y="19" width="10" height="13" rx="1.5" fill="#FCEAB0" />
        </g>

        {/* Home Destination Pin */}
        <g transform="translate(308, 34)">
          <rect
            x="2"
            y="10"
            width="28"
            height="22"
            rx="3"
            fill={delivered ? '#DFB448' : '#7E67A8'}
            fillOpacity={delivered ? '1' : '0.45'}
          />
          <polygon
            points="0,12 16,2 32,12"
            fill={delivered ? '#B88A1E' : '#4C3678'}
            fillOpacity={delivered ? '1' : '0.65'}
          />
          <rect x="12" y="20" width="8" height="12" rx="1" fill="#FFFFFF" />
        </g>

        {/* Animated Delivery Truck */}
        <g
          transform={`translate(${truckX - 24}, 28)`}
          className="transition-transform duration-500 ease-out"
        >
          <g className={delivered ? '' : 'animate-truck-bob'}>
            {/* Cargo box */}
            <rect x="0" y="6" width="32" height="23" rx="3.5" fill="#5B3A9E" />
            <rect x="4" y="10" width="14" height="3" rx="1.5" fill="#FCEAB0" />
            <rect x="4" y="16" width="10" height="2.5" rx="1.25" fill="#E4D8FF" fillOpacity="0.7" />
            {/* Cab */}
            <path d="M32 13 H44 L49 21 V29 H32 Z" fill="#281B54" />
            <polygon points="34,15.5 42.5,15.5 46,21 34,21" fill="#CBB8FA" />
            {/* Gold bumper stripe */}
            <rect x="0" y="26" width="49" height="3" rx="1.5" fill="#DFB448" />
            {/* Wheels */}
            <circle cx="11" cy="32" r="5" fill="#1F1733" stroke="#E4D8FF" strokeWidth="1.5" />
            <circle cx="38" cy="32" r="5" fill="#1F1733" stroke="#E4D8FF" strokeWidth="1.5" />
            {/* Small motion lines while in transit */}
            {!delivered && (
              <g stroke="#B88A1E" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round">
                <line x1="-10" y1="15" x2="-4" y2="15" />
                <line x1="-14" y1="21" x2="-5" y2="21" />
              </g>
            )}
          </g>
        </g>

        {/* Labels */}
        <text
          x="38"
          y="82"
          textAnchor="middle"
          className="fill-[#6D6386] dark:fill-[#B5ABCF] text-[8.5px] font-semibold"
        >
          Warehouse
        </text>
        <text
          x="324"
          y="82"
          textAnchor="middle"
          className="fill-[#6D6386] dark:fill-[#B5ABCF] text-[8.5px] font-semibold"
        >
          {delivered ? 'Delivered' : 'Your Door'}
        </text>
      </svg>
    </div>
  );
}
