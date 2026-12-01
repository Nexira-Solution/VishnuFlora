'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Flower2,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import PriceRangeSlider from '@/components/PriceRangeSlider';

const PAGE_SIZE = 24;

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'priceLow', label: 'Price: Low to High' },
  { value: 'priceHigh', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest First' },
];

function getProductPrice(product) {
  const base = Number(product?.basePrice || product?.variants?.[0]?.price || 0);
  if (product?.discountPrice != null && product.discountPrice < base) {
    return Number(product.discountPrice);
  }
  return base;
}

function formatInrShort(amount) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount || 0)}`;
}

function isLightHex(hex) {
  if (!hex || typeof hex !== 'string') return false;
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}

export default function ProductsListingClient({
  products = [],
  categories = [],
  initialParams = {},
  title = 'All Products',
  emptyTitle = 'No products available yet',
  emptyDescription = 'Check back soon — fresh floral arrangements are added regularly.',
}) {
  // Actual price bounds from real product catalog
  const priceBounds = useMemo(() => {
    if (!products.length) return { min: 0, max: 0 };
    let min = Infinity;
    let max = -Infinity;
    for (const p of products) {
      const price = getProductPrice(p);
      if (price < min) min = price;
      if (price > max) max = price;
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 0 };
    return { min: Math.floor(min), max: Math.ceil(max) };
  }, [products]);

  // Build parent -> [self, ...children] lookup for hierarchical categories
  const categoryDescendantMap = useMemo(() => {
    const map = {};
    for (const c of categories) {
      map[c._id] = new Set([c._id]);
    }
    for (const c of categories) {
      if (c.parent && map[c.parent]) {
        map[c.parent].add(c._id);
      }
    }
    return map;
  }, [categories]);

  // Categories list with real product counts
  const categoryItems = useMemo(() => {
    return categories.map((c) => {
      const allowed = categoryDescendantMap[c._id] || new Set([c._id]);
      const count = products.reduce(
        (acc, p) => (allowed.has(p.categoryId) ? acc + 1 : acc),
        0
      );
      return { ...c, count };
    });
  }, [categories, categoryDescendantMap, products]);

  // Extract actual unique colors across all product variants
  const availableColors = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      const seenInProduct = new Set();
      for (const col of p.colors || []) {
        if (!col?.key) continue;
        if (!map.has(col.key)) {
          map.set(col.key, {
            key: col.key,
            name: col.name,
            hex: col.hex || '#D6336C',
            count: 0,
          });
        }
        if (!seenInProduct.has(col.key)) {
          seenInProduct.add(col.key);
          map.get(col.key).count += 1;
        }
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );
  }, [products]);

  // Parse initial filter/sort state from URL query params
  const [sort, setSort] = useState(() =>
    SORT_OPTIONS.some((o) => o.value === initialParams.sort)
      ? initialParams.sort
      : 'featured'
  );

  const [selectedCategories, setSelectedCategories] = useState(() => {
    const raw = initialParams.categories || [];
    if (!raw.length) return [];
    const byIdOrSlug = new Map();
    for (const c of categories) {
      byIdOrSlug.set(c._id, c._id);
      if (c.slug) byIdOrSlug.set(c.slug.toLowerCase(), c._id);
    }
    const valid = raw
      .map((token) => byIdOrSlug.get(String(token).toLowerCase()) || byIdOrSlug.get(token))
      .filter(Boolean);
    return Array.from(new Set(valid));
  });

  const [selectedColors, setSelectedColors] = useState(() => {
    const raw = initialParams.colors || [];
    if (!raw.length) return [];
    const validSet = new Set(availableColors.map((c) => c.key));
    return Array.from(
      new Set(raw.map((c) => String(c).toLowerCase()).filter((c) => validSet.has(c)))
    );
  });

  const [priceRange, setPriceRange] = useState(() => {
    const parsedMin = Number(initialParams.minPrice);
    const parsedMax = Number(initialParams.maxPrice);
    const min =
      Number.isFinite(parsedMin) && parsedMin >= priceBounds.min && parsedMin <= priceBounds.max
        ? parsedMin
        : priceBounds.min;
    const max =
      Number.isFinite(parsedMax) && parsedMax <= priceBounds.max && parsedMax >= min
        ? parsedMax
        : priceBounds.max;
    return [min, max];
  });

  const [page, setPage] = useState(() => {
    const p = parseInt(initialParams.page, 10);
    return Number.isFinite(p) && p >= 1 ? p : 1;
  });

  const [openPopover, setOpenPopover] = useState(null); // 'category' | 'price' | 'color' | null
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const toolbarRef = useRef(null);

  const isPriceFiltered =
    priceBounds.max > priceBounds.min &&
    (priceRange[0] > priceBounds.min || priceRange[1] < priceBounds.max);

  const activeFilterCount =
    selectedCategories.length + selectedColors.length + (isPriceFiltered ? 1 : 0);

  // Sync URL query params silently without causing server roundtrips
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (sort && sort !== 'featured') params.set('sort', sort);
    if (selectedCategories.length) {
      const slugs = selectedCategories
        .map((id) => categories.find((c) => c._id === id)?.slug || id)
        .filter(Boolean);
      params.set('categories', slugs.join(','));
    }
    if (selectedColors.length) {
      params.set('colors', selectedColors.join(','));
    }
    if (isPriceFiltered) {
      params.set('minPrice', String(priceRange[0]));
      params.set('maxPrice', String(priceRange[1]));
    }
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [sort, selectedCategories, selectedColors, priceRange, isPriceFiltered, page, categories]);

  // Close desktop popovers on outside click or Escape
  useEffect(() => {
    if (!openPopover) return;
    const handlePointerDown = (e) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
        setOpenPopover(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openPopover]);

  // Lock body scroll and listen for Escape when mobile bottom sheet is open
  useEffect(() => {
    if (!mobileSheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileSheetOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileSheetOpen]);

  // Combined simultaneous filtering + sorting
  const filteredProducts = useMemo(() => {
    let allowedCategoryIds = null;
    if (selectedCategories.length > 0) {
      allowedCategoryIds = new Set();
      for (const catId of selectedCategories) {
        const descendants = categoryDescendantMap[catId];
        if (descendants) {
          descendants.forEach((id) => allowedCategoryIds.add(id));
        } else {
          allowedCategoryIds.add(catId);
        }
      }
    }

    const selectedColorSet = selectedColors.length > 0 ? new Set(selectedColors) : null;

    const matching = products.filter((p) => {
      if (allowedCategoryIds && !allowedCategoryIds.has(p.categoryId)) {
        return false;
      }

      const price = getProductPrice(p);
      if (price < priceRange[0] || price > priceRange[1]) {
        return false;
      }

      if (selectedColorSet) {
        const hasMatchingColor = (p.colors || []).some((c) => selectedColorSet.has(c.key));
        if (!hasMatchingColor) return false;
      }

      return true;
    });

    const sorted = [...matching];
    sorted.sort((a, b) => {
      if (sort === 'priceLow') {
        const diff = getProductPrice(a) - getProductPrice(b);
        if (diff !== 0) return diff;
      } else if (sort === 'priceHigh') {
        const diff = getProductPrice(b) - getProductPrice(a);
        if (diff !== 0) return diff;
      } else if (sort === 'newest') {
        const diff = new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        if (diff !== 0) return diff;
      } else {
        // Featured: featured flag -> bestseller -> soldCount -> newest
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        if (a.isBestSeller !== b.isBestSeller) return a.isBestSeller ? -1 : 1;
        if ((b.soldCount || 0) !== (a.soldCount || 0)) {
          return (b.soldCount || 0) - (a.soldCount || 0);
        }
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    return sorted;
  }, [
    products,
    selectedCategories,
    selectedColors,
    priceRange,
    sort,
    categoryDescendantMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const toggleCategory = useCallback((id) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setPage(1);
  }, []);

  const toggleColor = useCallback((key) => {
    setSelectedColors((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
    setPage(1);
  }, []);

  const handlePriceChange = useCallback((nextMin, nextMax) => {
    setPriceRange([nextMin, nextMax]);
    setPage(1);
  }, []);

  const clearAllFilters = useCallback(() => {
    setSelectedCategories([]);
    setSelectedColors([]);
    setPriceRange([priceBounds.min, priceBounds.max]);
    setPage(1);
  }, [priceBounds.min, priceBounds.max]);

  const handleSortChange = useCallback((nextSort) => {
    setSort(nextSort);
    setPage(1);
  }, []);

  const selectedCategoryObjects = useMemo(
    () =>
      selectedCategories
        .map((id) => categories.find((c) => c._id === id))
        .filter(Boolean),
    [selectedCategories, categories]
  );

  const selectedColorObjects = useMemo(
    () =>
      selectedColors
        .map((key) => availableColors.find((c) => c.key === key))
        .filter(Boolean),
    [selectedColors, availableColors]
  );

  return (
    <div className="mx-auto w-full max-w-[1280px] px-3 pb-16 pt-6 sm:px-5 sm:pt-10 lg:px-6 lg:pt-12">
      {/* Compact Header */}
      <div className="mb-4 flex items-baseline justify-between gap-3 sm:mb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#191414] sm:text-3xl lg:text-4xl">
          {title}
        </h1>
        <span
          aria-live="polite"
          className="shrink-0 text-xs font-medium tracking-wide text-[#777777] sm:text-sm"
        >
          {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Desktop & Tablet Filter + Sort Bar (warm ivory, minimal styling) */}
      <div
        ref={toolbarRef}
        className="relative z-30 hidden items-center justify-between gap-4 border-y border-[#F0E2E5] bg-[#FFF9F5] py-3 sm:flex"
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Category Dropdown */}
          {categoryItems.length > 0 && (
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'category'}
                onClick={() =>
                  setOpenPopover((prev) => (prev === 'category' ? null : 'category'))
                }
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                  openPopover === 'category' || selectedCategories.length > 0
                    ? 'border-[#D6336C] bg-[#FCE8EF] text-[#191414]'
                    : 'border-[#F0E2E5] bg-white text-[#191414] hover:border-[#D6336C]/50'
                }`}
              >
                <span>Category</span>
                {selectedCategories.length > 0 && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D6336C] px-1 text-[10px] font-semibold text-white">
                    {selectedCategories.length}
                  </span>
                )}
                <ChevronDown
                  size={14}
                  className={`text-[#777777] transition-transform duration-200 ${
                    openPopover === 'category' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openPopover === 'category' && (
                <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-[#F0E2E5] bg-white p-3.5 shadow-xl">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
                      Select Categories
                    </span>
                    {selectedCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategories([]);
                          setPage(1);
                        }}
                        className="text-xs font-medium text-[#D6336C] hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
                    {categoryItems.map((cat) => {
                      const active = selectedCategories.includes(cat._id);
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => toggleCategory(cat._id)}
                          aria-pressed={active}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm transition ${
                            active
                              ? 'bg-[#FCE8EF] font-medium text-[#191414]'
                              : 'text-[#191414] hover:bg-[#FFF9F5]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                                active
                                  ? 'border-[#D6336C] bg-[#D6336C] text-white'
                                  : 'border-[#D8C5CA] bg-white'
                              }`}
                            >
                              {active && <Check size={11} strokeWidth={3} />}
                            </span>
                            <span className={cat.parent ? 'pl-2 text-[13px]' : ''}>
                              {cat.name}
                            </span>
                          </span>
                          <span className="text-xs text-[#777777]">({cat.count})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Price Dropdown */}
          {priceBounds.max > priceBounds.min && (
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'price'}
                onClick={() => setOpenPopover((prev) => (prev === 'price' ? null : 'price'))}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                  openPopover === 'price' || isPriceFiltered
                    ? 'border-[#D6336C] bg-[#FCE8EF] text-[#191414]'
                    : 'border-[#F0E2E5] bg-white text-[#191414] hover:border-[#D6336C]/50'
                }`}
              >
                <span>
                  {isPriceFiltered
                    ? `${formatInrShort(priceRange[0])} – ${formatInrShort(priceRange[1])}`
                    : 'Price'}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-[#777777] transition-transform duration-200 ${
                    openPopover === 'price' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openPopover === 'price' && (
                <div className="absolute left-0 top-full mt-2 w-80 rounded-2xl border border-[#F0E2E5] bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
                      Price Range (INR)
                    </span>
                    {isPriceFiltered && (
                      <button
                        type="button"
                        onClick={() => handlePriceChange(priceBounds.min, priceBounds.max)}
                        className="text-xs font-medium text-[#D6336C] hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <PriceRangeSlider
                    minBound={priceBounds.min}
                    maxBound={priceBounds.max}
                    minValue={priceRange[0]}
                    maxValue={priceRange[1]}
                    onChange={handlePriceChange}
                  />
                </div>
              )}
            </div>
          )}

          {/* Color Dropdown */}
          {availableColors.length > 0 && (
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'color'}
                onClick={() => setOpenPopover((prev) => (prev === 'color' ? null : 'color'))}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                  openPopover === 'color' || selectedColors.length > 0
                    ? 'border-[#D6336C] bg-[#FCE8EF] text-[#191414]'
                    : 'border-[#F0E2E5] bg-white text-[#191414] hover:border-[#D6336C]/50'
                }`}
              >
                <span>Color</span>
                {selectedColorObjects.length > 0 && (
                  <span className="flex items-center -space-x-1">
                    {selectedColorObjects.slice(0, 3).map((c) => (
                      <span
                        key={c.key}
                        className="h-3.5 w-3.5 rounded-full border border-white shadow-sm"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                    {selectedColorObjects.length > 3 && (
                      <span className="pl-1.5 text-[10px] font-semibold text-[#D6336C]">
                        +{selectedColorObjects.length - 3}
                      </span>
                    )}
                  </span>
                )}
                <ChevronDown
                  size={14}
                  className={`text-[#777777] transition-transform duration-200 ${
                    openPopover === 'color' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openPopover === 'color' && (
                <div className="absolute left-0 top-full mt-2 w-80 rounded-2xl border border-[#F0E2E5] bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
                      Filter by Color
                    </span>
                    {selectedColors.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedColors([]);
                          setPage(1);
                        }}
                        className="text-xs font-medium text-[#D6336C] hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="grid max-h-64 grid-cols-4 gap-2.5 overflow-y-auto py-1">
                    {availableColors.map((col) => {
                      const active = selectedColors.includes(col.key);
                      const light = isLightHex(col.hex);
                      return (
                        <button
                          key={col.key}
                          type="button"
                          onClick={() => toggleColor(col.key)}
                          aria-pressed={active}
                          title={`${col.name} (${col.count})`}
                          className="group flex flex-col items-center gap-1.5 rounded-xl p-1 text-center transition hover:bg-[#FFF9F5]"
                        >
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                              active
                                ? 'scale-105 border-[#D6336C] ring-2 ring-[#D6336C] ring-offset-2 ring-offset-white'
                                : 'border-[#DECED2] group-hover:scale-105'
                            }`}
                            style={{ backgroundColor: col.hex }}
                          >
                            {active && (
                              <Check
                                size={14}
                                strokeWidth={3}
                                className={light ? 'text-[#191414]' : 'text-white'}
                              />
                            )}
                          </span>
                          <span
                            className={`w-full truncate text-[11px] leading-tight ${
                              active ? 'font-semibold text-[#D6336C]' : 'text-[#777777]'
                            }`}
                          >
                            {col.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#D6336C] transition hover:underline"
            >
              <RotateCcw size={12} />
              Clear All
            </button>
          )}
        </div>

        {/* Sort Control (aligned right) */}
        <div className="flex shrink-0 items-center gap-2.5">
          <label
            htmlFor="desktop-sort-select"
            className="text-[11px] font-medium uppercase tracking-[1.5px] text-[#777777]"
          >
            Sort
          </label>
          <div className="relative">
            <select
              id="desktop-sort-select"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="cursor-pointer appearance-none rounded-full border border-[#F0E2E5] bg-white py-1.5 pl-3.5 pr-8 text-xs font-medium tracking-wide text-[#191414] outline-none transition focus:border-[#D6336C]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              strokeWidth={1.75}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777777]"
            />
          </div>
        </div>
      </div>

      {/* Mobile Compact Filter & Sort Controls (< 640px) */}
      <div className="flex items-center justify-between gap-2 border-y border-[#F0E2E5] bg-[#FFF9F5] py-2.5 sm:hidden">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition active:scale-95 ${
            activeFilterCount > 0
              ? 'border-[#D6336C] bg-[#FCE8EF] text-[#191414]'
              : 'border-[#F0E2E5] bg-white text-[#191414]'
          }`}
        >
          <SlidersHorizontal size={14} className="text-[#D6336C]" />
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D6336C] px-1 text-[10px] font-semibold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        <div className="flex min-w-0 items-center gap-1.5">
          <label
            htmlFor="mobile-sort-select"
            className="text-[10px] font-medium uppercase tracking-wider text-[#777777]"
          >
            Sort
          </label>
          <div className="relative">
            <select
              id="mobile-sort-select"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="min-h-[38px] max-w-[165px] cursor-pointer appearance-none truncate rounded-full border border-[#F0E2E5] bg-white py-1.5 pl-3 pr-7 text-xs font-medium text-[#191414] outline-none focus:border-[#D6336C]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={12}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777777]"
            />
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {selectedCategoryObjects.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => toggleCategory(cat._id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F0E2E5] bg-[#FCE8EF] px-3 py-1 text-xs font-medium text-[#191414] transition hover:border-[#D6336C]"
            >
              <span>{cat.name}</span>
              <X size={12} className="text-[#D6336C]" />
            </button>
          ))}

          {isPriceFiltered && (
            <button
              type="button"
              onClick={() => handlePriceChange(priceBounds.min, priceBounds.max)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F0E2E5] bg-[#FCE8EF] px-3 py-1 text-xs font-medium text-[#191414] transition hover:border-[#D6336C]"
            >
              <span>
                {formatInrShort(priceRange[0])} – {formatInrShort(priceRange[1])}
              </span>
              <X size={12} className="text-[#D6336C]" />
            </button>
          )}

          {selectedColorObjects.map((col) => (
            <button
              key={col.key}
              type="button"
              onClick={() => toggleColor(col.key)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F0E2E5] bg-[#FCE8EF] px-3 py-1 text-xs font-medium text-[#191414] transition hover:border-[#D6336C]"
            >
              <span
                className="h-3 w-3 rounded-full border border-black/15"
                style={{ backgroundColor: col.hex }}
              />
              <span>{col.name}</span>
              <X size={12} className="text-[#D6336C]" />
            </button>
          ))}

          <button
            type="button"
            onClick={clearAllFilters}
            className="px-1.5 py-1 text-xs font-medium text-[#D6336C] hover:underline sm:hidden"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Product Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-[#F0E2E5] bg-white px-6 py-16 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FCE8EF] text-[#D6336C]">
            <Flower2 size={24} />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#191414]">
            {activeFilterCount > 0 ? 'No bouquets match your filters' : emptyTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#777777]">
            {activeFilterCount > 0
              ? 'Try adjusting your selected categories, INR price range, or flower colors to explore more arrangements.'
              : emptyDescription}
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#D6336C] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B02458]"
            >
              <RotateCcw size={14} />
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 overflow-visible sm:mt-7 sm:grid-cols-3 sm:gap-4 md:gap-5 lg:grid-cols-4 lg:gap-6">
          {paginatedProducts.map((product, index) => (
            <ProductCard
              key={product._id}
              product={product}
              index={index}
              priority={safePage === 1 && index < 4}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          className="mt-10 flex items-center justify-center gap-6 text-sm sm:mt-12"
          aria-label="Pagination"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`font-medium transition ${
              safePage > 1 ? 'text-[#191414] hover:text-[#D6336C]' : 'cursor-not-allowed text-[#C7B8BC]'
            }`}
          >
            ← Previous
          </button>
          <span className="text-xs tracking-wide text-[#777777]">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`font-medium transition ${
              safePage < totalPages
                ? 'text-[#191414] hover:text-[#D6336C]'
                : 'cursor-not-allowed text-[#C7B8BC]'
            }`}
          >
            Next →
          </button>
        </nav>
      )}

      {/* Mobile Filter Bottom Sheet */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-[80] sm:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
        >
          <div
            onClick={() => setMobileSheetOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
          />

          <div className="absolute inset-x-0 bottom-0 flex max-h-[86vh] flex-col rounded-t-3xl border-t border-[#F0E2E5] bg-[#FFF9F5] shadow-2xl">
            {/* Sheet Drag Handle & Header */}
            <div className="flex flex-col items-center border-b border-[#F0E2E5] px-4 pb-3 pt-2.5">
              <div className="mb-2.5 h-1 w-10 rounded-full bg-[#E3D1D6]" />
              <div className="flex w-full items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#191414]">
                  Filter Bouquets
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Close filters"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#191414] border border-[#F0E2E5]"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Scrollable Filter Sections */}
            <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
              {/* Category Section */}
              {categoryItems.length > 0 && (
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#777777]">
                    Category
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {categoryItems.map((cat) => {
                      const active = selectedCategories.includes(cat._id);
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => toggleCategory(cat._id)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition active:scale-95 ${
                            active
                              ? 'border-[#D6336C] bg-[#FCE8EF] text-[#191414]'
                              : 'border-[#F0E2E5] bg-white text-[#191414]'
                          }`}
                        >
                          {active && <Check size={13} className="text-[#D6336C]" />}
                          <span>{cat.name}</span>
                          <span className="text-[11px] text-[#777777]">({cat.count})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Price Range Section */}
              {priceBounds.max > priceBounds.min && (
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#777777]">
                    Price Range
                  </h3>
                  <div className="rounded-2xl border border-[#F0E2E5] bg-white p-3.5">
                    <PriceRangeSlider
                      minBound={priceBounds.min}
                      maxBound={priceBounds.max}
                      minValue={priceRange[0]}
                      maxValue={priceRange[1]}
                      onChange={handlePriceChange}
                    />
                  </div>
                </div>
              )}

              {/* Color Swatch Section */}
              {availableColors.length > 0 && (
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#777777]">
                    Color
                  </h3>
                  <div className="grid grid-cols-4 gap-3 rounded-2xl border border-[#F0E2E5] bg-white p-3.5">
                    {availableColors.map((col) => {
                      const active = selectedColors.includes(col.key);
                      const light = isLightHex(col.hex);
                      return (
                        <button
                          key={col.key}
                          type="button"
                          onClick={() => toggleColor(col.key)}
                          aria-pressed={active}
                          className="flex flex-col items-center gap-1.5 py-1 text-center active:scale-95"
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                              active
                                ? 'border-[#D6336C] ring-2 ring-[#D6336C] ring-offset-2 ring-offset-white'
                                : 'border-[#DECED2]'
                            }`}
                            style={{ backgroundColor: col.hex }}
                          >
                            {active && (
                              <Check
                                size={15}
                                strokeWidth={3}
                                className={light ? 'text-[#191414]' : 'text-white'}
                              />
                            )}
                          </span>
                          <span
                            className={`w-full truncate text-[11px] leading-tight ${
                              active ? 'font-semibold text-[#D6336C]' : 'text-[#777777]'
                            }`}
                          >
                            {col.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Action Bar */}
            <div className="flex items-center gap-3 border-t border-[#F0E2E5] bg-white px-4 py-3.5">
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[44px] flex-1 rounded-full border border-[#F0E2E5] bg-[#FFF9F5] px-4 py-2.5 text-sm font-medium text-[#191414] active:scale-95"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="min-h-[44px] flex-[1.5] rounded-full bg-[#D6336C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm active:scale-95"
              >
                Show Results ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
