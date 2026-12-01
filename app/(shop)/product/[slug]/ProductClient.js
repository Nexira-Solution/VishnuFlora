'use client';

import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { Star, ShoppingBag, Zap, Heart, Share2, ChevronLeft, ChevronRight, ZoomIn, Truck } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { getSizeStock, getCombinedStock } from '@/lib/stock';
import { applyDiscount, isDiscountLive } from '@/lib/discount';
import { NO_SIZE, isNoSizeProduct } from '@/lib/noSize';
import { useCart } from '@/components/CartContext';
import { useWishlist } from '@/components/WhishlistContext';
import ColorSizeSelector from '@/components/ColorSizeSelector';
import CustomOptionsSelector from '@/components/CustomOptionsSelector';
import ProductCard from '@/components/ProductCard';
import ProductReviewsSection from '@/components/ProductReviewsSection';
import { display, body } from '@/lib/fonts';
import toast from 'react-hot-toast';

// Only loaded when the user actually opens them
const SizeChartModal = dynamic(() => import('@/components/SizeChartModal'), { ssr: false });
const Lightbox = dynamic(() => import('@/components/Lightbox'), { ssr: false });
const ImageZoomModal = dynamic(() => import('@/components/ImageZoomModal'), { ssr: false });

// Design tokens: purple / gold / ivory system.
// Theme: #D6336C (royal purple), #FFB627 (gold), #FFF9F4 (ivory), #2A1620 (deep plum), #FAD1DE (lavender)
const INK = '#2A1620';          // primary text
const INK_SOFT = '#7B6470';     // muted text (derived plum-gray)
const PEACH = '#FFB627';        // accent (gold) - stars, dots, rings, icons, buttons
const PEACH_WASH = '#FFEEF3';   // light lavender tint (image placeholder, badges)
const LINE = '#FAD1DE';         // borders (lavender)
const PAPER = '#FFF9F4';        // page background (ivory)
const NEUTRAL = '#A894B3';      // strike-through prices, quiet text
const PURPLE = '#D6336C';       // royal purple (labels, discount, outline buttons)
const GOLD_DARK = '#8A5A00';    // darker gold for readable warning text

// Gallery auto-advance. Off by default: with autoplay every visitor downloads
// every product image one after another (more data, more image transformations)
// even if they never look at them. Set to true to turn it back on.
const AUTOPLAY_ENABLED = false;
const AUTOPLAY_MS = 4000;

export default function ProductClient({ data }) {
  const router = useRouter();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { product, reviews = [], reviewSummary, related = [] } = data;

  // Category without sizes: the customer never picks a size. The hidden
  // "One Size" entry is auto-selected so stock / cart / checkout work as usual.
  const noSize = product.category?.hasSizes === false || isNoSizeProduct(product);

  const [activeVariant, setActiveVariant] = useState(product.variants?.[0] ?? null);
  const [activeImage, setActiveImage] = useState(0);
  const [activeSize, setActiveSize] = useState(noSize ? NO_SIZE : '');
  // LEGACY fixed sleeve / zip (only used by products not yet re-saved in the admin)
  const [activeSleeve, setActiveSleeve] = useState('');
  const [activeZip, setActiveZip] = useState('');
  // Admin-defined option groups: { [groupName]: choiceLabel }
  const [customPicks, setCustomPicks] = useState({});
  const [activePantId, setActivePantId] = useState('');
  const [activeShawlId, setActiveShawlId] = useState('');
  const [qty, setQty] = useState(1);
  const [mounted, setMounted] = useState(false);
  const [lightboxImg, setLightboxImg] = useState(null);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  // true when the customer opened this page from the Discounts section (?src=discount).
  // Read from the URL in the browser so the product page itself stays cacheable.
  const [fromDiscount, setFromDiscount] = useState(false);
  const [actionBusy, setActionBusy] = useState(null); // 'cart' | 'buy' | null
  const actionLockRef = useRef(false);

  // Same id the product cards use, so the heart state matches everywhere
  const wished = isWishlisted(product._id);

  useEffect(() => {
    setMounted(true);
    setFromDiscount(new URLSearchParams(window.location.search).get('src') === 'discount');
  }, []);

  // Offer price only when they came from the Discounts section AND the discount is still live.
  // Everywhere else the original price is used.
  const useDiscount = fromDiscount && isDiscountLive(product);
  const priceSource = useDiscount ? 'discount' : 'regular';

  const images = activeVariant?.images || [];
  // Per-size pricing: a size may have its own price, otherwise the variant price applies.
  const variantPrice = activeVariant?.price || 0;
  const sizeEffectivePrice = (s) => (Number(s?.price) > 0 ? Number(s.price) : variantPrice);
  const selectedSizeObj = activeVariant?.sizes?.find((s) => s.size === activeSize);
  const sizePrices = (activeVariant?.sizes || []).map(sizeEffectivePrice);
  const pricesVary = sizePrices.some((p) => p !== sizePrices[0]);
  // Before a size is picked, show the lowest price with a "From" label
  const showFrom = !selectedSizeObj && pricesVary;
  const regularBasePrice = selectedSizeObj
    ? sizeEffectivePrice(selectedSizeObj)
    : pricesVary ? Math.min(...sizePrices) : variantPrice;
  const currentBasePrice = useDiscount ? applyDiscount(regularBasePrice, product.discount) : regularBasePrice;
  // With the offer on, the struck-through price is the original price.
  const compareBase = useDiscount
    ? (regularBasePrice > currentBasePrice ? regularBasePrice : 0)
    : (activeVariant?.compareAtPrice > currentBasePrice ? activeVariant.compareAtPrice : 0);
  const discount = compareBase ? Math.round(((compareBase - currentBasePrice) / compareBase) * 100) : 0;

  // Product's own size chart wins; otherwise fall back to the category's.
  // (No size chart at all for categories without sizes.)
  const sizeChartImages = noSize
    ? []
    : product.sizeChart?.length ? product.sizeChart : (product.category?.sizeChart || []);

  const selectedSizeStock = getSizeStock(activeVariant, activeSize);
  const sizeOutOfStock = !!activeSize && selectedSizeStock <= 0;

  const selectedPant = useMemo(
    () => product.pantOptions?.find((p) => p._id === activePantId) || null,
    [product.pantOptions, activePantId]
  );
  const selectedShawl = useMemo(
    () => product.shawlOptions?.find((s) => s._id === activeShawlId) || null,
    [product.shawlOptions, activeShawlId]
  );

  // Admin-defined option groups: the selected choice's extra price is added on top.
  const optionGroups = useMemo(() => product.optionGroups || [], [product.optionGroups]);
  const customSelections = useMemo(
    () =>
      optionGroups
        .map((g) => {
          const c = g.choices?.find((c) => c.label === customPicks[g.name]);
          return c ? { group: g.name, choice: c.label, price: Number(c.price) || 0 } : null;
        })
        .filter(Boolean),
    [optionGroups, customPicks]
  );
  const customExtra = customSelections.reduce((sum, s) => sum + s.price, 0);

  // Add-ons and custom options are never discounted: they're added at full price.
  const addonTotal = (selectedPant?.price || 0) + (selectedShawl?.price || 0) + customExtra;
  const unitPrice = currentBasePrice + addonTotal;
  const unitCompareAtPrice = compareBase ? compareBase + addonTotal : 0;

  const computeStock = useCallback(
    (variant, size, pantId, shawlId) =>
      getCombinedStock(variant, size, {
        pantOptions: product.pantOptions,
        pantOptionId: pantId,
        shawlOptions: product.shawlOptions,
        shawlOptionId: shawlId,
      }),
    [product.pantOptions, product.shawlOptions]
  );

  // Computed once per relevant change instead of ~5x per render
  const stock = useMemo(
    () => computeStock(activeVariant, activeSize, activePantId, activeShawlId),
    [computeStock, activeVariant, activeSize, activePantId, activeShawlId]
  );
  const finiteStock = stock !== Infinity;
  const plusDisabled = !!activeSize && finiteStock && qty >= stock;
  const lowStockLeft = !!activeSize && finiteStock && stock > 0 && stock <= 5 ? stock : null;

  const prevImage = () => setActiveImage((i) => (i === 0 ? images.length - 1 : i - 1));
  const nextImage = () => setActiveImage((i) => (i === images.length - 1 ? 0 : i + 1));

  // ── Auto carousel (see AUTOPLAY_ENABLED above) ──
  // Pauses while the user hovers, touches, or has a modal open, and is skipped
  // for reduced-motion users. Depending on activeImage restarts the timer
  // after any manual change.
  const imageCount = images.length;
  const modalOpen = !!lightboxImg || sizeChartOpen || zoomOpen;
  useEffect(() => {
    if (!AUTOPLAY_ENABLED || imageCount < 2 || paused || modalOpen) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => {
      if (document.hidden) return; // don't spin in background tabs
      setActiveImage((i) => (i + 1) % imageCount);
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [imageCount, paused, modalOpen, activeImage]);

  // Swipe left/right on the gallery (phones have no hover arrows)
  const touchStartX = useRef(null);
  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    setPaused(true);
  };
  const onTouchEnd = (e) => {
    setPaused(false);
    if (touchStartX.current == null || images.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 40) (dx < 0 ? nextImage() : prevImage());
  };

  function handleWish() {
    toggleWishlist(product._id);
    toast.success(wished ? 'Removed from wishlist' : 'Added to wishlist');
  }

  function handleShare() {
    // Share the plain product link, not the ?src=discount one
    const url = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      navigator.share({ title: product.name, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      toast.success('Link copied!');
    }
  }

  function handleColorChange(v) {
    setActiveVariant(v);
    setActiveImage(0);
    // No-size products keep their hidden size selected when the colour changes
    setActiveSize(noSize ? NO_SIZE : '');
    setQty(1);
  }

  function handleSizeChange(size) {
    setActiveSize(size);
    const s = computeStock(activeVariant, size, activePantId, activeShawlId);
    setQty((q) => (s > 0 && s !== Infinity ? Math.min(q, s) : 1));
  }

  function handlePantChange(id) {
    setActivePantId(id);
    const s = computeStock(activeVariant, activeSize, id, activeShawlId);
    if (s !== Infinity) setQty((q) => Math.min(q, Math.max(s, 1)));
  }

  function handleShawlChange(id) {
    setActiveShawlId(id);
    const s = computeStock(activeVariant, activeSize, activePantId, id);
    if (s !== Infinity) setQty((q) => Math.min(q, Math.max(s, 1)));
  }

  function handleCustomPick(groupName, choiceLabel) {
    setCustomPicks((p) => ({ ...p, [groupName]: choiceLabel }));
  }

  function buildCartPayload() {
    if (product.isCombo) {
      return {
        productId: product._id,
        variantId: 'combo',
        comboId: product.comboId || product._id,
        isCombo: true,
        name: product.name,
        image: activeVariant.images?.[0],
        color: '-',
        size: 'Combo',
        price: unitPrice,
        qty,
        pieces: product.comboPieces || 1,
        stock,
      };
    }

    return {
      productId: product._id,
      variantId: activeVariant._id,
      comboId: null,
      name: product.name,
      image: activeVariant.images?.[0],
      color: activeVariant.color,
      size: activeSize,
      sleeveType: activeSleeve,
      zipType: activeZip,
      // Admin-defined options the customer picked: [{ group, choice, price }]
      // (the server re-checks these and recalculates the price itself)
      customSelections,
      pantOption: selectedPant
        ? { id: selectedPant._id, name: selectedPant.name, price: selectedPant.price, image: selectedPant.image, sku: selectedPant.sku }
        : null,
      shawlOption: selectedShawl
        ? { id: selectedShawl._id, name: selectedShawl.name, price: selectedShawl.price, image: selectedShawl.image, sku: selectedShawl.sku }
        : null,
      price: unitPrice,
      // 'discount' = bought through the Discounts section. The server re-checks that
      // the discount is still live and recalculates the price itself.
      priceSource,
      weight: product.weight || 0, // grams per piece
      qty,
      stock,
    };
  }

  // Shared validation for Add to Cart and Buy Now
  function validateAndAdd() {
    if (!activeVariant) {
      toast.error('Please select a flower style before adding to cart.');
      return false;
    }
    // A size is only required for categories that use sizes
    if (!noSize && !activeSize) { toast.error('Please select a size'); return false; }
    if (product.sleeveOptions?.length && !activeSleeve) { toast.error('Please select a sleeve type'); return false; }
    if (product.zipOptions?.length && !activeZip) { toast.error('Please select a zip type'); return false; }
    for (const g of optionGroups) {
      if (g.required !== false && !customPicks[g.name]) {
        toast.error(`Please select ${g.name}`);
        return false;
      }
    }
    if (stock <= 0) { toast.error(noSize ? 'This item is out of stock' : 'This combination is out of stock'); return false; }
    if (qty > stock) {
      toast.error(`Only ${stock} left in stock`);
      setQty(stock);
      return false;
    }
    try {
      addItem(buildCartPayload());
      return true;
    } catch {
      toast.error('Could not add this item to your cart. Please try again.');
      return false;
    }
  }

  const handleAddToCart = () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setActionBusy('cart');
    try {
      validateAndAdd();
    } finally {
      setTimeout(() => {
        actionLockRef.current = false;
        setActionBusy(null);
      }, 250);
    }
  };

  const handleBuyNow = () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setActionBusy('buy');
    const ok = validateAndAdd();
    if (ok) {
      router.push('/checkout');
    } else {
      actionLockRef.current = false;
      setActionBusy(null);
    }
  };

  const ratingCount = reviewSummary?.total ?? Number(product.reviewCount || 0);
  const ratingValue =
    ratingCount > 0
      ? Number(reviewSummary?.average ?? product.rating ?? 0)
      : Number(product.rating || 0);

  const scrollToReviews = () => {
    document.getElementById('customer-reviews')?.scrollIntoView({ behavior: 'smooth' });
  };

  const isComboProduct = Boolean(
    product.isCombo || /^combos?$/i.test(product.category?.name || '')
  );
  const activeOfferPct = discount > 0 ? discount : 0;

  return (
    <div className={`${body.className} ${display.variable}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-14 pb-10 sm:pb-20">
        {activeOfferPct > 0 && (
          <div className="mb-5 rounded-[4px] bg-[#FFEEF3] px-4 py-2 text-center text-xs font-medium tracking-wide text-[#D6336C] sm:mb-8 sm:text-sm">
            {isComboProduct
              ? `Limited combo offer — save ${activeOfferPct}% when you bundle`
              : `Special offer — save ${activeOfferPct}% on this arrangement`}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-6 sm:gap-12 lg:gap-16">

          {/* ── Gallery ── */}
          <div className="sm:sticky sm:top-10 sm:self-start">
            {/* Mobile: edge-to-edge and keep the image width consistent across
                screen heights. Desktop: same 4:5 box with rounded corners. */}
            <div
              className="relative -mx-4 w-[calc(100%_+_2rem)] sm:mx-0 sm:w-full aspect-[4/5] overflow-hidden sm:rounded-[4px] touch-pan-y"
              style={{ background: PEACH_WASH }}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              {/* Tap / click the image to open the zoom viewer */}
              {images[activeImage] && (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Zoom image"
                  className="absolute inset-0 cursor-zoom-in"
                >
                  <Image
                    key={images[activeImage]}
                    src={images[activeImage]}
                    alt={product.name}
                    fill
                    sizes="(max-width:640px) 100vw, 48vw"
                    quality={75}
                    className="object-cover"
                    priority={activeImage === 0}
                  />
                </button>
              )}

              {/* Small hint so people know the image can be zoomed */}
              {images[activeImage] && (
                <div
                  className="absolute bottom-3 left-3 z-10 w-8 h-8 flex items-center justify-center rounded-full pointer-events-none"
                  style={{ background: 'rgba(255,249,244,0.92)' }}
                >
                  <ZoomIn size={15} strokeWidth={1.8} style={{ color: INK }} />
                </div>
              )}

              {/* Like / share, overlaid top-right on the image (all screen sizes) */}
              <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
                <button
                  onClick={handleWish}
                  aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
                  aria-pressed={wished}
                  className="w-9 h-9 flex items-center justify-center rounded-full active:scale-90 transition-transform"
                  style={{ background: 'rgba(255,249,244,0.92)' }}
                >
                  <Heart size={17} strokeWidth={1.6} style={{ color: wished ? PEACH : INK }} fill={wished ? PEACH : 'none'} />
                </button>
                <button
                  onClick={handleShare}
                  aria-label="Share"
                  className="w-9 h-9 flex items-center justify-center rounded-full active:scale-90 transition-transform"
                  style={{ background: 'rgba(255,249,244,0.92)' }}
                >
                  <Share2 size={16} strokeWidth={1.6} style={{ color: INK }} />
                </button>
              </div>

              {images.length > 1 && (
                <>
                  {/* Prev / next: always visible round buttons, turn purple on hover/press */}
                  <button
                    onClick={prevImage}
                    className="group absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full shadow-md transition active:scale-90 hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ background: 'rgba(255,249,244,0.95)', outlineColor: PEACH }}
                    aria-label="Previous image"
                  >
                    <ChevronLeft size={20} strokeWidth={2} className="transition-colors group-hover:text-[#D6336C] group-active:text-[#D6336C]" style={{ color: INK }} />
                  </button>
                  <button
                    onClick={nextImage}
                    className="group absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full shadow-md transition active:scale-90 hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ background: 'rgba(255,249,244,0.95)', outlineColor: PEACH }}
                    aria-label="Next image"
                  >
                    <ChevronRight size={20} strokeWidth={2} className="transition-colors group-hover:text-[#D6336C] group-active:text-[#D6336C]" style={{ color: INK }} />
                  </button>

                  <div
                    className="hidden sm:block absolute bottom-3 right-3 px-2 py-0.5 rounded-full text-[11px] font-medium tracking-wide"
                    style={{ color: INK, background: 'rgba(255,249,244,0.85)' }}
                  >
                    {String(activeImage + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
                  </div>

                  {/* Dots: tappable, active one is a long gold pill */}
                  <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
                    {images.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImage(i)}
                        aria-label={`Go to image ${i + 1}`}
                        aria-current={i === activeImage}
                        className="py-2 px-0.5"
                      >
                        <span
                          className="block rounded-full"
                          style={{
                            width: i === activeImage ? 20 : 7,
                            height: 7,
                            background: i === activeImage ? PEACH : 'rgba(255,249,244,0.85)',
                            boxShadow: '0 0 0 1px rgba(42,22,32,0.15)',
                            transition: 'width .25s, background .25s',
                          }}
                        />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="hidden sm:flex gap-3 mt-3">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    aria-label={`Show image ${i + 1}`}
                    aria-current={i === activeImage}
                    className="relative w-12 h-[60px] overflow-hidden shrink-0 transition-all hover:opacity-100"
                    style={{
                      opacity: i === activeImage ? 1 : 0.5,
                      borderRadius: '3px',
                      boxShadow: i === activeImage ? `0 0 0 2px ${PEACH}` : 'none',
                    }}
                  >
                    <Image src={img} alt="" fill sizes="48px" quality={50} className="object-cover" />
                  </button>
                ))}
              </div>
            )}

          </div>

          {/* ── Details ── */}
          <div className="flex flex-col">
            {product.category?.name && (
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] mb-1.5 sm:mb-2" style={{ color: PURPLE }}>
                {product.category.name}
              </p>
            )}

            <h1
              className={`${display.className} text-[20px] sm:text-[32px] leading-[1.15]`}
              style={{ color: INK, fontWeight: 400, letterSpacing: '-0.01em' }}
            >
              {product.name}
            </h1>

            {/* Rating & Ready to Ship row */}
            <div className="mt-2.5 sm:mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={scrollToReviews}
                className="inline-flex min-w-0 items-center gap-1.5 text-left text-xs sm:text-sm transition hover:opacity-80"
                style={{ color: INK_SOFT }}
              >
                <Star size={14} strokeWidth={1.5} className="shrink-0" style={{ fill: PEACH, color: PEACH }} />
                <span className="font-medium shrink-0" style={{ color: INK }}>
                  {ratingValue.toFixed(1)}
                </span>
                <span className="truncate">
                  ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
                </span>
              </button>

              {product.isReadyToShip && (
                <span
                  className="inline-block shrink-0 px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap"
                  style={{ background: PEACH_WASH, color: PURPLE, borderRadius: '4px' }}
                >
                  Ready to Ship
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-3 mt-3 sm:mt-6">
              <span className={`${display.className} text-[22px] sm:text-[26px]`} style={{ color: INK, fontWeight: 500 }}>
                {showFrom && <span className="text-xs font-normal mr-1.5" style={{ color: INK_SOFT }}>From</span>}
                {formatINR(unitPrice)}
              </span>
              {unitCompareAtPrice > unitPrice && (
                <span className="line-through text-sm" style={{ color: NEUTRAL }}>
                  {formatINR(unitCompareAtPrice)}
                </span>
              )}
              {discount > 0 && (
                <span className="text-xs font-medium" style={{ color: PURPLE }}>
                  {discount}% off
                </span>
              )}
            </div>
            {useDiscount && (
              <p className="text-xs mt-1 font-medium" style={{ color: PURPLE }}>
                Discount offer price
              </p>
            )}
            {addonTotal > 0 && (
              <p className="text-xs mt-1" style={{ color: INK_SOFT }}>
                Includes {formatINR(addonTotal)} for selected options
              </p>
            )}

            {product.fabric && (
              <p className="hidden sm:block text-sm mt-3" style={{ color: INK_SOFT }}>
                Flowers <span style={{ color: INK }}>— {product.fabric}</span>
              </p>
            )}

            <div className="mt-4 pt-4 sm:mt-8 sm:pt-8" style={{ borderTop: `1px solid ${LINE}` }}>
              <ColorSizeSelector
                variants={product.variants}
                activeVariant={activeVariant}
                onColorChange={handleColorChange}
                activeSize={activeSize}
                onSizeChange={handleSizeChange}
                hideSizes={noSize}
                categoryType={product.category?.type}
                sizeChartImages={sizeChartImages}
                onViewSizeChart={() => setSizeChartOpen(true)}
                sleeveOptions={product.sleeveOptions}
                zipOptions={product.zipOptions}
                activeSleeve={activeSleeve}
                onSleeveChange={setActiveSleeve}
                activeZip={activeZip}
                onZipChange={setActiveZip}
                pantOptions={product.pantOptions}
                activePantId={activePantId}
                onPantChange={handlePantChange}
                shawlOptions={product.shawlOptions}
                activeShawlId={activeShawlId}
                onShawlChange={handleShawlChange}
                formatINR={formatINR}
              />

              {/* Admin-defined customization options (type -> choices, each with optional extra price) */}
              <CustomOptionsSelector
                groups={optionGroups}
                picks={customPicks}
                onPick={handleCustomPick}
                formatINR={formatINR}
              />
            </div>

            <div className="flex items-center gap-4 mt-4 sm:mt-6">
              <p className="text-sm" style={{ color: INK_SOFT }}>Qty</p>
              <div className="flex items-center gap-4">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="text-base leading-none" style={{ color: INK }} aria-label="Decrease quantity">
                  −
                </button>
                <span className="text-sm font-medium w-4 text-center" style={{ color: INK }}>{qty}</span>
                <button
                  onClick={() => setQty((q) => (stock > 0 && finiteStock ? Math.min(stock, q + 1) : q + 1))}
                  disabled={plusDisabled}
                  className="text-base leading-none disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{ color: INK }}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              {lowStockLeft && (
                <span className="text-xs font-medium" style={{ color: GOLD_DARK }}>Only {lowStockLeft} left</span>
              )}
              {sizeOutOfStock && (
                <span className="text-xs" style={{ color: INK_SOFT }}>Out of stock</span>
              )}
            </div>

            {/* Horizontal Purchase Buttons (Add to Cart 50% + Buy Now 50% on desktop and mobile) */}
            <div className="grid grid-cols-2 gap-[12px] mt-6 sm:mt-8">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={sizeOutOfStock || actionBusy !== null}
                className="w-full min-h-[48px] flex items-center justify-center gap-2 font-medium py-3 px-3 text-sm transition-opacity active:opacity-70 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ border: `1px solid ${PURPLE}`, color: PURPLE, background: PAPER, borderRadius: '4px' }}
              >
                <ShoppingBag size={15} />
                <span>
                  {actionBusy === 'cart'
                    ? 'Adding...'
                    : sizeOutOfStock
                    ? 'Out of Stock'
                    : 'Add to Cart'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={sizeOutOfStock || actionBusy !== null}
                className="w-full min-h-[48px] flex items-center justify-center gap-2 font-semibold py-3 px-3 text-sm transition-opacity active:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: PEACH, color: INK, borderRadius: '4px' }}
              >
                <Zap size={16} fill={INK} />
                <span>
                  {actionBusy === 'buy'
                    ? 'Processing...'
                    : sizeOutOfStock
                    ? 'Out of Stock'
                    : 'Buy Now'}
                </span>
              </button>
            </div>

            {/* Product Description & Delivery Details */}
            {(product.description || product.bundleItems?.length > 0 || product.isReadyToShip) && (
              <div className="mt-6 space-y-3 border-t pt-5 text-sm leading-relaxed" style={{ borderColor: LINE, color: INK_SOFT }}>
                {product.description && (
                  <p className="whitespace-pre-line">{product.description}</p>
                )}
                {product.bundleItems?.length > 0 && (
                  <p className="text-xs sm:text-sm">
                    <span className="font-semibold" style={{ color: INK }}>Bundle includes: </span>
                    {product.bundleItems.join(' + ')}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-1 text-xs sm:text-sm" style={{ color: INK }}>
                  <Truck size={15} className="shrink-0" style={{ color: PURPLE }} />
                  <span>Same-day &amp; scheduled fresh floral delivery available across Chennai.</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products (immediately below product detail section) */}
        {related?.length > 0 && (
          <section className="mt-16 sm:mt-24">
            <div className="mb-6 sm:mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#2A1620]">
                You May Also Love
              </h2>
              <p className="mt-1 text-sm text-[#7B6470]">
                Discover more beautiful floral arrangements.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
              {related.slice(0, 4).map((p, i) => (
                <ProductCard key={p._id} product={p} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* Customer Reviews (immediately below related products) */}
        <ProductReviewsSection
          productId={product._id}
          productName={product.name}
          reviews={reviews}
          summary={reviewSummary}
          onOpenLightbox={setLightboxImg}
        />
      </div>

      {/* Lazy-loaded modals: no JS cost until opened */}
      {mounted && lightboxImg && <Lightbox src={lightboxImg} onClose={() => setLightboxImg(null)} />}
      {mounted && sizeChartOpen && sizeChartImages.length > 0 && (
        <SizeChartModal images={sizeChartImages} onClose={() => setSizeChartOpen(false)} />
      )}
      {mounted && zoomOpen && images.length > 0 && (
        <ImageZoomModal
          images={images}
          index={activeImage}
          onIndexChange={setActiveImage}
          onClose={() => setZoomOpen(false)}
          alt={product.name}
        />
      )}
    </div>
  );
}