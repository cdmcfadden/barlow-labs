/**
 * Header illustration: an F3 workout in the gloom, dressed for Christmas.
 * Cascades at first light, a shovel flag with a wreath, a kettlebell in a
 * Santa hat and a cinder-block "coupon" wrapped as a gift.
 */
const lights = [
  [40, 262, "#f87171"], [96, 284, "#fbbf24"], [158, 297, "#34d399"], [222, 303, "#f87171"],
  [288, 301, "#fbbf24"], [352, 292, "#34d399"], [414, 276, "#f87171"], [470, 258, "#fbbf24"],
] as const;

const flakes = [
  [60, 60, 2], [130, 120, 1.5], [210, 40, 2.2], [300, 150, 1.6], [370, 70, 2], [455, 30, 1.5],
  [520, 130, 2.2], [600, 60, 1.6], [680, 110, 2], [750, 40, 1.8], [820, 150, 1.5], [880, 80, 2.2],
  [95, 200, 1.6], [560, 220, 1.5], [720, 210, 2], [860, 230, 1.6], [250, 210, 1.5], [430, 180, 1.8],
] as const;

function Pine({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-5" y="0" width="10" height="22" fill="#3b2a1e" />
      <path d="M0-150 34-98H18L46-52H24L58 0H-58L-24-52H-46L-18-98H-34Z" fill="#14532d" />
      <path d="M0-150 14-128Q4-132 0-124Q-6-132-14-128Z" fill="#f8fafc" />
      <path d="M-18-98H18L10-90Q0-96-10-90Z M-24-52H24L14-44Q0-50-14-44Z" fill="#f8fafc" opacity="0.85" />
    </g>
  );
}

export function HeroArt() {
  return (
    <svg viewBox="0 0 960 420" role="img" aria-labelledby="hero-art-title" className="block h-auto w-full">
      <title id="hero-art-title">
        Snowy Cascades at dawn with a shovel flag wearing a wreath, a kettlebell in a Santa hat, a gift-wrapped cinder
        block and pine trees strung with Christmas lights
      </title>
      <defs>
        <linearGradient id="hj-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1224" />
          <stop offset="0.6" stopColor="#1e2a4a" />
          <stop offset="0.86" stopColor="#b45a3c" />
          <stop offset="1" stopColor="#f5ad3d" />
        </linearGradient>
        <linearGradient id="hj-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1f5f9" />
          <stop offset="1" stopColor="#b6c4d6" />
        </linearGradient>
      </defs>

      <rect width="960" height="420" fill="url(#hj-sky)" />
      {flakes.map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#fff" opacity="0.8" />
      ))}

      {/* The Cascades */}
      <path d="M0 330 110 210 190 280 300 150 400 270 470 215 560 300 660 170 770 290 850 230 960 310V420H0Z" fill="#1b2540" />
      <path d="M300 150 262 197 286 189 300 207 316 187 338 196Z M660 170 626 211 648 204 662 221 676 202 696 213Z M110 210 86 236 104 232 112 244 124 231 136 238Z M850 230 828 252 846 249 852 259 862 249 874 255Z" fill="#e2e8f0" />
      <path d="M0 360 150 300 290 345 440 290 600 350 760 305 960 350V420H0Z" fill="#131b30" />

      {/* Pines strung with lights */}
      <Pine x={40} y={372} s={1.05} />
      <Pine x={470} y={366} s={0.9} />
      <Pine x={905} y={372} s={1.1} />
      <Pine x={800} y={362} s={0.7} />
      <path d="M40 262Q255 345 470 258" fill="none" stroke="#0b1224" strokeWidth="2" />
      {lights.map(([cx, cy, fill]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy + 5} r="11" fill={fill} opacity="0.22" />
          <circle cx={cx} cy={cy + 5} r="5" fill={fill} />
        </g>
      ))}

      {/* Snowy field */}
      <path d="M0 372Q240 346 480 366T960 360V420H0Z" fill="url(#hj-snow)" />

      {/* Shovel flag with a wreath */}
      <g transform="translate(250 0)">
        <rect x="-3" y="150" width="6" height="200" rx="3" fill="#8b5a2b" />
        <path d="M-15 340H15V366Q15 384 0 390Q-15 384-15 366Z" fill="#64748b" />
        <path d="M3 156 96 164Q86 186 96 208L3 216Z" fill="#111827" stroke="#f8fafc" strokeWidth="2" />
        <text x="46" y="197" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="30" fill="#f8fafc">
          F3
        </text>
        <circle cx="0" cy="252" r="20" fill="none" stroke="#166534" strokeWidth="11" />
        <circle cx="0" cy="252" r="20" fill="none" stroke="#22c55e" strokeWidth="3" strokeDasharray="3 7" />
        <path d="M0 268-13 282-4 279 0 290 4 279 13 282Z" fill="#dc2626" />
        <circle cx="0" cy="270" r="4.5" fill="#ef4444" />
      </g>

      {/* Kettlebell in a Santa hat */}
      <g transform="translate(610 0)">
        <ellipse cx="0" cy="386" rx="58" ry="7" fill="#94a3b8" opacity="0.5" />
        <path d="M-26 318Q-34 262 0 262Q34 262 26 318" fill="none" stroke="#111827" strokeWidth="13" strokeLinecap="round" />
        <circle cx="0" cy="340" r="46" fill="#1f2937" />
        <path d="M-30 318Q-14 300 8 300" fill="none" stroke="#4b5563" strokeWidth="5" strokeLinecap="round" />
        <text x="0" y="356" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="24" fill="#e5e7eb">
          35
        </text>
        <path d="M-32 266Q-6 204 44 236Q22 238 30 270Z" fill="#dc2626" />
        <rect x="-38" y="258" width="76" height="16" rx="8" fill="#f8fafc" />
        <circle cx="46" cy="238" r="10" fill="#f8fafc" />
      </g>

      {/* Cinder-block coupon wrapped as a gift */}
      <g transform="translate(370 318)">
        <ellipse cx="60" cy="68" rx="74" ry="6" fill="#94a3b8" opacity="0.5" />
        <rect width="120" height="66" rx="4" fill="#9ca3af" />
        <rect x="12" y="12" width="40" height="42" rx="4" fill="#4b5563" />
        <rect x="68" y="12" width="40" height="42" rx="4" fill="#4b5563" />
        <rect x="53" width="14" height="66" fill="#dc2626" />
        <path d="M60 0Q34-30 26-10Q24 4 60 0Q96 4 94-10Q86-30 60 0Z" fill="#ef4444" />
        <circle cx="60" cy="0" r="6" fill="#b91c1c" />
      </g>
    </svg>
  );
}
