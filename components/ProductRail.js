'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';
import { ProductRailSkeleton } from './Skeletons';

const AUTOPLAY_MS = 4500;

export default function ProductRail({ products = [], loading = false }) {
  if (loading && !products.length) {
    return <ProductRailSkeleton />;
  }
  return <ProductRailInner products={products} />;
}

function ProductRailInner({ products = [] }) {
  const count = products.length;

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const firstCardRef = useRef(null);
  const secondCardRef = useRef(null);
  const touchStartRef = useRef({ x: 0, y: 0, active: false });
  const interactTimerRef = useRef(null);
  const wheelCooldownRef = useRef(0);

  const [index, setIndex] = useState(0);
  const [instant, setInstant] = useState(false);
  const [stepPx, setStepPx] = useState(308);
  const [canScroll, setCanScroll] = useState(count > 1);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Measure exact card + gap step size & visible capacity across breakpoints
  useEffect(() => {
    const measure = () => {
      if (!viewportRef.current || !firstCardRef.current) return;
      const cardW = firstCardRef.current.getBoundingClientRect().width;
      const gapStep =
        secondCardRef.current && firstCardRef.current
          ? secondCardRef.current.offsetLeft - firstCardRef.current.offsetLeft
          : cardW + 24;
      const nextStep = gapStep > 0 ? gapStep : cardW + 24;
      setStepPx(nextStep);

      const cs = window.getComputedStyle(viewportRef.current);
      const innerW =
        viewportRef.current.clientWidth -
        (parseFloat(cs.paddingLeft) || 0) -
        (parseFloat(cs.paddingRight) || 0);
      const gapOnly = Math.max(0, nextStep - cardW);
      const visible = Math.max(1, Math.floor((innerW + gapOnly + 4) / nextStep));
      setCanScroll(count > visible);
    };

    measure();
    let ro;
    if (typeof ResizeObserver !== 'undefined' && viewportRef.current) {
      ro = new ResizeObserver(measure);
      ro.observe(viewportRef.current);
    }
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, [count]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.visibilityState === 'hidden');
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(interactTimerRef.current), []);

  const pauseBriefly = useCallback(() => {
    setInteractionPaused(true);
    clearTimeout(interactTimerRef.current);
    interactTimerRef.current = setTimeout(() => setInteractionPaused(false), 4000);
  }, []);

  const goNext = useCallback(() => {
    if (!canScroll || count <= 1) return;
    pauseBriefly();
    setInstant(false);
    setIndex((i) => (i >= count ? 1 : i + 1));
  }, [canScroll, count, pauseBriefly]);

  const goPrev = useCallback(() => {
    if (!canScroll || count <= 1) return;
    pauseBriefly();
    if (index <= 0) {
      // Jump seamlessly without transition to cloned sequence end, then slide 1 card back
      setInstant(true);
      setIndex(count);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setInstant(false);
          setIndex(count - 1);
        });
      });
    } else {
      setInstant(false);
      setIndex((i) => i - 1);
    }
  }, [canScroll, count, index, pauseBriefly]);

  const isPaused =
    hoverPaused ||
    focusPaused ||
    touchPaused ||
    interactionPaused ||
    tabHidden ||
    !inView ||
    reducedMotion;

  useEffect(() => {
    if (!canScroll || isPaused) return;
    const id = setInterval(() => {
      setInstant(false);
      setIndex((i) => (i >= count ? 1 : i + 1));
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [canScroll, isPaused, count]);

  const handleTransitionEnd = () => {
    if (index >= count) {
      setInstant(true);
      setIndex(0);
    }
  };

  const handleTouchStart = (e) => {
    setTouchPaused(true);
    const t = e.touches?.[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY, active: true };
  };

  const handleTouchEnd = (e) => {
    setTouchPaused(false);
    if (!touchStartRef.current.active || !canScroll) return;
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current.active = false;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const handleWheel = (e) => {
    if (!canScroll) return;
    const delta = Math.abs(e.deltaX) > 0 ? e.deltaX : e.shiftKey ? e.deltaY : 0;
    if (!delta || Date.now() - wheelCooldownRef.current < 400) return;
    wheelCooldownRef.current = Date.now();
    if (delta > 0) goNext();
    else goPrev();
  };

  const loopItems = useMemo(
    () => (canScroll ? [...products, ...products] : products),
    [products, canScroll]
  );

  if (!count) return null;

  return (
    <div
      className="relative box-border w-full overflow-visible"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setFocusPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setFocusPaused(false);
        }
      }}
    >
      {/* Dedicated carousel viewport: exact integer visible cards + ample side & vertical padding so glows & shadows never clip */}
      <div
        ref={viewportRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        className="mx-auto box-border w-full max-w-full [overflow-x:clip] overflow-y-visible px-0 py-[36px] min-[520px]:max-w-[492px] min-[520px]:px-[16px] sm:max-w-[572px] sm:px-[24px] min-[900px]:max-w-[846px] lg:max-w-[944px] min-[1340px]:max-w-[1252px]"
      >
        <div
          ref={trackRef}
          onTransitionEnd={handleTransitionEnd}
          style={{
            transform: `translate3d(-${index * stepPx}px, 0, 0)`,
            transition:
              instant || reducedMotion
                ? 'none'
                : 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`flex flex-nowrap items-stretch gap-[12px] overflow-visible sm:gap-[24px] lg:gap-[28px] ${
            !canScroll ? 'justify-center' : 'w-max'
          }`}
        >
          {loopItems.map((p, k) => {
            const isClone = k >= count;
            return (
              <div
                key={`${p._id}-${isClone ? 'dup' : 'orig'}-${k}`}
                ref={k === 0 ? firstCardRef : k === 1 ? secondCardRef : undefined}
                aria-hidden={isClone}
                className="w-[calc(50vw_-_22px)] max-w-[220px] shrink-0 overflow-visible sm:w-[250px] lg:w-[280px]"
              >
                <ProductCard product={p} index={k % count} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Arrows (zero pagination dots) */}
      {canScroll && (
        <div className="mt-1 flex justify-center gap-3">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous bestseller"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-flora-blush bg-white text-[#2A1620] shadow-sm transition hover:border-flora-rose hover:bg-flora-rose hover:text-white active:scale-95"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next bestseller"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-flora-blush bg-white text-[#2A1620] shadow-sm transition hover:border-flora-rose hover:bg-flora-rose hover:text-white active:scale-95"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
