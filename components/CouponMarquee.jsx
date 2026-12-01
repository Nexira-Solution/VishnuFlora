'use client';

import { useEffect, useMemo, useState } from 'react';
import { Clock, Sparkles, Tag, Truck } from 'lucide-react';

const BG = '#D6336C';
const TEXT = '#FFF9F4';
const TEXT_FAINT = 'rgba(255, 249, 244, 0.85)';
const ACCENT = '#FFB627';
const FONT = 'var(--font-body), Arial, sans-serif';

export default function CouponMarquee({ settings: initialSettings = null }) {
  const [coupons, setCoupons] = useState([]);
  const [settings, setSettings] = useState(initialSettings);

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/coupons?active=true', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.coupons)) setCoupons(d.coupons);
      })
      .catch(() => {});

    fetch('/api/admin/settings', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) setSettings(d.settings);
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const allItems = useMemo(() => {
    const list = [];
    const s = settings || {};

    if (s.freeShippingAbove != null && Number(s.freeShippingAbove) > 0) {
      list.push({ type: 'freeshipping', minOrderValue: Number(s.freeShippingAbove) });
    }

    for (const c of coupons) {
      list.push({ ...c, type: c.type || 'percent' });
    }

    // Admin-configured marquee highlights (pipe-separated)
    if (typeof s.marqueeText === 'string' && s.marqueeText.trim()) {
      s.marqueeText
        .split('|')
        .map((m) => m.trim())
        .filter(Boolean)
        .forEach((text) => list.push({ type: 'highlight', text }));
    }

    if (typeof s.deliveryNote === 'string' && s.deliveryNote.trim()) {
      list.push({ type: 'delivery', text: s.deliveryNote.trim() });
    }

    if (typeof s.openingHours === 'string' && s.openingHours.trim()) {
      list.push({ type: 'hours', text: `Open ${s.openingHours.trim()}` });
    }

    if (list.length === 0 && typeof s.tagline === 'string' && s.tagline.trim()) {
      list.push({ type: 'highlight', text: s.tagline.trim() });
    }

    return list;
  }, [coupons, settings]);

  if (!allItems.length) return null;

  // Repeat at least 2x per half so even short lists cover wide desktop viewports seamlessly
  const baseUnit =
    allItems.length < 4 ? [...allItems, ...allItems] : allItems;
  const items = [...baseUnit, ...baseUnit];

  return (
    <div className="relative overflow-hidden py-2" style={{ background: BG }}>
      {/* Fade edges */}
      <div
        className="pointer-events-none absolute bottom-0 left-0 top-0 z-10 w-10 sm:w-14"
        style={{ background: `linear-gradient(to right, ${BG}, transparent)` }}
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 top-0 z-10 w-10 sm:w-14"
        style={{ background: `linear-gradient(to left, ${BG}, transparent)` }}
      />

      <div
        className="flex w-max animate-marquee whitespace-nowrap hover:[animation-play-state:paused]"
        style={{ animationDuration: '14s' }}
      >
        {items.map((item, i) => (
          <span
            key={i}
            className="mx-6 inline-flex items-center gap-2 text-[12px] tracking-[0.3px] sm:mx-8"
            style={{ color: TEXT, fontFamily: FONT }}
          >
            {i > 0 && (
              <span className="mr-3 opacity-70" style={{ color: ACCENT }}>
                ✦
              </span>
            )}

            {item.type === 'freeshipping' ? (
              <>
                <Truck size={13} strokeWidth={1.6} className="shrink-0" style={{ color: ACCENT }} />
                <span>Free delivery on orders above ₹{item.minOrderValue}</span>
              </>
            ) : item.type === 'delivery' ? (
              <>
                <Truck size={13} strokeWidth={1.6} className="shrink-0" style={{ color: ACCENT }} />
                <span>{item.text}</span>
              </>
            ) : item.type === 'hours' ? (
              <>
                <Clock size={13} strokeWidth={1.6} className="shrink-0" style={{ color: ACCENT }} />
                <span>{item.text}</span>
              </>
            ) : item.type === 'highlight' ? (
              <>
                <Sparkles size={13} strokeWidth={1.6} className="shrink-0" style={{ color: ACCENT }} />
                <span>{item.text}</span>
              </>
            ) : (
              <>
                <Tag size={13} strokeWidth={1.6} className="shrink-0" style={{ color: ACCENT }} />
                <span>
                  Use{' '}
                  <span
                    className="px-1 font-semibold tracking-wider"
                    style={{ color: ACCENT, borderBottom: `1px solid ${ACCENT}` }}
                  >
                    {item.code}
                  </span>{' '}
                  for{' '}
                  {item.type === 'percent' ? `${item.value}% off` : `₹${item.value} off`}
                  {item.minOrderValue > 0 && (
                    <span style={{ color: TEXT_FAINT }}>
                      {' '}
                      on orders above ₹{item.minOrderValue}
                    </span>
                  )}
                </span>
              </>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
