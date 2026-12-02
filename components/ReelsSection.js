'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Play, Pause, Instagram, ShoppingBag } from 'lucide-react';

function ReelsIcon({ size = 12, className = '', style }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <path d="M3 8.5h18" />
      <path d="M8.5 3l3 5.5" />
      <path d="M14 3l3 5.5" />
      <path d="M10.2 12.2l4.8 2.8-4.8 2.8v-5.6z" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Palette: #D6336C #FFB627 #FFF9F4 #2A1620 #FAD1DE
const PURPLE = '#D6336C';     // title, play icon, links
const GOLD = '#FFB627';       // accent divider / underline
const INK = '#2A1620';        // deep ink for primary text
const INK_FAINT = '#7B6470';  // muted text for eyebrow
const HAIRLINE = '#FAD1DE';   // soft borders
const WASH = '#FFEEF3';       // media placeholder
const PAPER = '#FFF9F4';      // ivory background
const FONT_SANS = 'var(--font-body), Arial, sans-serif';
const FONT_DISPLAY = 'var(--font-display), Georgia, serif';

const PREVIEW_DURATION_MS = 2800;

function toInstagramUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
    } catch {
      return '';
    }
  }
  const handle = trimmed.replace(/^@+/, '').replace(/^instagram\.com\//i, '').replace(/\/+$/, '');
  return handle ? `https://instagram.com/${handle}` : '';
}

function ReelCard({
  reel,
  storeInstagramUrl,
  shouldPreload,
  isPreviewing,
  isActive,
  isPaused,
  onSelectReel,
}) {
  const videoRef = useRef(null);
  const [videoReady, setVideoReady] = useState(false);

  const hasVideo = Boolean(reel.videoUrl);
  const instaUrl = toInstagramUrl(reel.instagramLink) || storeInstagramUrl;
  const isUserPlaying = isActive && !isPaused;
  const showVideoMotion = hasVideo && ((isPreviewing && !isActive && videoReady) || isActive);

  // Sync muted 2-3s preview playback and stopping when another reel becomes active
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !hasVideo) return;

    if (isActive) {
      return;
    }

    if (isPreviewing) {
      video.muted = true;
      video.currentTime = 0;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } else {
      video.pause();
      try {
        video.currentTime = 0;
      } catch {}
    }
  }, [hasVideo, isActive, isPreviewing]);

  function handleVideoReady() {
    setVideoReady(true);
    const video = videoRef.current;
    if (video && isPreviewing && !isActive) {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  }

  function handleCardClick() {
    if (!hasVideo) {
      if (instaUrl) {
        window.open(instaUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      if (video.paused) {
        video.muted = false;
        video.play().catch(() => {
          video.muted = true;
          video.play().catch(() => {});
        });
        onSelectReel(reel._id, false);
      } else {
        video.pause();
        onSelectReel(reel._id, true);
      }
      return;
    }

    // Activate this reel directly inside click gesture so unmuted playback is allowed
    if (!isPreviewing) {
      try {
        video.currentTime = 0;
      } catch {}
    }
    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
    onSelectReel(reel._id, false);
  }

  return (
    <div className="min-w-[150px] sm:min-w-[180px] shrink-0 snap-start group">
      <div
        role="button"
        tabIndex={0}
        onClick={handleCardClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardClick();
          }
        }}
        aria-label={
          isUserPlaying
            ? `Pause ${reel.title || reel.product?.name || 'reel'}`
            : `Play ${reel.title || reel.product?.name || 'reel'}`
        }
        className="relative aspect-[9/16] overflow-hidden cursor-pointer select-none"
        style={{ background: WASH, border: `1px solid ${HAIRLINE}` }}
      >
        {hasVideo && (
          <video
            ref={videoRef}
            src={reel.videoUrl}
            poster={reel.thumbnail || undefined}
            preload={shouldPreload ? 'auto' : 'metadata'}
            playsInline
            loop={isActive}
            muted={!isActive}
            onLoadedData={handleVideoReady}
            onCanPlay={handleVideoReady}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {(reel.thumbnail || !hasVideo) && (
          <Image
            src={reel.thumbnail || '/placeholder.png'}
            alt={reel.title || reel.product?.name || 'Reel'}
            fill
            sizes="(max-width: 640px) 150px, 180px"
            className={`object-cover transition-all duration-500 ${
              showVideoMotion
                ? 'opacity-0 pointer-events-none'
                : 'opacity-100 group-hover:scale-105'
            }`}
          />
        )}

        {/* Center Play/Pause indicator: subtle during preview, hidden while actively playing */}
        {!isUserPlaying && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all group-hover:scale-110 ${
                showVideoMotion ? 'opacity-75 scale-90' : 'opacity-100'
              }`}
              style={{ background: 'rgba(255,249,244,0.92)', color: PURPLE }}
            >
              <Play size={14} fill="currentColor" strokeWidth={0} className="ml-0.5" />
            </span>
          </span>
        )}

        {isUserPlaying && (
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(255,249,244,0.9)', color: PURPLE }}
            >
              <Pause size={13} fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        )}
      </div>

      {/* Caption + Instagram link before Shop now */}
      <div className="pt-3 text-center">
        {(reel.product?.name || reel.title) && (
          <p
            className="text-[12px] font-medium tracking-wide line-clamp-1"
            style={{ color: INK }}
          >
            {reel.product?.name || reel.title}
          </p>
        )}

        {(instaUrl || reel.product?.slug) && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {instaUrl && (
              <a
                href={instaUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Watch ${reel.title || reel.product?.name || 'reel'} on Reels`}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[1px] uppercase transition-opacity hover:opacity-80"
                style={{
                  borderColor: HAIRLINE,
                  background: '#FFFFFF',
                  color: INK,
                }}
              >
                <ReelsIcon size={12} style={{ color: PURPLE }} />
                <span>Reels</span>
              </a>
            )}

            {reel.product?.slug && (
              <Link
                href={`/product/${reel.product.slug}`}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[1px] uppercase transition-opacity hover:opacity-80"
                style={{
                  borderColor: HAIRLINE,
                  background: '#FFFFFF',
                  color: PURPLE,
                }}
              >
                <ShoppingBag size={11} strokeWidth={1.8} style={{ color: PURPLE }} />
                <span>Shop now</span>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReelsSection({ reels, instagram = '' }) {
  const sectionRef = useRef(null);
  const previewTimerRef = useRef(null);
  const previewTriggeredRef = useRef(false);

  const [shouldPreload, setShouldPreload] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldPreload(true);
      return;
    }

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldPreload(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '300px 0px' }
    );

    const playObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !previewTriggeredRef.current) {
          previewTriggeredRef.current = true;
          setShouldPreload(true);
          setIsPreviewing(true);
          previewTimerRef.current = setTimeout(() => {
            setIsPreviewing(false);
          }, PREVIEW_DURATION_MS);
          playObserver.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    preloadObserver.observe(el);
    playObserver.observe(el);

    return () => {
      preloadObserver.disconnect();
      playObserver.disconnect();
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    };
  }, []);

  if (!reels?.length) return null;

  const storeInstagramUrl = toInstagramUrl(instagram) || 'https://instagram.com';

  function handleSelectReel(reelId, paused) {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    setIsPreviewing(false);
    setActiveId(reelId);
    setIsPaused(paused);
  }

  return (
    <section
      ref={sectionRef}
      className="py-16 border-t"
      style={{ background: PAPER, borderColor: HAIRLINE, fontFamily: FONT_SANS }}
    >
      <div className="max-w-6xl mx-auto px-4">
        {/* Heading: quiet eyebrow, serif title, thin divider, text link */}
        <div className="text-center mb-10">
          <p
            className="text-[11px] font-semibold uppercase tracking-[4px]"
            style={{ color: INK_FAINT }}
          >
            Watch &amp; Shop
          </p>
          <h2
            className="mt-3 text-2xl sm:text-3xl font-normal tracking-tight"
            style={{ color: PURPLE, fontFamily: FONT_DISPLAY }}
          >
            Shop by Reels
          </h2>

          <div className="flex items-center justify-center gap-3 mt-5">
            <span style={{ width: '28px', height: '1px', background: HAIRLINE }} />
            <span className="w-1 h-1 rounded-full" style={{ background: GOLD }} />
            <span style={{ width: '28px', height: '1px', background: HAIRLINE }} />
          </div>

          <a
            href={storeInstagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-5 text-[12px] tracking-[1.5px] uppercase transition-colors hover:opacity-70"
            style={{ color: INK }}
          >
            <Instagram size={14} strokeWidth={1.5} />
            <span style={{ borderBottom: `1px solid ${GOLD}` }}>Follow us on Instagram</span>
          </a>
        </div>

        {/* Reels row: square-cornered tiles, caption sits below the video */}
        <div className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2">
          {reels.map((reel) => (
            <ReelCard
              key={reel._id}
              reel={reel}
              storeInstagramUrl={storeInstagramUrl}
              shouldPreload={shouldPreload}
              isPreviewing={isPreviewing}
              isActive={activeId === reel._id}
              isPaused={activeId === reel._id && isPaused}
              onSelectReel={handleSelectReel}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
