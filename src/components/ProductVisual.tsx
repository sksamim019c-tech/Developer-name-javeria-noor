import { useState } from 'react';

interface ProductVisualProps {
  imageUrl?: string | null;
  imagePosition?: string;
  visualKind: string;
  visualAccent?: string;
  visualBg?: string;
  alt: string;
  className?: string;
  subtleZoom?: boolean;
}

export function ProductVisual({
  imageUrl,
  imagePosition = 'center',
  visualKind,
  visualAccent = '#6B4DB5',
  visualBg = '#EFEBF7',
  alt,
  className = '',
  subtleZoom = false,
}: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden ${className}`}
        style={{ backgroundColor: visualBg }}
      >
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          style={{ objectPosition: imagePosition }}
          className={`absolute inset-0 w-full h-full ${visualKind === 'phone' ? 'object-contain p-2' : 'object-cover'} transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            subtleZoom ? 'group-hover:scale-[1.06] group-active:scale-[0.99]' : ''
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 38%, #FFFFFF 0%, ${visualBg} 68%, ${visualAccent}22 100%)`,
      }}
      role="img"
      aria-label={alt}
    >
      <svg
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-[78%] h-[78%] max-w-[190px] transition-transform duration-500 ease-out ${
          subtleZoom ? 'group-hover:scale-105 group-hover:-translate-y-1' : ''
        }`}
      >
        {/* Soft studio pedestal shadow */}
        <ellipse cx="110" cy="182" rx="58" ry="11" fill={visualAccent} fillOpacity="0.14" />
        <ellipse cx="110" cy="180" rx="40" ry="6" fill="#1E1733" fillOpacity="0.1" />
        {renderVector(visualKind, visualAccent)}
      </svg>
    </div>
  );
}

function renderVector(kind: string, accent: string) {
  switch (kind) {
    case 'polo':
      return (
        <g>
          <path d="M74 56L94 46C99 54 121 54 126 46L146 56L172 80L154 102L142 90V172H78V90L66 102L48 80L74 56Z" fill={accent} />
          <path d="M94 46L110 72L126 46" fill="#FFFFFF" fillOpacity="0.28" />
          <path d="M94 46L100 66L110 72L120 66L126 46" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="110" y1="72" x2="110" y2="108" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2" />
          <circle cx="110" cy="84" r="2.2" fill="#FFFFFF" />
          <circle cx="110" cy="96" r="2.2" fill="#FFFFFF" />
        </g>
      );
    case 'speaker':
      return (
        <g>
          <rect x="62" y="54" width="96" height="122" rx="22" fill={accent} />
          <rect x="68" y="60" width="84" height="110" rx="18" fill="#1F1830" fillOpacity="0.18" />
          <circle cx="110" cy="98" r="26" fill="#FFFFFF" fillOpacity="0.18" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" />
          <circle cx="110" cy="98" r="11" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="110" cy="144" r="15" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.5" />
          <rect x="94" y="48" width="32" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.8" />
        </g>
      );
    case 'keyboard':
      return (
        <g transform="rotate(-12 110 118)">
          <rect x="28" y="76" width="164" height="78" rx="12" fill="#2A223D" />
          <rect x="34" y="82" width="152" height="66" rx="8" fill={accent} fillOpacity="0.25" />
          {Array.from({ length: 4 }).map((_, row) =>
            Array.from({ length: 9 }).map((__, col) => (
              <rect
                key={`${row}-${col}`}
                x={42 + col * 15}
                y={88 + row * 14}
                width={col === 4 && row === 3 ? 28 : 12}
                height="10"
                rx="2.5"
                fill={(row + col) % 3 === 0 ? accent : '#F6F4FA'}
              />
            ))
          )}
          <circle cx="176" cy="93" r="6" fill="#D5C8ED" />
        </g>
      );
    case 'phonecase':
      return (
        <g transform="rotate(-8 110 115)">
          <rect x="68" y="40" width="84" height="142" rx="18" fill={accent} />
          <rect x="74" y="46" width="72" height="130" rx="14" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1.5" />
          <rect x="78" y="52" width="30" height="32" rx="8" fill="#1E1730" fillOpacity="0.28" />
          <circle cx="88" cy="62" r="5" fill="#1E1730" fillOpacity="0.7" />
          <circle cx="99" cy="74" r="5" fill="#1E1730" fillOpacity="0.7" />
          <circle cx="110" cy="118" r="20" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="4" />
          <line x1="110" y1="142" x2="110" y2="154" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'earbuds':
      return (
        <g>
          <rect x="58" y="88" width="104" height="74" rx="28" fill={accent} />
          <path d="M58 116H162" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.5" />
          <ellipse cx="110" cy="116" rx="18" ry="6" fill="#1E1730" fillOpacity="0.2" />
          <circle cx="110" cy="138" r="3.5" fill="#E8DEF8" />
          <g transform="translate(80, 56)">
            <ellipse cx="8" cy="12" rx="11" ry="9" fill="#FFFFFF" stroke={accent} strokeWidth="2" />
            <rect x="3" y="18" width="7" height="22" rx="3.5" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          </g>
          <g transform="translate(124, 56)">
            <ellipse cx="8" cy="12" rx="11" ry="9" fill="#FFFFFF" stroke={accent} strokeWidth="2" />
            <rect x="6" y="18" width="7" height="22" rx="3.5" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          </g>
        </g>
      );
    case 'powerbank':
      return (
        <g>
          <rect x="66" y="48" width="88" height="126" rx="16" fill={accent} />
          <rect x="74" y="56" width="72" height="110" rx="12" fill="#FFFFFF" fillOpacity="0.1" />
          <circle cx="110" cy="108" r="24" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="4" />
          <path d="M112 94L103 110H111L108 122L118 106H110L112 94Z" fill="#FFFFFF" fillOpacity="0.9" />
          <circle cx="98" cy="152" r="2.2" fill="#FFFFFF" />
          <circle cx="106" cy="152" r="2.2" fill="#FFFFFF" />
          <circle cx="114" cy="152" r="2.2" fill="#FFFFFF" fillOpacity="0.4" />
          <circle cx="122" cy="152" r="2.2" fill="#FFFFFF" fillOpacity="0.4" />
        </g>
      );
    case 'charger':
      return (
        <g>
          <rect x="72" y="64" width="76" height="84" rx="14" fill="#FFFFFF" stroke={accent} strokeWidth="2.5" />
          <rect x="72" y="64" width="76" height="22" rx="12" fill={accent} />
          <rect x="92" y="148" width="7" height="20" rx="2" fill="#8C839E" />
          <rect x="121" y="148" width="7" height="20" rx="2" fill="#8C839E" />
          <rect x="94" y="100" width="32" height="8" rx="4" fill={accent} fillOpacity="0.85" />
          <rect x="94" y="116" width="22" height="8" rx="4" fill={accent} fillOpacity="0.45" />
          <text x="110" y="80" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">65W GaN</text>
        </g>
      );
    case 'lamp':
      return (
        <g>
          <path d="M110 100V164" stroke={accent} strokeWidth="8" strokeLinecap="round" />
          <ellipse cx="110" cy="168" rx="34" ry="8" fill={accent} />
          <path d="M56 104C56 68 80 48 110 48C140 48 164 68 164 104H56Z" fill="#FFFDF8" stroke={accent} strokeWidth="2" />
          <ellipse cx="110" cy="104" rx="54" ry="11" fill="#FBE8C2" fillOpacity="0.85" />
          <ellipse cx="110" cy="106" rx="26" ry="5" fill="#F5C77E" fillOpacity="0.6" />
        </g>
      );
    case 'kettle':
      return (
        <g>
          <rect x="66" y="156" width="90" height="16" rx="6" fill="#2A213C" />
          <circle cx="110" cy="164" r="4" fill="#E3D7F7" />
          <path d="M76 74H136L144 156H68L76 74Z" fill={accent} />
          <path d="M138 92C162 92 164 134 138 140" stroke={accent} strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M72 138C48 130 50 90 42 74" stroke={accent} strokeWidth="7" strokeLinecap="round" fill="none" />
          <ellipse cx="106" cy="74" rx="30" ry="6" fill="#FFFFFF" fillOpacity="0.35" />
          <circle cx="106" cy="64" r="6" fill="#2A213C" />
        </g>
      );
    case 'mug':
      return (
        <g>
          <g transform="translate(-14, 0)">
            <rect x="60" y="92" width="60" height="72" rx="14" fill={accent} />
            <path d="M120 108C136 108 136 144 120 144" stroke={accent} strokeWidth="7" strokeLinecap="round" fill="none" />
            <ellipse cx="90" cy="92" rx="30" ry="6" fill="#FFFFFF" fillOpacity="0.45" />
          </g>
          <g transform="translate(32, -8)">
            <rect x="70" y="88" width="58" height="70" rx="14" fill="#FFFFFF" stroke={accent} strokeWidth="2.5" />
            <path d="M128 104C144 104 144 138 128 138" stroke={accent} strokeWidth="6" strokeLinecap="round" fill="none" />
            <ellipse cx="99" cy="88" rx="29" ry="6" fill={accent} fillOpacity="0.25" />
          </g>
        </g>
      );
    case 'perfume':
      return (
        <g>
          <rect x="94" y="42" width="32" height="24" rx="5" fill="#2B223C" />
          <rect x="102" y="66" width="16" height="14" fill="#D5B87B" />
          <rect x="64" y="80" width="92" height="92" rx="18" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth="2.5" />
          <rect x="72" y="98" width="76" height="66" rx="12" fill={accent} fillOpacity="0.58" />
          <rect x="82" y="106" width="56" height="40" rx="6" fill="#FFFFFF" fillOpacity="0.92" />
          <line x1="92" y1="120" x2="128" y2="120" stroke="#2B223C" strokeWidth="2" />
          <line x1="98" y1="131" x2="122" y2="131" stroke={accent} strokeWidth="1.8" />
        </g>
      );
    case 'lipbalm':
      return (
        <g transform="rotate(14 110 112)">
          <rect x="84" y="54" width="52" height="114" rx="22" fill={accent} />
          <rect x="84" y="44" width="52" height="28" rx="8" fill="#F8F3F6" stroke={accent} strokeWidth="2" />
          <rect x="94" y="92" width="32" height="48" rx="8" fill="#FFFFFF" fillOpacity="0.25" />
          <ellipse cx="102" cy="100" rx="4" ry="18" fill="#FFFFFF" fillOpacity="0.3" />
        </g>
      );
    case 'bathjar':
      return (
        <g>
          <rect x="74" y="58" width="72" height="20" rx="6" fill="#D8C8B0" stroke={accent} strokeWidth="1.5" />
          <rect x="64" y="78" width="92" height="92" rx="18" fill={accent} fillOpacity="0.38" stroke={accent} strokeWidth="2" />
          <rect x="72" y="98" width="76" height="48" rx="6" fill="#FFFFFF" fillOpacity="0.92" />
          <line x1="88" y1="115" x2="132" y2="115" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="96" y1="127" x2="124" y2="127" stroke="#5A4B70" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 'coffee':
      return (
        <g>
          <path d="M68 62L78 46H142L152 62L146 172H74L68 62Z" fill={accent} />
          <rect x="74" y="88" width="72" height="58" rx="6" fill="#FBF7F2" />
          <circle cx="110" cy="112" r="12" fill={accent} fillOpacity="0.85" />
          <path d="M106 102C112 108 108 116 114 122" stroke="#FBF7F2" strokeWidth="2" strokeLinecap="round" />
          <line x1="86" y1="134" x2="134" y2="134" stroke={accent} strokeWidth="2" />
        </g>
      );
    case 'matcha':
      return (
        <g>
          <rect x="66" y="74" width="88" height="94" rx="12" fill={accent} />
          <rect x="62" y="64" width="96" height="18" rx="6" fill="#3B5C30" />
          <rect x="76" y="96" width="68" height="52" rx="6" fill="#F7FAF4" />
          <circle cx="110" cy="122" r="14" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" />
          <circle cx="110" cy="122" r="5" fill={accent} />
        </g>
      );
    case 'honey':
      return (
        <g>
          <rect x="76" y="52" width="68" height="22" rx="6" fill="#3D2B1F" />
          <rect x="62" y="74" width="96" height="98" rx="26" fill={accent} fillOpacity="0.86" />
          <ellipse cx="88" cy="108" rx="8" ry="22" fill="#FFFFFF" fillOpacity="0.25" />
          <rect x="76" y="102" width="68" height="44" rx="8" fill="#FFFDF7" />
          <path d="M100 116L110 110L120 116V128L110 134L100 128V116Z" stroke={accent} strokeWidth="2" fill={accent} fillOpacity="0.25" />
        </g>
      );
    case 'granola':
      return (
        <g>
          <path d="M62 56H158L164 170H56L62 56Z" rx="10" fill={accent} />
          <rect x="62" y="52" width="96" height="16" rx="4" fill="#472D21" />
          <rect x="72" y="88" width="76" height="58" rx="8" fill="#FAF4EE" />
          <circle cx="96" cy="116" r="8" fill="#C49A6C" />
          <circle cx="114" cy="112" r="9" fill="#8C5A3C" />
          <circle cx="126" cy="122" r="7" fill="#D4B084" />
        </g>
      );
    case 'pen':
      return (
        <g transform="rotate(-38 110 112)">
          <rect x="102" y="34" width="16" height="132" rx="6" fill={accent} />
          <polygon points="102,166 118,166 110,188" fill="#2B2335" />
          <rect x="102" y="86" width="16" height="6" fill="#FFFFFF" fillOpacity="0.45" />
          <rect x="118" y="46" width="4" height="48" rx="2" fill="#2B2335" />
          <rect x="105" y="42" width="3" height="114" fill="#FFFFFF" fillOpacity="0.3" />
        </g>
      );
    case 'planner':
      return (
        <g>
          <rect x="58" y="48" width="104" height="126" rx="10" fill="#FFFFFF" stroke={accent} strokeWidth="2.5" />
          <rect x="58" y="48" width="104" height="22" rx="8" fill={accent} />
          <line x1="72" y1="90" x2="148" y2="90" stroke={accent} strokeOpacity="0.3" strokeWidth="2" />
          <line x1="72" y1="108" x2="148" y2="108" stroke={accent} strokeOpacity="0.3" strokeWidth="2" />
          <line x1="72" y1="126" x2="148" y2="126" stroke={accent} strokeOpacity="0.3" strokeWidth="2" />
          <line x1="72" y1="144" x2="128" y2="144" stroke={accent} strokeOpacity="0.3" strokeWidth="2" />
          <circle cx="80" cy="59" r="3" fill="#FFFFFF" />
          <circle cx="110" cy="59" r="3" fill="#FFFFFF" />
          <circle cx="140" cy="59" r="3" fill="#FFFFFF" />
        </g>
      );
    case 'book':
      return (
        <g transform="rotate(-6 110 112)">
          <rect x="60" y="42" width="100" height="136" rx="8" fill={accent} />
          <rect x="60" y="42" width="16" height="136" rx="4" fill="#1F1639" fillOpacity="0.35" />
          <rect x="88" y="68" width="56" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.85" />
          <rect x="88" y="80" width="40" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.6" />
          <circle cx="116" cy="126" r="20" stroke="#E0D2FA" strokeWidth="2" />
          <circle cx="116" cy="126" r="8" fill="#E0D2FA" fillOpacity="0.65" />
        </g>
      );
    case 'yogamat':
      return (
        <g transform="rotate(-14 110 114)">
          <rect x="44" y="86" width="132" height="52" rx="26" fill={accent} />
          <ellipse cx="64" cy="112" rx="18" ry="26" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2" />
          <ellipse cx="64" cy="112" rx="9" ry="13" fill="#1F1733" fillOpacity="0.3" />
          <rect x="112" y="84" width="10" height="56" rx="3" fill="#2A203E" />
          <rect x="148" y="84" width="10" height="56" rx="3" fill="#2A203E" />
        </g>
      );
    case 'dumbbell':
      return (
        <g transform="rotate(-18 110 114)">
          <rect x="78" y="104" width="64" height="18" rx="9" fill={accent} />
          <rect x="44" y="84" width="38" height="58" rx="12" fill={accent} stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" />
          <rect x="138" y="84" width="38" height="58" rx="12" fill={accent} stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" />
          <rect x="52" y="92" width="6" height="42" rx="3" fill="#FFFFFF" fillOpacity="0.2" />
          <rect x="146" y="92" width="6" height="42" rx="3" fill="#FFFFFF" fillOpacity="0.2" />
        </g>
      );
    case 'bottle':
      return (
        <g>
          <rect x="92" y="42" width="36" height="20" rx="6" fill="#29203B" />
          <path d="M96 42C96 32 124 32 124 42" stroke="#29203B" strokeWidth="5" fill="none" />
          <rect x="78" y="62" width="64" height="112" rx="18" fill={accent} />
          <rect x="86" y="76" width="10" height="84" rx="5" fill="#FFFFFF" fillOpacity="0.18" />
          <line x1="78" y1="86" x2="142" y2="86" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" />
        </g>
      );
    case 'lawn_suit':
    case 'kurta':
    case 'chikankari':
      return (
        <g>
          {/* Dupatta drape behind */}
          <path d="M62 62C42 84 36 132 48 168L66 164C58 134 62 96 76 74Z" fill={accent} fillOpacity="0.42" />
          <path d="M158 62C178 84 184 132 172 168L154 164C162 134 158 96 144 74Z" fill={accent} fillOpacity="0.42" />
          {/* Long Pakistani/Indian Kurta */}
          <path d="M84 44H136L156 64L168 106L150 112L142 82V176H114V140H106V176H78V82L70 112L52 106L64 64L84 44Z" fill={accent} />
          {/* Embroidered neckline placket */}
          <path d="M98 44L110 68L122 44" fill="#FFFFFF" fillOpacity="0.35" />
          <rect x="105" y="66" width="10" height="36" rx="4" fill="#FFFFFF" fillOpacity="0.48" />
          <circle cx="110" cy="76" r="2" fill={accent} />
          <circle cx="110" cy="86" r="2" fill={accent} />
          <circle cx="110" cy="96" r="2" fill={accent} />
          {/* Floral/Chikankari motifs along hem */}
          {kind === 'chikankari' ? (
            <g stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.5" fill="none">
              <circle cx="92" cy="154" r="4" />
              <circle cx="128" cy="154" r="4" />
              <path d="M86 166H104M116 166H134" />
              <circle cx="95" cy="128" r="2.5" />
              <circle cx="125" cy="128" r="2.5" />
            </g>
          ) : (
            <g fill="#FFFFFF" fillOpacity="0.65">
              <rect x="82" y="160" width="22" height="5" rx="2" />
              <rect x="116" y="160" width="22" height="5" rx="2" />
              <circle cx="92" cy="144" r="3" />
              <circle cx="128" cy="144" r="3" />
            </g>
          )}
        </g>
      );
    case 'kurta_men':
      return (
        <g>
          <path d="M82 46H138L164 68L170 118L152 122L144 86V170H76V86L68 122L50 118L56 68L82 46Z" fill={accent} />
          {/* Mandarin collar */}
          <path d="M92 46Q110 38 128 46L124 58Q110 54 96 58Z" fill="#FFFFFF" fillOpacity="0.28" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.5" />
          {/* Placket */}
          <rect x="105" y="58" width="10" height="44" rx="2" fill="#1E1733" fillOpacity="0.18" />
          <circle cx="110" cy="68" r="2.2" fill="#F2E2B6" />
          <circle cx="110" cy="80" r="2.2" fill="#F2E2B6" />
          <circle cx="110" cy="92" r="2.2" fill="#F2E2B6" />
          <line x1="80" y1="158" x2="140" y2="158" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="2" />
        </g>
      );
    case 'anarkali':
    case 'farshi':
    case 'sharara':
    case 'gharara':
      return (
        <g>
          {/* Sheer embroidered dupatta */}
          <path d="M58 58C38 82 32 130 46 168L68 162C56 128 60 94 78 72Z" fill={accent} fillOpacity="0.32" />
          {/* Fitted bodice */}
          <path d="M86 44H134L148 64L162 98L146 104L138 78L134 102H86L82 78L74 104L58 98L72 64L86 44Z" fill={accent} />
          {/* Flared kalidar / sharara skirt */}
          <path d="M86 100H134L166 174C138 182 82 182 54 174L86 100Z" fill={accent} fillOpacity="0.92" />
          {/* Pleats / Gota lines */}
          <path d="M98 100L82 176M110 100V178M122 100L138 176" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.8" />
          {/* Zari border */}
          <path d="M58 164C86 172 134 172 162 164" stroke="#F4DFB0" strokeWidth="5" fill="none" />
          <path d="M96 44L110 66L124 44" fill="#F4DFB0" fillOpacity="0.55" />
          {(kind === 'sharara' || kind === 'gharara') && (
            <line x1="110" y1="138" x2="110" y2="178" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="3" />
          )}
          {kind === 'gharara' && (
            <path d="M72 136H148" stroke="#F4DFB0" strokeWidth="3.5" strokeDasharray="6 3" />
          )}
        </g>
      );
    case 'velvet_suit':
      return (
        <g>
          {/* Plush shawl */}
          <path d="M52 60C36 90 36 142 54 172L72 168C58 140 60 98 78 72Z" fill="#2A1633" fillOpacity="0.5" />
          <path d="M82 44H138L160 66L168 108L150 112L142 82V174H78V82L70 112L52 108L60 66L82 44Z" fill={accent} />
          {/* Velvet sheen highlight */}
          <path d="M88 54L104 54L96 170L82 170Z" fill="#FFFFFF" fillOpacity="0.14" />
          {/* Antique gold zardozi yoke */}
          <path d="M90 44H130L122 86L110 96L98 86Z" fill="#E8C97E" fillOpacity="0.72" />
          <path d="M96 52H124L118 78L110 85L102 78Z" fill={accent} />
          {/* Gold cuffs & hem */}
          <rect x="78" y="162" width="64" height="7" fill="#E8C97E" fillOpacity="0.75" />
          <rect x="52" y="102" width="18" height="5" transform="rotate(-14 61 104)" fill="#E8C97E" />
          <rect x="150" y="102" width="18" height="5" transform="rotate(14 159 104)" fill="#E8C97E" />
        </g>
      );
    case 'palazzo':
    case 'ethnic_coord':
      return (
        <g>
          {/* Short cropped kurta/tunic */}
          <path d="M84 44H136L154 64L162 92L146 96L140 76V106H80V76L74 96L58 92L66 64L84 44Z" fill={accent} />
          <path d="M98 44L110 62L122 44" fill="#FFFFFF" fillOpacity="0.4" />
          {/* Wide flowing palazzo trousers */}
          <path d="M80 112H140L154 176H116L110 132L104 176H66L80 112Z" fill={accent} fillOpacity="0.82" />
          <rect x="80" y="110" width="60" height="7" rx="3" fill="#FFFFFF" fillOpacity="0.5" />
          <path d="M72 166H104M116 166H148" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.5" />
        </g>
      );
    case 'saree':
      return (
        <g>
          {/* Draped pleated saree */}
          <path d="M82 48H134L126 88H90L82 48Z" fill={accent} fillOpacity="0.85" />
          {/* Diagonal pallu */}
          <path d="M78 46L142 46L164 148L130 156L92 84Z" fill={accent} />
          <path d="M82 88H138L148 176H72L82 88Z" fill={accent} fillOpacity="0.9" />
          {/* Pleat lines */}
          <path d="M94 94L88 174M106 94V175M118 94L124 174" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.8" />
          {/* Zari border */}
          <rect x="72" y="164" width="76" height="8" fill="#F2D794" fillOpacity="0.85" />
          <path d="M134 150L164 144L166 154L136 160Z" fill="#F2D794" />
        </g>
      );
    case 'oversized_shirt':
      return (
        <g>
          <path d="M76 50H144L172 78L154 114L142 100V164H78V100L66 114L48 78L76 50Z" fill={accent} />
          <path d="M88 50L110 68L132 50" fill="#FFFFFF" fillOpacity="0.32" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="110" y1="68" x2="110" y2="164" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" />
          <rect x="120" y="92" width="16" height="18" rx="3" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.8" fill="none" />
          <circle cx="110" cy="84" r="2" fill="#FFFFFF" />
          <circle cx="110" cy="102" r="2" fill="#FFFFFF" />
          <circle cx="110" cy="120" r="2" fill="#FFFFFF" />
        </g>
      );
    case 'denim':
      return (
        <g>
          <path d="M72 44H148L158 176H118L110 100L102 176H62L72 44Z" fill={accent} />
          <rect x="72" y="44" width="76" height="12" rx="3" fill="#1F1930" fillOpacity="0.22" />
          <line x1="110" y1="56" x2="110" y2="96" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2" />
          <path d="M78 66C88 66 94 74 96 86M142 66C132 66 126 74 124 86" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" fill="none" />
          <circle cx="110" cy="50" r="3" fill="#E8C97E" />
          <rect x="72" y="162" width="32" height="5" fill="#FFFFFF" fillOpacity="0.25" />
          <rect x="116" y="162" width="32" height="5" fill="#FFFFFF" fillOpacity="0.25" />
        </g>
      );
    case 'dress':
      return (
        <g>
          <path d="M90 48L94 82H126L130 48L120 48L110 66L100 48Z" fill={accent} />
          <path d="M88 82H132L158 172C128 180 92 180 62 172L88 82Z" fill={accent} fillOpacity="0.92" />
          <path d="M86 82H134" stroke="#FFFFFF" strokeWidth="4" strokeOpacity="0.55" />
          <path d="M100 84L90 174M120 84L130 174" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" />
        </g>
      );
    case 'casual_top':
      return (
        <g>
          <path d="M78 58L94 48C100 58 120 58 126 48L142 58L164 82L148 102L138 92V146H82V92L72 102L56 82L78 58Z" fill={accent} />
          <path d="M94 48C100 62 120 62 126 48" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.5" fill="none" />
          <rect x="82" y="136" width="56" height="10" rx="2" fill="#FFFFFF" fillOpacity="0.22" />
        </g>
      );
    case 'jacket':
    case 'blazer':
      return (
        <g>
          <path d="M78 46H142L168 74L154 128L138 122V168H82V122L66 128L52 74L78 46Z" fill={accent} />
          <path d="M92 46L110 88L128 46" fill="#FFFFFF" fillOpacity="0.24" />
          <path d="M92 46L98 84L110 88L122 84L128 46" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="110" y1="88" x2="110" y2="168" stroke="#1E1733" strokeOpacity="0.3" strokeWidth="2.5" />
          <circle cx="102" cy="116" r="3" fill="#2A203E" />
          <circle cx="102" cy="134" r="3" fill="#2A203E" />
          <rect x="86" y="132" width="16" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.45" />
          <rect x="118" y="132" width="16" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.45" />
        </g>
      );
    case 'hoodie':
      return (
        <g>
          <path d="M84 44C90 32 130 32 136 44L148 56L172 88L154 124L140 104V164H80V104L66 124L48 88L72 56L84 44Z" fill={accent} />
          <path d="M86 52C98 66 122 66 134 52" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="3" fill="none" />
          <line x1="102" y1="62" x2="102" y2="88" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="118" y1="62" x2="118" y2="88" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M86 126H134L140 150H80Z" fill="#1E1733" fillOpacity="0.18" />
        </g>
      );
    case 'coord_western':
      return (
        <g>
          <path d="M78 46H142L160 68L148 90L138 80V104H82V80L72 90L60 68L78 46Z" fill={accent} />
          <path d="M82 112H138L146 172H115L110 130L105 172H74L82 112Z" fill={accent} fillOpacity="0.88" />
          <rect x="82" y="109" width="56" height="6" rx="2" fill="#FFFFFF" fillOpacity="0.55" />
        </g>
      );
    case 'handbag':
      return (
        <g>
          <path d="M86 86V68C86 50 134 50 134 68V86" stroke="#D5B26B" strokeWidth="6" fill="none" />
          <rect x="54" y="84" width="112" height="84" rx="16" fill={accent} />
          <path d="M54 100C54 90 64 84 74 84H146C156 84 166 90 166 100V122L110 136L54 122V100Z" fill="#1E1733" fillOpacity="0.14" />
          <rect x="100" y="122" width="20" height="20" rx="5" fill="#E8C97E" stroke="#FFFFFF" strokeWidth="1.5" />
        </g>
      );
    case 'sneakers':
      return (
        <g transform="rotate(-10 110 120)">
          <path d="M40 138H182C184 150 176 158 164 158H48C38 158 36 146 40 138Z" fill="#F8F7FC" stroke={accent} strokeWidth="2" />
          <path d="M46 138L58 92L92 108L124 88L164 114L178 138Z" fill={accent} fillOpacity="0.92" />
          <path d="M82 114L114 98M92 120L122 106M102 126L130 114" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'accessory':
      return (
        <g>
          <circle cx="110" cy="112" r="46" stroke="#E2C37C" strokeWidth="8" fill="none" />
          <circle cx="110" cy="112" r="34" stroke={accent} strokeWidth="3" fill={accent} fillOpacity="0.2" />
          <rect x="100" y="54" width="20" height="18" rx="4" fill="#E2C37C" />
          <circle cx="110" cy="112" r="14" fill="#FFFFFF" fillOpacity="0.7" />
        </g>
      );
    default:
      return (
        <g>
          <rect x="68" y="60" width="84" height="106" rx="18" fill={accent} />
          <circle cx="110" cy="113" r="22" fill="#FFFFFF" fillOpacity="0.28" />
        </g>
      );
  }
}
