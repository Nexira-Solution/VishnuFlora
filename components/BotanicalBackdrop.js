'use client';

/**
 * Lightweight SVG + CSS animated botanical background layers with distinct flower, foliage, and grass themes.
 * Always positioned strictly behind page content (z-0, pointer-events-none) and honors prefers-reduced-motion.
 */

const THEMES = {
  bulk: {
    flowerLeft: { shape: 'cosmos', petal: '#D6336C', inner: '#F28BA8', center: '#E7B83F', opacity: 0.18 },
    flowerRight: { shape: 'blossom', petal: '#FF8A65', inner: '#FFB86C', center: '#E7B83F', opacity: 0.18 },
    flowerBottom: null,
    leaf: { shape: 'oval', color: '#2E8B57', opacity: 0.15 },
    grass: { style: 'meadow', primary: '#2E8B57', secondary: '#4BA473', opacity: 0.2 },
    petals: ['#F28BA8', '#FFB86C', '#DCA5E8', '#F28BA8'],
  },
  home: {
    flowerLeft: { shape: 'blossom', petal: '#F28BA8', inner: '#FAD1DE', center: '#FFB627', opacity: 0.13 },
    flowerRight: { shape: 'daisy', petal: '#A78BFA', inner: '#DDD6FE', center: '#FFB627', opacity: 0.13 },
    flowerBottom: { shape: 'cosmos', petal: '#FF8A65', inner: '#FFD1BF', center: '#FFB627', opacity: 0.12 },
    leaf: { shape: 'branch', color: '#2E8B57', opacity: 0.12 },
    grass: { style: 'meadow', primary: '#2E8B57', secondary: '#5FA87D', opacity: 0.14 },
    petals: ['#FAD1DE', '#FFB86C', '#DDD6FE', '#A8E6CF'],
  },
  collections: {
    flowerLeft: { shape: 'sunflower', petal: '#FFB627', inner: '#FFE082', center: '#8A4F1D', opacity: 0.16 },
    flowerRight: { shape: 'daisy', petal: '#FF8A65', inner: '#FFD1B3', center: '#FFB627', opacity: 0.15 },
    flowerBottom: { shape: 'cosmos', petal: '#F59E0B', inner: '#FDE68A', center: '#6B4226', opacity: 0.12 },
    leaf: { shape: 'branch', color: '#3E7B47', opacity: 0.13 },
    grass: { style: 'tall', primary: '#3E7B47', secondary: '#73A942', opacity: 0.16 },
    petals: ['#FFE082', '#FFB86C', '#FDE68A', '#FF8A65'],
  },
  bouquets: {
    flowerLeft: { shape: 'peony', petal: '#F28BA8', inner: '#FAD1DE', center: '#E7B83F', opacity: 0.16 },
    flowerRight: { shape: 'blossom', petal: '#D6336C', inner: '#F8B4C9', center: '#FFE082', opacity: 0.15 },
    flowerBottom: { shape: 'peony', petal: '#F3A1B5', inner: '#FFEEF3', center: '#E7B83F', opacity: 0.12 },
    leaf: { shape: 'fern', color: '#3D8B68', opacity: 0.13 },
    grass: { style: 'fern', primary: '#3D8B68', secondary: '#74B49B', opacity: 0.16 },
    petals: ['#FAD1DE', '#F28BA8', '#FBCFE8', '#A8E6CF'],
  },
  combos: {
    flowerLeft: { shape: 'lotus', petal: '#9F7AEA', inner: '#DDD6FE', center: '#FBBF24', opacity: 0.15 },
    flowerRight: { shape: 'lavender', petal: '#8B5CF6', inner: '#C4B5FD', center: '#E7B83F', opacity: 0.15 },
    flowerBottom: { shape: 'lotus', petal: '#C7A7E8', inner: '#EDE9FE', center: '#FBBF24', opacity: 0.12 },
    leaf: { shape: 'pointed', color: '#348263', opacity: 0.13 },
    grass: { style: 'reed', primary: '#348263', secondary: '#6AB294', opacity: 0.16 },
    petals: ['#DDD6FE', '#C7A7E8', '#F28BA8', '#A7F3D0'],
  },
  'gift-hampers': {
    flowerLeft: { shape: 'tulip', petal: '#FF7A6B', inner: '#FFB4AA', center: '#E7B83F', opacity: 0.16 },
    flowerRight: { shape: 'daisy', petal: '#E7B83F', inner: '#FEF08A', center: '#D6336C', opacity: 0.15 },
    flowerBottom: { shape: 'tulip', petal: '#F472B6', inner: '#FBCFE8', center: '#E7B83F', opacity: 0.12 },
    leaf: { shape: 'oval', color: '#246B48', opacity: 0.13 },
    grass: { style: 'tufted', primary: '#2E8B57', secondary: '#7BB661', opacity: 0.16 },
    petals: ['#FFB4AA', '#FDE68A', '#F9A8D4', '#A8E6CF'],
  },
  category: {
    flowerLeft: { shape: 'hibiscus', petal: '#C83269', inner: '#F48FB1', center: '#FFB627', opacity: 0.15 },
    flowerRight: { shape: 'orchid', petal: '#7C6CE6', inner: '#C7C1FA', center: '#FFB627', opacity: 0.15 },
    flowerBottom: { shape: 'hibiscus', petal: '#EC4899', inner: '#F9A8D4', center: '#FBBF24', opacity: 0.12 },
    leaf: { shape: 'fern', color: '#2A7B52', opacity: 0.13 },
    grass: { style: 'wild', primary: '#2A7B52', secondary: '#5FA87D', opacity: 0.16 },
    petals: ['#F48FB1', '#C7C1FA', '#FDE68A', '#A7F3D0'],
  },
  discounts: {
    flowerLeft: { shape: 'daisy', petal: '#F59E0B', inner: '#FDE68A', center: '#B45309', opacity: 0.16 },
    flowerRight: { shape: 'cosmos', petal: '#D6336C', inner: '#F9A8D4', center: '#FFB627', opacity: 0.15 },
    flowerBottom: { shape: 'sunflower', petal: '#FFB627', inner: '#FEF08A', center: '#8A4F1D', opacity: 0.12 },
    leaf: { shape: 'pointed', color: '#348259', opacity: 0.13 },
    grass: { style: 'tall', primary: '#348259', secondary: '#65B383', opacity: 0.16 },
    petals: ['#FDE68A', '#F9A8D4', '#FFB86C', '#A8E6CF'],
  },
  product: {
    flowerLeft: { shape: 'jasmine', petal: '#F3A1B5', inner: '#FFEEF3', center: '#E7B83F', opacity: 0.12 },
    flowerRight: { shape: 'peony', petal: '#E7B83F', inner: '#FEF3C7', center: '#D6336C', opacity: 0.11 },
    flowerBottom: null,
    leaf: { shape: 'branch', color: '#4B8C67', opacity: 0.1 },
    grass: { style: 'fern', primary: '#4B8C67', secondary: '#80B897', opacity: 0.12 },
    petals: ['#FAD1DE', '#FDE68A', '#DDD6FE'],
  },
  cart: {
    flowerLeft: { shape: 'lily', petal: '#B8A1FF', inner: '#E9E2FF', center: '#FFB627', opacity: 0.14 },
    flowerRight: { shape: 'tulip', petal: '#FF9A9E', inner: '#FFD1D4', center: '#E7B83F', opacity: 0.14 },
    flowerBottom: null,
    leaf: { shape: 'oval', color: '#468966', opacity: 0.12 },
    grass: { style: 'tufted', primary: '#468966', secondary: '#77B293', opacity: 0.14 },
    petals: ['#E9E2FF', '#FFD1D4', '#A7F3D0'],
  },
  wishlist: {
    flowerLeft: { shape: 'dahlia', petal: '#FF8A65', inner: '#FFD4C4', center: '#E7B83F', opacity: 0.15 },
    flowerRight: { shape: 'orchid', petal: '#D6336C', inner: '#F8B4C9', center: '#FFB627', opacity: 0.14 },
    flowerBottom: null,
    leaf: { shape: 'fern', color: '#3B856E', opacity: 0.12 },
    grass: { style: 'wild', primary: '#3B856E', secondary: '#6EB09C', opacity: 0.15 },
    petals: ['#FFD4C4', '#F8B4C9', '#DDD6FE', '#A7F3D0'],
  },
};

function FlowerSvg({ spec, className }) {
  if (!spec) return null;
  const { shape, petal, inner, center, opacity } = spec;

  return (
    <svg viewBox="0 0 160 160" style={{ opacity }} className={className}>
      <g transform="translate(80,80)">
        {shape === 'sunflower' && (
          <>
            {Array.from({ length: 12 }).map((_, i) => (
              <ellipse
                key={`o-${i}`}
                rx="10"
                ry="42"
                fill={petal}
                transform={`rotate(${i * 30}) translate(0,-30)`}
              />
            ))}
            {Array.from({ length: 12 }).map((_, i) => (
              <ellipse
                key={`i-${i}`}
                rx="7"
                ry="30"
                fill={inner}
                transform={`rotate(${i * 30 + 15}) translate(0,-24)`}
              />
            ))}
            <circle r="20" fill={center} />
          </>
        )}

        {(shape === 'cosmos' || shape === 'blossom') && (
          <>
            {Array.from({ length: shape === 'cosmos' ? 6 : 5 }).map((_, i) => {
              const deg = i * (360 / (shape === 'cosmos' ? 6 : 5));
              return (
                <g key={i} transform={`rotate(${deg})`}>
                  <ellipse rx="19" ry="38" fill={petal} transform="translate(0,-30)" />
                  <ellipse rx="11" ry="24" fill={inner} transform="translate(0,-24)" />
                </g>
              );
            })}
            <circle r="13" fill={center} />
          </>
        )}

        {shape === 'peony' && (
          <>
            {Array.from({ length: 8 }).map((_, i) => (
              <ellipse
                key={`p1-${i}`}
                rx="22"
                ry="34"
                fill={petal}
                transform={`rotate(${i * 45}) translate(0,-26)`}
              />
            ))}
            {Array.from({ length: 8 }).map((_, i) => (
              <ellipse
                key={`p2-${i}`}
                rx="15"
                ry="24"
                fill={inner}
                transform={`rotate(${i * 45 + 22.5}) translate(0,-18)`}
              />
            ))}
            <circle r="11" fill={center} />
          </>
        )}

        {shape === 'daisy' && (
          <>
            {Array.from({ length: 10 }).map((_, i) => (
              <ellipse
                key={i}
                rx="11"
                ry="38"
                fill={i % 2 === 0 ? petal : inner}
                transform={`rotate(${i * 36}) translate(0,-30)`}
              />
            ))}
            <circle r="15" fill={center} />
          </>
        )}

        {shape === 'lotus' && (
          <>
            {Array.from({ length: 7 }).map((_, i) => {
              const angle = -75 + i * 25;
              return (
                <path
                  key={i}
                  d="M0,12 C-18,-15 -14,-48 0,-60 C14,-48 18,-15 0,12 Z"
                  fill={i % 2 === 0 ? petal : inner}
                  transform={`rotate(${angle})`}
                />
              );
            })}
            <circle cy="8" r="10" fill={center} />
          </>
        )}

        {shape === 'tulip' && (
          <>
            <path d="M0,44 C-44,32 -42,-28 -18,-48 C-6,-28 0,-8 0,44 Z" fill={petal} />
            <path d="M0,44 C44,32 42,-28 18,-48 C6,-28 0,-8 0,44 Z" fill={petal} />
            <path d="M0,44 C-22,22 -20,-34 0,-56 C20,-34 22,22 0,44 Z" fill={inner} />
            <circle cy="-8" r="6" fill={center} />
          </>
        )}

        {shape === 'hibiscus' && (
          <>
            {Array.from({ length: 5 }).map((_, i) => (
              <path
                key={i}
                d="M0,0 C-26,-16 -32,-56 0,-60 C32,-56 26,-16 0,0 Z"
                fill={petal}
                transform={`rotate(${i * 72})`}
              />
            ))}
            <circle r="14" fill={inner} />
            <line x1="0" y1="0" x2="18" y2="-32" stroke={center} strokeWidth="4" strokeLinecap="round" />
            <circle cx="19" cy="-34" r="5" fill={center} />
          </>
        )}

        {(shape === 'lavender' || shape === 'lily') && (
          <>
            {shape === 'lavender' ? (
              <g>
                <line x1="0" y1="62" x2="0" y2="-52" stroke="#348263" strokeWidth="3" />
                {[-44, -30, -16, -2, 12].map((y, idx) => (
                  <g key={idx}>
                    <ellipse cx="-10" cy={y} rx="8" ry="12" transform={`rotate(-25 -10 ${y})`} fill={petal} />
                    <ellipse cx="10" cy={y + 4} rx="8" ry="12" transform={`rotate(25 10 ${y + 4})`} fill={inner} />
                  </g>
                ))}
              </g>
            ) : (
              <>
                {Array.from({ length: 6 }).map((_, i) => (
                  <path
                    key={i}
                    d="M0,0 C-14,-20 -16,-48 0,-62 C16,-48 14,-20 0,0 Z"
                    fill={i % 2 === 0 ? petal : inner}
                    transform={`rotate(${i * 60})`}
                  />
                ))}
                <circle r="10" fill={center} />
              </>
            )}
          </>
        )}

        {(shape === 'orchid' || shape === 'jasmine' || shape === 'dahlia') && (
          <>
            {shape === 'dahlia' ? (
              <>
                {Array.from({ length: 14 }).map((_, i) => (
                  <ellipse
                    key={i}
                    rx="9"
                    ry="38"
                    fill={i % 2 === 0 ? petal : inner}
                    transform={`rotate(${i * (360 / 14)}) translate(0,-28)`}
                  />
                ))}
                <circle r="14" fill={center} />
              </>
            ) : (
              <>
                {Array.from({ length: shape === 'jasmine' ? 7 : 5 }).map((_, i) => {
                  const count = shape === 'jasmine' ? 7 : 5;
                  return (
                    <path
                      key={i}
                      d="M0,0 C-16,-18 -20,-48 0,-56 C20,-48 16,-18 0,0 Z"
                      fill={i % 2 === 0 ? petal : inner}
                      transform={`rotate(${i * (360 / count)})`}
                    />
                  );
                })}
                <circle r="11" fill={center} />
              </>
            )}
          </>
        )}
      </g>
    </svg>
  );
}

function LeafSprig({ leaf, mirror = false, className }) {
  const { shape, color, opacity } = leaf;
  return (
    <svg
      viewBox="0 0 120 220"
      style={{ opacity }}
      className={`${className} ${mirror ? '-scale-x-100' : ''}`}
    >
      <path d="M22 204 C28 136, 48 80, 96 18" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" />
      {shape === 'fern' ? (
        [44, 68, 92, 118, 144, 170].map((y, idx) => (
          <g key={idx}>
            <ellipse
              cx={92 - idx * 10}
              cy={y}
              rx={16 - idx * 1.2}
              ry="5"
              transform={`rotate(${-24 + idx * 2} ${92 - idx * 10} ${y})`}
              fill={color}
            />
            <ellipse
              cx={72 - idx * 9}
              cy={y + 8}
              rx={13 - idx}
              ry="4.5"
              transform={`rotate(${32 - idx * 2} ${72 - idx * 9} ${y + 8})`}
              fill={color}
            />
          </g>
        ))
      ) : shape === 'pointed' ? (
        [52, 86, 122, 158].map((y, idx) => {
          const x = 82 - idx * 13;
          return (
            <path
              key={idx}
              d={`M${x - 16} ${y + 12} Q ${x + 4} ${y - 16} ${x + 24} ${y - 6} Q ${x + 2} ${y + 16} ${x - 16} ${y + 12} Z`}
              fill={color}
            />
          );
        })
      ) : (
        [50, 88, 128, 166].map((y, idx) => {
          const x = 82 - idx * 13;
          return (
            <ellipse
              key={idx}
              cx={x}
              cy={y}
              rx={17 - idx}
              ry={7.5}
              transform={`rotate(${-28 + idx * 4} ${x} ${y})`}
              fill={color}
            />
          );
        })
      )}
    </svg>
  );
}

function GrassBorder({ grass }) {
  const { style, primary, secondary, opacity } = grass;
  const backPath =
    style === 'tall'
      ? 'M0 120 L0 88 Q24 22 48 94 Q72 16 96 90 Q125 28 152 96 Q184 18 214 90 Q245 30 276 94 Q312 15 342 92 Q378 32 406 96 Q444 18 475 90 Q512 28 542 96 Q578 16 610 92 Q648 30 680 96 Q718 14 750 90 Q788 30 820 94 Q856 18 888 92 Q926 28 958 96 Q994 14 1026 90 Q1064 30 1096 94 Q1132 18 1164 92 Q1202 28 1236 96 Q1272 16 1304 90 Q1340 30 1372 94 Q1408 22 1440 88 L1440 120 Z'
      : style === 'reed'
      ? 'M0 120 L0 94 Q28 38 46 98 Q68 20 88 100 Q118 44 144 96 Q178 18 198 102 Q232 42 260 98 Q296 22 318 100 Q352 46 382 96 Q416 18 440 102 Q474 44 504 98 Q540 20 564 100 Q598 46 628 96 Q664 18 688 102 Q724 42 752 98 Q788 22 812 100 Q846 46 876 96 Q912 18 936 102 Q972 42 1002 98 Q1038 22 1062 100 Q1096 46 1126 96 Q1162 18 1186 102 Q1222 42 1252 98 Q1288 20 1312 100 Q1348 44 1378 96 Q1410 26 1440 92 L1440 120 Z'
      : style === 'fern' || style === 'tufted'
      ? 'M0 120 L0 96 C25 65, 42 65, 58 98 C75 56, 98 56, 118 98 C142 62, 165 62, 186 98 C210 52, 232 52, 255 98 C280 62, 304 62, 326 98 C352 54, 376 54, 398 98 C424 62, 448 62, 470 98 C496 52, 520 52, 544 98 C570 62, 594 62, 616 98 C642 54, 666 54, 690 98 C716 62, 740 62, 764 98 C790 52, 814 52, 838 98 C864 62, 888 62, 912 98 C938 54, 962 54, 986 98 C1012 62, 1036 62, 1060 98 C1086 52, 1110 52, 1134 98 C1160 62, 1184 62, 1208 98 C1234 54, 1258 54, 1282 98 C1308 62, 1332 62, 1356 98 C1382 58, 1412 62, 1440 94 L1440 120 Z'
      : 'M0 120 L0 95 Q35 45 55 100 Q78 30 98 98 Q125 50 148 102 Q180 25 205 98 Q240 55 268 100 Q305 32 332 96 Q368 48 395 102 Q435 28 465 98 Q505 55 535 100 Q575 35 602 98 Q640 52 670 102 Q710 28 738 96 Q775 50 805 100 Q845 32 872 98 Q912 52 940 100 Q980 25 1010 98 Q1050 50 1078 102 Q1115 35 1145 96 Q1182 48 1212 100 Q1252 30 1280 98 Q1318 52 1348 100 Q1388 35 1418 96 L1440 96 L1440 120 Z';

  return (
    <svg
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      style={{ opacity }}
      className="animate-grass-sway motion-reduce:animate-none absolute bottom-0 left-0 h-16 w-full sm:h-24"
    >
      <path d={backPath} fill={secondary} opacity="0.55" transform="translate(-14, 4)" />
      <path d={backPath} fill={primary} />
    </svg>
  );
}

export default function BotanicalBackdrop({ variant = 'bulk' }) {
  const theme = THEMES[variant] || THEMES.bulk;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {/* Top-Left Botanical Flower */}
      <FlowerSvg
        spec={theme.flowerLeft}
        className="animate-flower-float motion-reduce:animate-none absolute -left-8 -top-8 h-36 w-36 sm:-left-6 sm:-top-6 sm:h-44 sm:w-44 lg:h-52 lg:w-52"
      />

      {/* Top-Right Secondary Botanical Flower */}
      <FlowerSvg
        spec={theme.flowerRight}
        className="animate-flower-float motion-reduce:animate-none hidden sm:block absolute -right-6 top-6 h-36 w-36 lg:h-48 lg:w-48 [animation-delay:-5s]"
      />

      {/* Mid/Bottom Subtle Side Flower Accent */}
      {theme.flowerBottom && (
        <FlowerSvg
          spec={theme.flowerBottom}
          className="animate-flower-float motion-reduce:animate-none hidden lg:block absolute -left-8 bottom-24 h-40 w-40 [animation-delay:-8s]"
        />
      )}

      {/* Outer Foliage & Botanical Leaves (kept on outer margins away from text) */}
      <LeafSprig
        leaf={theme.leaf}
        className="animate-leaf-breeze motion-reduce:animate-none hidden sm:block absolute -left-2 top-[34%] h-40 w-24 lg:left-2"
      />
      <LeafSprig
        leaf={theme.leaf}
        mirror
        className="animate-leaf-breeze motion-reduce:animate-none hidden md:block absolute -right-2 top-[28%] h-44 w-24 lg:right-2 [animation-delay:-3.5s]"
      />

      {/* Gentle Floating Petals (low density, reduced on mobile, hidden when reduced-motion enabled) */}
      {theme.petals.map((color, idx) => (
        <span
          key={idx}
          style={{
            left: `${12 + idx * 23}%`,
            animationDelay: `${idx * -2.6}s`,
            backgroundColor: color,
          }}
          className={`animate-petal-soft motion-reduce:hidden absolute -top-6 h-3.5 w-2.5 rounded-[70%_0_70%_0] opacity-20 ${
            idx % 2 === 0 ? 'block' : 'hidden sm:block'
          }`}
        />
      ))}

      {/* Soft Layered Botanical Grass along bottom edge */}
      <GrassBorder grass={theme.grass} />
    </div>
  );
}
