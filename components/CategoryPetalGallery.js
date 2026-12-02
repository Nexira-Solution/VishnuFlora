// 'use client';

// import { useEffect, useMemo, useRef, useState } from 'react';
// import Link from 'next/link';
// import {
//   Award,
//   Briefcase,
//   Cake,
//   Flower,
//   Flower2,
//   Gem,
//   Gift,
//   Heart,
//   Sprout,
//   Sun,
// } from 'lucide-react';

// function pickCategoryIcon(name = '', slug = '') {
//   const s = `${name} ${slug}`.toLowerCase();
//   if (s.includes('sunflower')) return Sun;
//   if (s.includes('lily') || s.includes('lilies')) return Flower;
//   if (s.includes('hamper') || s.includes('gift box') || s.includes('flower box')) return Gift;
//   if (s.includes('love') || s.includes('romance') || s.includes('anniversary')) return Heart;
//   if (s.includes('wedding') || s.includes('garland')) return Gem;
//   if (s.includes('birthday')) return Cake;
//   if (s.includes('congratulation')) return Award;
//   if (s.includes('corporate')) return Briefcase;
//   if (s.includes('wholesale')) return Sprout;
//   return Flower2;
// }

// // Deterministic organic permutation so SSR & client match identically while avoiding rigid catalog order
// function organicBalanceOrder(items) {
//   if (items.length <= 2) return items;
//   const result = new Array(items.length);
//   const visited = new Set();
//   // Spread neighbors cleanly via golden-ratio stride modular sweep
//   let idx = 0;
//   for (let i = 0; i < items.length; i++) {
//     let probe = (i * 5 + 3) % items.length;
//     while (visited.has(probe)) {
//       probe = (probe + 1) % items.length;
//     }
//     visited.add(probe);
//     result[idx++] = items[probe];
//   }
//   return result;
// }

// function chunkByPattern(items, pattern) {
//   const rows = [];
//   let cursor = 0;
//   let step = 0;
//   while (cursor < items.length) {
//     const size = pattern[step % pattern.length];
//     const remaining = items.length - cursor;
//     // Avoid a lone 1-tile row at the end when at least 3 tiles remain
//     if (remaining === size + 1 && size >= 3) {
//       rows.push(items.slice(cursor, cursor + size - 1));
//       cursor += size - 1;
//     } else {
//       rows.push(items.slice(cursor, cursor + size));
//       cursor += size;
//     }
//     step += 1;
//   }
//   return rows;
// }

// function useViewportTier() {
//   const [tier, setTier] = useState('desktop');

//   useEffect(() => {
//     const resolve = () => {
//       const w = window.innerWidth;
//       if (w < 460) setTier('mobile-narrow');
//       else if (w < 640) setTier('mobile-wide');
//       else if (w < 1024) setTier('tablet');
//       else if (w < 1280) setTier('desktop-compact');
//       else setTier('desktop');
//     };
//     resolve();
//     window.addEventListener('resize', resolve, { passive: true });
//     return () => window.removeEventListener('resize', resolve);
//   }, []);

//   return tier;
// }

// const HEX_CLIP = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

// export default function CategoryPetalGallery({ initialCategories = [] }) {
//   const [categories, setCategories] = useState(initialCategories);
//   const [revealed, setRevealed] = useState(false);
//   const sectionRef = useRef(null);
//   const tier = useViewportTier();

//   // Keep synced with backend categories managed in Admin
//   useEffect(() => {
//     const controller = new AbortController();
//     fetch('/api/categories', { signal: controller.signal })
//       .then((r) => (r.ok ? r.json() : null))
//       .then((data) => {
//         const list = Array.isArray(data?.topLevel)
//           ? data.topLevel
//           : Array.isArray(data?.categories)
//           ? data.categories.filter((c) => !c.parent)
//           : null;
//         if (list && list.length > 0) {
//           setCategories(list);
//         }
//       })
//       .catch(() => {});

//     return () => controller.abort();
//   }, []);

//   // Subtle initial staggered reveal (honors reduced motion)
//   useEffect(() => {
//     const el = sectionRef.current;
//     if (!el) return;
//     if (
//       typeof IntersectionObserver === 'undefined' ||
//       window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
//     ) {
//       setRevealed(true);
//       return;
//     }
//     const io = new IntersectionObserver(
//       ([entry]) => {
//         if (entry.isIntersecting) {
//           setRevealed(true);
//           io.disconnect();
//         }
//       },
//       { threshold: 0.08 }
//     );
//     io.observe(el);
//     return () => io.disconnect();
//   }, []);

//   const orderedCategories = useMemo(
//     () => organicBalanceOrder(categories),
//     [categories]
//   );

//   // Choose staggered row pattern matched to current viewport width
//   const rows = useMemo(() => {
//     if (!orderedCategories.length) return [];
//     const total = orderedCategories.length;

//     if (tier === 'mobile-narrow') {
//       // Interlocking 2-column alternating zipper (fits inside 360px with zero horizontal overflow)
//       return chunkByPattern(orderedCategories, [2, 2]);
//     }
//     if (tier === 'mobile-wide') {
//       return chunkByPattern(orderedCategories, [2, 3]);
//     }
//     if (tier === 'tablet') {
//       return chunkByPattern(orderedCategories, [3, 4]);
//     }
//     if (tier === 'desktop-compact') {
//       return chunkByPattern(orderedCategories, [4, 5]);
//     }
//     // Wide desktop: balanced organic cluster (e.g., 15 items -> [5, 6, 4], 12 -> [5, 4, 3])
//     if (total === 15) return chunkByPattern(orderedCategories, [5, 6, 4]);
//     if (total === 12) return chunkByPattern(orderedCategories, [5, 4, 3]);
//     return chunkByPattern(orderedCategories, [5, 6]);
//   }, [orderedCategories, tier]);

//   if (!categories.length) return null;

//   const isNarrowMobile = tier === 'mobile-narrow';
//   let globalIndex = 0;

//   return (
//     <div
//       ref={sectionRef}
//       className="mx-auto flex w-full flex-col items-center justify-center overflow-visible py-2 sm:py-4"
//     >
//       {rows.map((rowItems, rowIdx) => {
//         const isShiftedRow = isNarrowMobile ? rowIdx % 2 === 1 : false;
//         const isFirstRow = rowIdx === 0;

//         // Equal-count rows get an alternating half-tile shift; alternating-count rows naturally center with a half-tile stagger
//         const equalAsPrev =
//           rowIdx > 0 && rowItems.length === rows[rowIdx - 1].length;
//         const shiftClass = isNarrowMobile
//           ? isShiftedRow
//             ? 'translate-x-[24px]'
//             : '-translate-x-[24px]'
//           : equalAsPrev && rowIdx % 2 === 1
//           ? 'translate-x-[66px] sm:translate-x-[84px] lg:translate-x-[106px]'
//           : '';

//         return (
//           <div
//             key={`hex-row-${rowIdx}`}
//             className={`relative z-0 flex items-center justify-center gap-[10px] overflow-visible hover:z-30 focus-within:z-30 sm:gap-[12px] lg:gap-[14px] ${
//               isFirstRow
//                 ? ''
//                 : '-mt-[24px] sm:-mt-[32px] lg:-mt-[42px]'
//             } ${shiftClass}`}
//           >
//             {rowItems.map((item) => {
//               const idx = globalIndex++;
//               const Icon = pickCategoryIcon(item.name, item.slug);
//               const delayMs = Math.min(idx * 80, 960);

//               return (
//                 <Link
//                   key={item._id || item.slug}
//                   href={`/category/${item.slug}`}
//                   style={{
//                     transitionDelay: revealed ? `${delayMs}ms` : '0ms',
//                   }}
//                   className={`group relative z-0 block shrink-0 transition-all duration-700 ease-out hover:z-30 focus:z-30 focus:outline-none motion-reduce:transition-none ${
//                     revealed
//                       ? 'translate-y-0 opacity-100'
//                       : 'translate-y-4 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'
//                   }`}
//                 >
//                   {/* Hover lift + pink/gold silhouette shadow */}
//                   <div
//                     className="relative h-[144px] w-[125px] transition-all duration-[350ms] ease-out group-hover:-translate-y-2 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:scale-100 sm:h-[184px] sm:w-[160px] lg:h-[230px] lg:w-[200px]"
//                     style={{
//                       filter: 'drop-shadow(0 8px 18px rgba(42, 22, 32, 0.08))',
//                     }}
//                   >
//                     {/* Subtle hover pink+gold glow layer */}
//                     <div
//                       aria-hidden="true"
//                       className="pointer-events-none absolute -inset-1 opacity-0 transition-opacity duration-[350ms] ease-out group-hover:opacity-100"
//                       style={{
//                         filter: 'drop-shadow(0 12px 26px rgba(231, 123, 160, 0.35)) drop-shadow(0 4px 12px rgba(216, 182, 92, 0.28))',
//                       }}
//                     >
//                       <div
//                         className="h-full w-full bg-white"
//                         style={{ clipPath: HEX_CLIP, WebkitClipPath: HEX_CLIP }}
//                       />
//                     </div>

//                     {/* White hexagonal surface */}
//                     <div
//                       className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-white px-[10px] pb-[14px] pt-[12px] text-center sm:px-[12px] sm:pb-[18px] sm:pt-[14px] lg:pb-[22px] lg:pt-[18px]"
//                       style={{
//                         clipPath: HEX_CLIP,
//                         WebkitClipPath: HEX_CLIP,
//                       }}
//                     >
//                       {/* Upper flower photography */}
//                       <div className="flex h-[54%] w-[88%] shrink-0 items-center justify-center overflow-hidden sm:h-[58%]">
//                         {item.image ? (
//                           <img
//                             src={item.image}
//                             alt={item.name}
//                             loading="lazy"
//                             decoding="async"
//                             className="h-full w-full max-w-[90%] rounded-lg object-contain object-center transition-transform duration-[350ms] ease-out group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
//                           />
//                         ) : (
//                           <Flower2 size={32} className="text-[#D93675]/40" />
//                         )}
//                       </div>

//                       {/* Minimal floral line icon */}
//                       <div className="-mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#D93675] sm:h-7 sm:w-7">
//                         <Icon className="h-[16px] w-[16px] sm:h-[20px] sm:w-[20px] lg:h-[24px] lg:w-[24px]" strokeWidth={1.6} />
//                       </div>

//                       {/* Dark green serif category title */}
//                       <span className="line-clamp-2 max-w-[82%] font-display text-[11px] font-medium leading-[1.15] text-[#173B22] transition-colors duration-[350ms] group-hover:text-[#D93675] sm:text-[14px] lg:text-[18px] xl:text-[20px]">
//                         {item.name}
//                       </span>
//                     </div>

//                     {/* Crisp 2px golden hexagon outline transitioning to soft rose on hover */}
//                     <svg
//                       viewBox="0 0 200 230"
//                       aria-hidden="true"
//                       className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
//                     >
//                       <polygon
//                         points="100,1.5 198.5,58 198.5,172 100,228.5 1.5,172 1.5,58"
//                         fill="none"
//                         className="stroke-[#D8B65C] transition-colors duration-[350ms] ease-out group-hover:stroke-[#E77BA0]"
//                         strokeWidth="2"
//                         strokeLinejoin="round"
//                         vectorEffect="non-scaling-stroke"
//                       />
//                     </svg>
//                   </div>
//                 </Link>
//               );
//             })}
//           </div>
//         );
//       })}
//     </div>
//   );
// }


'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Briefcase,
  Cake,
  Flower,
  Flower2,
  Gem,
  Gift,
  Heart,
  Sprout,
  Sun,
} from 'lucide-react';
import { CategoryHoneycombSkeleton } from '@/components/Skeletons';

function HexTileImage({ src, alt }) {
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  return (
    <>
      {!loaded && (
        <div
          aria-hidden="true"
          className="flora-shimmer absolute inset-0 transition-opacity duration-300"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`h-full w-full object-cover object-center transition-all duration-[400ms] ease-out group-hover:scale-[1.07] motion-reduce:transition-none ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </>
  );
}

function pickCategoryIcon(name = '', slug = '') {
  const s = `${name} ${slug}`.toLowerCase();
  if (s.includes('sunflower')) return Sun;
  if (s.includes('lily') || s.includes('lilies')) return Flower;
  if (s.includes('hamper') || s.includes('gift box') || s.includes('flower box')) return Gift;
  if (s.includes('love') || s.includes('romance') || s.includes('anniversary')) return Heart;
  if (s.includes('wedding') || s.includes('garland')) return Gem;
  if (s.includes('birthday')) return Cake;
  if (s.includes('congratulation')) return Award;
  if (s.includes('corporate')) return Briefcase;
  if (s.includes('wholesale')) return Sprout;
  return Flower2;
}

/**
 * Column layout: 1, 2, 2, 2 ... 2, (remainder)
 * 12 items -> [1,2,2,2,2,2,1]
 */
function buildColumns(items) {
  const n = items.length;
  if (n <= 2) return [items];
  const cols = [];
  let cursor = 0;
  cols.push(items.slice(cursor, cursor + 1));
  cursor += 1;
  while (cursor < n) {
    cols.push(items.slice(cursor, cursor + 2));
    cursor += 2;
  }
  return cols;
}

// Flat-top hexagon
const HEX_CLIP = 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)';
const HEX_POINTS = '25,0.4 75,0.4 99.6,50 75,99.6 25,99.6 0.4,50';
const AUTO_SCROLL_PX_PER_MS = 0.025;
const MANUAL_SCROLL_RESUME_MS = 1400;

export default function CategoryPetalGallery({ initialCategories = [] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [loading, setLoading] = useState(() => !initialCategories?.length);
  const [revealed, setRevealed] = useState(false);
  const [containerW, setContainerW] = useState(1200);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const sectionRef = useRef(null);
  const wrapRef = useRef(null);
  const firstCopyRef = useRef(null);
  const autoPausedRef = useRef(false);
  const resumeTimerRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  autoPausedRef.current = hoverPaused || focusPaused || manualPaused;

  // Sync with backend categories
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/categories', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data?.topLevel)
          ? data.topLevel
          : Array.isArray(data?.categories)
          ? data.categories.filter((c) => !c.parent)
          : null;
        if (list && list.length > 0) setCategories(list);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  // Measure available width
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setContainerW(entry.contentRect.width));
    ro.observe(el);
    setContainerW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.05,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || categories.length < 2) return;
    const viewport = wrapRef.current;
    const firstCopy = firstCopyRef.current;
    if (!viewport || !firstCopy) return;

    const loopWidth = firstCopy.offsetWidth;
    if (!loopWidth) return;
    viewport.scrollLeft = 0;

    let frameId;
    let previousTime = 0;
    const tick = (time) => {
      if (previousTime && inView && !document.hidden && !autoPausedRef.current) {
        viewport.scrollLeft += (time - previousTime) * AUTO_SCROLL_PX_PER_MS;
        if (viewport.scrollLeft >= loopWidth) viewport.scrollLeft %= loopWidth;
      }
      previousTime = time;
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [categories.length, containerW, inView, reducedMotion]);

  useEffect(
    () => () => {
      clearTimeout(resumeTimerRef.current);
    },
    []
  );

  // Staggered reveal
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setRevealed(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const columns = useMemo(() => buildColumns(categories), [categories]);

  if (loading && !categories.length) {
    return <CategoryHoneycombSkeleton />;
  }

  if (!categories.length) return null;

  // ---------- Full-width honeycomb geometry ----------
  const colCount = columns.length;
  const GAP_RATIO = 0.035;
  const MIN_W = 165;
  const MAX_W = 420;

  // total width = W * (0.75*(cols-1) + 1) + gaps
  const usableW = Math.max(300, containerW);
  const spanUnits = 0.75 * (colCount - 1) + 1 + GAP_RATIO * 0.866 * (colCount - 1);
  const W = Math.max(MIN_W, Math.min(MAX_W, usableW / spanUnits));
  const H = W * 0.866;
  const gap = W * GAP_RATIO;
  const colStep = W * 0.75 + gap * 0.866;
  const rowStep = H + gap;

  const totalWidth = colStep * (colCount - 1) + W;
  const copyCount = Math.max(2, Math.ceil(containerW / totalWidth) + 2);
  const maxRow = Math.max(
    ...columns.map((col, c) => (c % 2 === 0 ? 0.5 : 0) + (col.length - 1))
  );
  const totalHeight = H + rowStep * maxRow;

  const pauseForManualScroll = () => {
    clearTimeout(resumeTimerRef.current);
    setManualPaused(true);
  };

  const resumeAutoScrollSoon = () => {
    clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(
      () => setManualPaused(false),
      MANUAL_SCROLL_RESUME_MS
    );
  };

  const handlePointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !wrapRef.current) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startScroll: wrapRef.current.scrollLeft,
      moved: false,
    };
    pauseForManualScroll();
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !wrapRef.current) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 4) drag.moved = true;
    if (drag.moved) {
      wrapRef.current.scrollLeft = drag.startScroll - dx;
      e.preventDefault();
    }
  };

  const handlePointerEnd = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
    resumeAutoScrollSoon();
  };

  const handleWheel = (e) => {
    const delta =
      Math.abs(e.deltaX) >= Math.abs(e.deltaY)
        ? e.deltaX
        : e.shiftKey
        ? e.deltaY
        : 0;
    if (!delta) return;
    pauseForManualScroll();
    resumeAutoScrollSoon();
  };

  const handleClickCapture = (e) => {
    if (!suppressClickRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    suppressClickRef.current = false;
  };

  let globalIndex = 0;

  return (
    <div
      ref={sectionRef}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setFocusPaused(true)}
      onBlurCapture={(e) => {
        if (!sectionRef.current?.contains(e.relatedTarget)) setFocusPaused(false);
      }}
      className="w-full overflow-visible py-2 sm:py-4"
    >
      <div
        ref={wrapRef}
        onTouchStart={pauseForManualScroll}
        onTouchEnd={resumeAutoScrollSoon}
        onTouchCancel={resumeAutoScrollSoon}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        onWheel={handleWheel}
        onClickCapture={handleClickCapture}
        className="no-scrollbar w-full cursor-grab select-none overflow-x-auto overflow-y-hidden active:cursor-grabbing"
        style={{ scrollBehavior: 'auto' }}
      >
        <div className="flex w-max">
          {Array.from({ length: copyCount }, (_, copyIndex) => (
            <div
              key={`category-copy-${copyIndex}`}
              ref={copyIndex === 0 ? firstCopyRef : undefined}
              aria-hidden={copyIndex > 0}
              className="relative box-content shrink-0 py-9 sm:py-11"
              style={{ width: totalWidth, height: totalHeight }}
            >
              <div className="relative mx-auto h-full" style={{ width: totalWidth }}>
                {columns.map((col, c) => {
                  // even columns (0,2,4..) sit half a hexagon lower — matches the reference
                  const baseRow = c % 2 === 0 ? 0.5 : 0;

                  return col.map((item, r) => {
                    const idx = globalIndex++;
                    const Icon = pickCategoryIcon(item.name, item.slug);
                    const delayMs = Math.min(idx * 80, 960);
                    const left = c * colStep;
                    const top = (baseRow + r) * rowStep;

                    return (
                      <Link
                        key={`${copyIndex}-${item._id || item.slug}`}
                        href={`/category/${item.slug}`}
                        tabIndex={copyIndex > 0 ? -1 : undefined}
                        className={`hex-tile-link group absolute block outline-none ring-0 transition-all duration-700 ease-out hover:z-30 focus:z-30 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 active:outline-none motion-reduce:transition-none ${
                          revealed
                            ? 'translate-y-0 opacity-100'
                            : 'translate-y-4 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'
                        }`}
                        style={{
                          left,
                          top,
                          width: W,
                          height: H,
                          outline: 'none',
                          transitionDelay: revealed ? `${delayMs}ms` : '0ms',
                        }}
                      >
                        <div
                          className="relative h-full w-full transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:scale-100"
                          style={{ filter: 'drop-shadow(0 6px 14px rgba(42, 22, 32, 0.08))' }}
                        >
                          {/* Hover glow */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-[350ms] group-hover:opacity-100 group-focus-visible:opacity-100"
                            style={{
                              filter:
                                'drop-shadow(0 10px 22px rgba(231,123,160,0.35)) drop-shadow(0 4px 10px rgba(216,182,92,0.28))',
                            }}
                          >
                            <div
                              className="h-full w-full bg-white"
                              style={{ clipPath: HEX_CLIP, WebkitClipPath: HEX_CLIP }}
                            />
                          </div>

                          {/* Full-bleed hexagon surface — full image at rest, category icon & title appear on hover */}
                          <div
                            className="absolute inset-0 overflow-hidden"
                            style={{
                              clipPath: HEX_CLIP,
                              WebkitClipPath: HEX_CLIP,
                              background: '#FAF7F2',
                            }}
                          >
                            {item.image ? (
                              <HexTileImage src={item.image} alt={copyIndex === 0 ? item.name : ''} />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <Flower2 size={W * 0.22} className="text-[#D93675]/40" />
                              </div>
                            )}

                            {/* Hover-only category name & floral icon overlay */}
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-[#1E0F16]/80 via-[#1E0F16]/45 to-[#1E0F16]/15 px-5 text-center opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
                              <span
                                className="mb-1.5 flex items-center justify-center rounded-full bg-white/95 text-[#D93675] shadow-sm"
                                style={{ width: W * 0.16, height: W * 0.16 }}
                              >
                                <Icon
                                  style={{ width: W * 0.088, height: W * 0.088 }}
                                  strokeWidth={1.7}
                                />
                              </span>
                              <span
                                className="line-clamp-2 max-w-[82%] font-display font-medium leading-[1.2] text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]"
                                style={{
                                  fontSize: Math.max(12, Math.min(20, W * 0.076)),
                                  fontFamily: 'var(--font-display), Georgia, "Times New Roman", serif',
                                }}
                              >
                                {item.name}
                              </span>
                            </div>
                          </div>

                          {/* Golden outline */}
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                          >
                            <defs>
                              <linearGradient id={`gold-${copyIndex}-${idx}`} x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#E3C677" />
                                <stop offset="50%" stopColor="#C99A2E" />
                                <stop offset="100%" stopColor="#E3C677" />
                              </linearGradient>
                            </defs>
                            <polygon
                              points={HEX_POINTS}
                              fill="none"
                              stroke={`url(#gold-${copyIndex}-${idx})`}
                              className="transition-all duration-[350ms] ease-out group-hover:[stroke:#E77BA0] group-focus-visible:[stroke:#E77BA0]"
                              strokeWidth="3"
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        </div>
                      </Link>
                    );
                  });
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}