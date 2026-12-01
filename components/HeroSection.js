'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Flower2 } from 'lucide-react';

const DEFAULT_AUTOPLAY_MS = 6000;
const TRANSITION_MS = 1000;

function safeSlideHref(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function normalizeSlide(s) {
  return {
    _id: s?._id ? String(s._id) : '',
    title: String(s?.title || '').trim(),
    description: String(s?.description || '').trim(),
    desktopImage: String(s?.desktopImage || s?.image || '').trim(),
    mobileImage: String(s?.mobileImage || '').trim(),
    buttonLabel: String(s?.buttonLabel || s?.buttonText || '').trim(),
    buttonLink: safeSlideHref(s?.buttonLink || s?.link),
    displayOrder: Number(s?.displayOrder ?? 1),
    autoplayInterval: Math.min(30000, Math.max(2500, Number(s?.autoplayInterval || DEFAULT_AUTOPLAY_MS))),
    imagePositionDesktop: String(s?.imagePositionDesktop || 'center center'),
    imagePositionMobile: String(s?.imagePositionMobile || 'center center'),
  };
}

export default function HeroSection({ slides: initialSlides = [], siteName = 'Vishnu Flora' }) {
  const [slides, setSlides] = useState(() => (initialSlides || []).map(normalizeSlide));
  const [loading, setLoading] = useState(() => !(initialSlides && initialSlides.length));
  const [apiError, setApiError] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Render first slide eagerly and mount subsequent slides lazily on approach
  const [mountedIndices, setMountedIndices] = useState(() => new Set([0]));
  const [loadedSlides, setLoadedSlides] = useState({});
  const [failedSlides, setFailedSlides] = useState({});

  const sectionRef = useRef(null);
  const touchStartRef = useRef({ x: 0, y: 0, active: false });
  const interactTimerRef = useRef(null);

  // Sync active slides once on mount from backend API
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/hero-slides', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch hero slides');
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data?.slides)) {
          setSlides(data.slides.map(normalizeSlide));
          setActiveIndex((idx) => (data.slides.length && idx >= data.slides.length ? 0 : idx));
          setApiError(false);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setApiError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  // Respect prefers-reduced-motion dynamically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Pause autoplay when tab is hidden
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.visibilityState === 'hidden');
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Pause autoplay when hero is out of viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    return () => clearTimeout(interactTimerRef.current);
  }, []);

  const total = slides.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;
  const current = total > 0 ? slides[safeIndex] : null;
  const activeInterval = current?.autoplayInterval || DEFAULT_AUTOPLAY_MS;

  // Lazy-mount upcoming slides as visitor progresses through the carousel
  useEffect(() => {
    if (total <= 1) return;
    const nextIdx = (safeIndex + 1) % total;
    setMountedIndices((prev) => {
      if (prev.has(safeIndex) && prev.has(nextIdx)) return prev;
      const next = new Set(prev);
      next.add(safeIndex);
      next.add(nextIdx);
      return next;
    });
  }, [safeIndex, total]);

  const pauseBrieflyAfterInteraction = useCallback(() => {
    setInteractionPaused(true);
    clearTimeout(interactTimerRef.current);
    interactTimerRef.current = setTimeout(() => {
      setInteractionPaused(false);
    }, 3500);
  }, []);

  const goTo = useCallback(
    (nextIdx) => {
      if (total < 2) return;
      pauseBrieflyAfterInteraction();
      setActiveIndex(((nextIdx % total) + total) % total);
    },
    [total, pauseBrieflyAfterInteraction]
  );

  const goNext = useCallback(() => goTo(safeIndex + 1), [goTo, safeIndex]);
  const goPrev = useCallback(() => goTo(safeIndex - 1), [goTo, safeIndex]);

  const isPaused =
    hoverPaused ||
    focusPaused ||
    touchPaused ||
    interactionPaused ||
    tabHidden ||
    !inView ||
    reducedMotion;

  // Autoplay synced to slide interval
  useEffect(() => {
    if (total < 2 || isPaused) return;
    const timer = setTimeout(() => {
      setActiveIndex((idx) => (idx + 1) % total);
    }, activeInterval);
    return () => clearTimeout(timer);
  }, [total, isPaused, safeIndex, activeInterval]);

  const handleKeyDown = (e) => {
    if (total < 2) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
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
    if (!touchStartRef.current.active || total < 2) return;
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current.active = false;

    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const markLoaded = (key) =>
    setLoadedSlides((prev) => (prev[key] ? prev : { ...prev, [key]: true }));

  const markFailed = (key) =>
    setFailedSlides((prev) => (prev[key] ? prev : { ...prev, [key]: true }));

  const renderAction = (href, label) => {
    const className =
      'hero-btn-in inline-flex items-center justify-center gap-2 rounded-[50px] bg-[#FFFFFF] px-[24px] py-[12px] font-body text-[14px] font-semibold text-[#173D25] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.36)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:px-[28px] md:py-[15px] md:text-[15px]';

    const targetHref = href || '/collections';
    const isExternal = /^https?:\/\//i.test(targetHref);
    if (isExternal) {
      return (
        <a href={targetHref} target="_blank" rel="noopener noreferrer" className={className}>
          <span>{label}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      );
    }
    return (
      <Link href={targetHref} className={className}>
        <span>{label}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    );
  };

  // Graceful placeholder for loading / empty / error states (no hardcoded hero paths)
  if (!total) {
    return (
      <section
        aria-label={`${siteName} hero showcase`}
        className="relative flex h-[70svh] min-h-[480px] max-h-[850px] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#FFF9F4] via-[#FFEEF3] to-[#E3F5EA] px-5 text-center md:h-[75vh] lg:h-[80vh]"
      >
        <div className="max-w-lg">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-[#173D25] shadow-sm">
            <Flower2 size={26} />
          </div>
          {loading ? (
            <p className="font-body text-sm tracking-wide text-[#7B6470]">
              Preparing fresh floral collections...
            </p>
          ) : (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-[#2A1620] sm:text-5xl">
                {siteName}
              </h1>
              <p className="mt-3 font-body text-sm text-[#7B6470] sm:text-base">
                {apiError
                  ? 'Fresh floral banners are temporarily unavailable. Explore our collections below.'
                  : 'Curated fresh flowers and bespoke floral arrangements in Chennai.'}
              </p>
              <Link
                href="/collections"
                className="mt-6 inline-flex items-center gap-2 rounded-[50px] bg-[#173D25] px-7 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span>Explore Collections</span>
                <ArrowRight size={16} />
              </Link>
            </>
          )}
        </div>
      </section>
    );
  }

  const activeKey = current?._id || `slide-${safeIndex}`;

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label={`${siteName} featured floral collections`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setFocusPaused(true)}
      onBlurCapture={(e) => {
        if (!sectionRef.current?.contains(e.relatedTarget)) {
          setFocusPaused(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative isolate h-[70svh] min-h-[480px] max-h-[850px] w-full overflow-hidden bg-[#FFF9F4] focus:outline-none md:h-[75vh] lg:h-[80vh]"
    >
      {/* Full-width crossfade image slides — NO scale/zoom animation so subject & logo stay sharp */}
      {slides.map((s, idx) => {
        const key = s._id || `slide-${idx}`;
        const isActive = idx === safeIndex;
        const shouldMount = idx === 0 || mountedIndices.has(idx);
        const isLoaded = Boolean(loadedSlides[key]);
        const isFailed = Boolean(failedSlides[key]);

        return (
          <div
            key={key}
            aria-hidden={!isActive}
            style={{ transitionDuration: `${TRANSITION_MS}ms` }}
            className={`absolute inset-0 overflow-hidden transition-opacity ease-out motion-reduce:transition-none ${
              isActive ? 'z-[1] opacity-100' : 'z-0 pointer-events-none opacity-0'
            }`}
          >
            {/* Subtle warm placeholder behind loading/error states (never darkens image) */}
            {(!isLoaded || isFailed) && (
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#FFF9F4] via-[#FFEEF3] to-[#E3F5EA]"
              >
                <Flower2 size={36} strokeWidth={1.4} className="text-[#D6336C]/40" />
              </div>
            )}

            {shouldMount && !isFailed && s.desktopImage && (
              <>
                {s.mobileImage ? (
                  <>
                    <Image
                      src={s.mobileImage}
                      alt={s.title || siteName}
                      fill
                      sizes="100vw"
                      priority={idx === 0}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      onLoad={() => markLoaded(key)}
                      onError={() => markFailed(key)}
                      style={{
                        '--hero-pos-mobile': s.imagePositionMobile || 'center center',
                        '--hero-pos-desktop': s.imagePositionDesktop || 'center center',
                      }}
                      className={`hero-slide-img object-cover md:hidden ${
                        isLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    <Image
                      src={s.desktopImage}
                      alt={s.title || siteName}
                      fill
                      sizes="100vw"
                      priority={idx === 0}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      onLoad={() => markLoaded(key)}
                      onError={() => markFailed(key)}
                      style={{
                        '--hero-pos-mobile': s.imagePositionMobile || 'center center',
                        '--hero-pos-desktop': s.imagePositionDesktop || 'center center',
                      }}
                      className={`hero-slide-img hidden object-cover md:block ${
                        isLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </>
                ) : (
                  <Image
                    src={s.desktopImage}
                    alt={s.title || siteName}
                    fill
                    sizes="100vw"
                    priority={idx === 0}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    onLoad={() => markLoaded(key)}
                    onError={() => markFailed(key)}
                    style={{
                      '--hero-pos-mobile': s.imagePositionMobile || 'center center',
                      '--hero-pos-desktop': s.imagePositionDesktop || 'center center',
                    }}
                    className={`hero-slide-img object-cover ${
                      isLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                )}
              </>
            )}
          </div>
        );
      })}

      {/* Localized bottom gradient only (bottom 30–35%; upper 65–70% untouched & bright) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-[1] h-[35%] w-full md:h-[32%]"
        style={{
          background:
            'linear-gradient(to top, rgba(20, 12, 16, 0.65) 0%, rgba(20, 12, 16, 0.40) 25%, rgba(20, 12, 16, 0.15) 55%, transparent 100%)',
        }}
      />

      {/* Desktop & Tablet Navigation Arrows (hidden on mobile per responsive spec) */}
      {total > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous banner"
            className="hidden md:flex absolute left-4 top-1/2 z-[3] h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/85 text-[#173D25] shadow-md backdrop-blur-sm transition duration-200 hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:left-6 lg:h-11 lg:w-11"
          >
            <ChevronLeft size={20} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next banner"
            className="hidden md:flex absolute right-4 top-1/2 z-[3] h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/85 text-[#173D25] shadow-md backdrop-blur-sm transition duration-200 hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:right-6 lg:h-11 lg:w-11"
          >
            <ChevronRight size={20} strokeWidth={1.9} />
          </button>
        </>
      )}

      {/* Bottom-Left Content Overlay + Pagination Dots & Progress Indicator */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] px-[20px] py-[28px] md:px-[5%] md:py-[48px] lg:px-[7%] lg:py-[64px]">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col justify-end md:flex-row md:items-end md:justify-between">
          <div key={`content-${activeKey}`} className="pointer-events-auto w-full max-w-[700px] text-left">
            <h1 className="hero-title-in font-display text-[clamp(28px,7vw,38px)] font-semibold leading-[1.05] text-[#FFFFFF] [text-shadow:0_2px_12px_rgba(0,0,0,0.22)] md:text-[clamp(38px,4.5vw,64px)]">
              {current.title}
            </h1>

            {current.description && (
              <p className="hero-desc-in mt-[12px] max-w-[480px] font-body text-[14px] leading-[1.6] text-[#FFFFFF] [text-shadow:0_1px_8px_rgba(0,0,0,0.2)] md:text-[16px]">
                {current.description}
              </p>
            )}

            {current.buttonLabel && (
              <div className="mt-[22px]">
                {renderAction(current.buttonLink, current.buttonLabel)}
              </div>
            )}
          </div>

          {/* Pagination Dots & Animated Progress Indicator */}
          {total > 1 && (
            <div
              className="pointer-events-auto mt-5 flex items-center gap-2 md:mt-0 md:shrink-0"
              role="tablist"
              aria-label="Banner slide navigation"
            >
              {slides.map((slide, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={slide._id || idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show banner ${idx + 1} of ${total}`}
                    onClick={() => goTo(idx)}
                    className="group flex h-7 items-center py-2 focus-visible:outline-none"
                  >
                    <span
                      className={`relative block h-[4px] overflow-hidden rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-10 bg-white/40 md:w-12'
                          : 'w-2.5 bg-white/55 group-hover:bg-white/85'
                      }`}
                    >
                      {isActive && (
                        <span
                          key={`prog-${activeKey}-${idx}`}
                          style={{
                            '--hero-duration': `${activeInterval}ms`,
                            animationPlayState: isPaused ? 'paused' : 'running',
                          }}
                          className="hero-progress-bar absolute inset-0 block rounded-full bg-white"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
