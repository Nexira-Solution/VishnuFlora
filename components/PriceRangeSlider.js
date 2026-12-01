'use client';

import { useEffect, useState } from 'react';

function formatInrShort(val) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(val || 0)}`;
}

/**
 * Dual-thumb INR price range slider paired with synchronized min/max inputs.
 */
export default function PriceRangeSlider({
  minBound = 0,
  maxBound = 0,
  minValue = 0,
  maxValue = 0,
  onChange,
}) {
  const [minDraft, setMinDraft] = useState(String(minValue));
  const [maxDraft, setMaxDraft] = useState(String(maxValue));

  useEffect(() => {
    setMinDraft(String(minValue));
  }, [minValue]);

  useEffect(() => {
    setMaxDraft(String(maxValue));
  }, [maxValue]);

  const span = Math.max(0, maxBound - minBound);
  const disabled = span <= 0;

  const leftPct = disabled ? 0 : Math.min(100, Math.max(0, ((minValue - minBound) / span) * 100));
  const rightPct = disabled ? 100 : Math.min(100, Math.max(0, ((maxValue - minBound) / span) * 100));

  const commitMin = (raw) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setMinDraft(String(minValue));
      return;
    }
    const clamped = Math.max(minBound, Math.min(Math.round(parsed), maxValue));
    setMinDraft(String(clamped));
    onChange(clamped, maxValue);
  };

  const commitMax = (raw) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setMaxDraft(String(maxValue));
      return;
    }
    const clamped = Math.min(maxBound, Math.max(Math.round(parsed), minValue));
    setMaxDraft(String(clamped));
    onChange(minValue, clamped);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between text-xs text-[#777777]">
        <span>Range: {formatInrShort(minBound)} – {formatInrShort(maxBound)}</span>
        <span className="font-medium text-[#191414]">
          {formatInrShort(minValue)} – {formatInrShort(maxValue)}
        </span>
      </div>

      {/* Dual range slider */}
      <div className="relative flex h-6 items-center">
        <div className="h-1.5 w-full rounded-full bg-[#F0E2E5]" />
        <div
          className="absolute h-1.5 rounded-full bg-[#D6336C]"
          style={{ left: `${leftPct}%`, width: `${Math.max(0, rightPct - leftPct)}%` }}
        />
        <input
          type="range"
          aria-label="Minimum price slider"
          min={minBound}
          max={maxBound}
          step={1}
          disabled={disabled}
          value={minValue}
          onChange={(e) => {
            const nextMin = Math.min(Number(e.target.value), maxValue);
            onChange(nextMin, maxValue);
          }}
          className="flora-range-input absolute inset-x-0 z-10 h-6 w-full"
          style={{ zIndex: minValue > maxBound - span * 0.1 ? 20 : 10 }}
        />
        <input
          type="range"
          aria-label="Maximum price slider"
          min={minBound}
          max={maxBound}
          step={1}
          disabled={disabled}
          value={maxValue}
          onChange={(e) => {
            const nextMax = Math.max(Number(e.target.value), minValue);
            onChange(minValue, nextMax);
          }}
          className="flora-range-input absolute inset-x-0 z-10 h-6 w-full"
        />
      </div>

      {/* Numeric min/max inputs */}
      <div className="grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#777777]">
            Min (INR)
          </span>
          <div className="flex items-center rounded-xl border border-[#F0E2E5] bg-white px-2.5 py-2 focus-within:border-[#D6336C]">
            <span className="mr-1 text-xs font-medium text-[#777777]">₹</span>
            <input
              type="number"
              inputMode="numeric"
              aria-label="Minimum price in INR"
              min={minBound}
              max={maxValue}
              disabled={disabled}
              value={minDraft}
              onChange={(e) => {
                setMinDraft(e.target.value);
                const n = Number(e.target.value);
                if (e.target.value !== '' && Number.isFinite(n) && n >= minBound && n <= maxValue) {
                  onChange(Math.round(n), maxValue);
                }
              }}
              onBlur={(e) => commitMin(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitMin(e.currentTarget.value);
              }}
              className="w-full bg-transparent text-sm font-medium text-[#191414] outline-none"
            />
          </div>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#777777]">
            Max (INR)
          </span>
          <div className="flex items-center rounded-xl border border-[#F0E2E5] bg-white px-2.5 py-2 focus-within:border-[#D6336C]">
            <span className="mr-1 text-xs font-medium text-[#777777]">₹</span>
            <input
              type="number"
              inputMode="numeric"
              aria-label="Maximum price in INR"
              min={minValue}
              max={maxBound}
              disabled={disabled}
              value={maxDraft}
              onChange={(e) => {
                setMaxDraft(e.target.value);
                const n = Number(e.target.value);
                if (e.target.value !== '' && Number.isFinite(n) && n >= minValue && n <= maxBound) {
                  onChange(minValue, Math.round(n));
                }
              }}
              onBlur={(e) => commitMax(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitMax(e.currentTarget.value);
              }}
              className="w-full bg-transparent text-sm font-medium text-[#191414] outline-none"
            />
          </div>
        </label>
      </div>
    </div>
  );
}
