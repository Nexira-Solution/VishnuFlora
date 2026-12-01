'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  ShoppingBag,
  Heart,
  Menu,
  X,
  Phone,
  MapPin,
  PackageSearch,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useCart } from '@/components/CartContext';
import { useWishlist } from '@/components/WhishlistContext';
import { formatINR } from '@/lib/utils';
import CouponMarquee from './CouponMarquee';
import ScrollProgress from './ScrollProgress';

const TOP_THRESHOLD_PX = 10;
const SCROLL_DELTA_TOLERANCE = 5;

const NAV_LINKS = [
  {
    label: 'Bouquets',
    href: '/bouquets',
    matchPaths: ['/bouquets', '/products'],
  },
  {
    label: 'Combo Offers',
    href: '/combo',
    matchPaths: ['/combo'],
  },
  {
    label: 'Gift Hampers',
    href: '/gift-hampers',
    matchPaths: ['/gift-hampers'],
  },
  {
    label: 'Bulk Enquiries',
    href: '/bulk-enquiries',
    matchPaths: ['/bulk-enquiries', '/bulk-enquiry'],
  },
];

function matchesNavRoute(pathname, matchPaths) {
  if (!pathname) return false;
  return matchPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

// categories + settings both come from MongoDB (see app/(shop)/layout.js)
export default function Navbar({ settings = {} }) {
  const router = useRouter();
  const pathname = usePathname();
  const { count } = useCart();
  const { wishlist } = useWishlist();

  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const headerRef = useRef(null);
  const searchInputRef = useRef(null);
  const lastScrollYRef = useRef(0);
  const hiddenRef = useRef(false);
  const scrolledRef = useRef(false);
  const searchOpenRef = useRef(false);
  const menuRef = useRef(false);

  searchOpenRef.current = searchOpen;
  menuRef.current = menu;

  const name = settings.storeName || 'Vishnu Flora';
  const rawLogo = (settings.logo || '').trim();
  const logo =
    !rawLogo || rawLogo === '/logo.jpeg' || rawLogo === '/logo.svg'
      ? '/logo-transparent.png'
      : rawLogo;
  const wish = wishlist?.length || 0;
  const topBarWelcome =
    settings.topBarMessage ||
    settings.deliveryNote ||
    `${name} — Fresh blooms & gifts, crafted for you`;
  const locationText = settings.address || '';
  const mapHref =
    settings.mapUrl && /^https?:\/\//i.test(settings.mapUrl) ? settings.mapUrl : '';

  const closeOverlays = useCallback((clearQuery = true) => {
    setSearchOpen(false);
    setMenu(false);
    if (clearQuery) {
      setQ('');
      setResults([]);
      setSearching(false);
    }
  }, []);

  // Smart Hide and Reveal scroll listener (passive, zero repeated updates)
  useEffect(() => {
    const syncInitial = () => {
      const y = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
      lastScrollYRef.current = y;
      const isScrolled = y > TOP_THRESHOLD_PX;
      if (isScrolled !== scrolledRef.current) {
        scrolledRef.current = isScrolled;
        setScrolled(isScrolled);
      }
      if (y <= TOP_THRESHOLD_PX && hiddenRef.current) {
        hiddenRef.current = false;
        setHidden(false);
      }
    };

    const onScroll = () => {
      const currentY = Math.max(
        0,
        window.scrollY || document.documentElement.scrollTop || 0
      );

      const nextScrolled = currentY > TOP_THRESHOLD_PX;
      if (nextScrolled !== scrolledRef.current) {
        scrolledRef.current = nextScrolled;
        setScrolled(nextScrolled);
      }

      if (searchOpenRef.current || menuRef.current || currentY <= TOP_THRESHOLD_PX) {
        if (hiddenRef.current) {
          hiddenRef.current = false;
          setHidden(false);
        }
        lastScrollYRef.current = currentY;
        return;
      }

      const delta = currentY - lastScrollYRef.current;
      if (Math.abs(delta) < SCROLL_DELTA_TOLERANCE) {
        return;
      }

      const nextHidden = delta > 0;
      if (nextHidden !== hiddenRef.current) {
        hiddenRef.current = nextHidden;
        setHidden(nextHidden);
      }
      lastScrollYRef.current = currentY;
    };

    syncInitial();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Reset overlays and ensure header is visible when route changes
  useEffect(() => {
    closeOverlays(true);
    if (hiddenRef.current) {
      hiddenRef.current = false;
      setHidden(false);
    }
    lastScrollYRef.current = Math.max(
      0,
      typeof window !== 'undefined' ? window.scrollY || 0 : 0
    );
  }, [pathname, closeOverlays]);

  // Close overlays on browser back/forward navigation
  useEffect(() => {
    const onPopState = () => closeOverlays(true);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [closeOverlays]);

  // Manage body scroll locking cleanly and restore on close/unmount
  useEffect(() => {
    const shouldLock = menu || searchOpen;
    document.body.style.overflow = shouldLock ? 'hidden' : '';
    if (shouldLock && hiddenRef.current) {
      hiddenRef.current = false;
      setHidden(false);
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menu, searchOpen]);

  // Auto-focus search input when overlay opens
  useEffect(() => {
    if (!searchOpen) return;
    const raf = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [searchOpen]);

  // Close search overlay or mobile drawer on Escape key, and search overlay on outside click
  useEffect(() => {
    if (!searchOpen && !menu) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeOverlays(false);
    };
    const onPointerDown = (e) => {
      if (searchOpen && headerRef.current && !headerRef.current.contains(e.target)) {
        closeOverlays(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [searchOpen, menu, closeOverlays]);

  // Live product search as user types
  useEffect(() => {
    if (!searchOpen) return;
    const term = q.trim();
    if (!term) {
      setResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        setResults(Array.isArray(data.products) ? data.products : []);
      } catch (err) {
        if (err?.name !== 'AbortError') setResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, searchOpen]);

  const submitSearch = (e) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    closeOverlays(true);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  const toggleSearch = () => {
    setMenu(false);
    setSearchOpen((prev) => !prev);
  };

  const ActionIcon = ({ href, label, children, badge }) => (
    <Link
      href={href}
      aria-label={label}
      onClick={() => closeOverlays(true)}
      className="relative flex h-9 w-9 items-center justify-center rounded-full text-flora-ink transition hover:bg-flora-petal hover:text-flora-rose sm:h-10 sm:w-10"
    >
      {children}
      {badge > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-flora-rose px-1 text-[10px] font-bold text-white animate-bloom">
          {badge}
        </span>
      )}
    </Link>
  );

  return (
    <>
      <ScrollProgress />

      {/* Search overlay backdrop rendered outside transformed header so it covers full viewport */}
      {searchOpen && (
        <div
          onClick={() => closeOverlays(false)}
          aria-hidden="true"
          className="fixed inset-0 z-[990] bg-flora-ink/35 backdrop-blur-[2px]"
        />
      )}

      {/* Complete smart hide-and-reveal header (announcement bars + main navbar) */}
      <header
        ref={headerRef}
        style={{
          transform: hidden ? 'translate3d(0, -100%, 0)' : 'translate3d(0, 0, 0)',
          transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`sticky top-0 z-[1000] w-full will-change-transform ${
          hidden ? 'pointer-events-none' : ''
        }`}
      >
        {/* Top black announcement bar */}
        <div className="hidden bg-flora-ink text-[12px] text-white/90 sm:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
            <span className="truncate font-medium tracking-wide">{topBarWelcome}</span>
            <div className="flex shrink-0 items-center gap-4">
              {locationText && (
                mapHref ? (
                  <a
                    href={mapHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-white/85 transition hover:text-flora-marigold"
                  >
                    <MapPin size={12} className="shrink-0 text-flora-marigold" />
                    <span className="max-w-[260px] truncate lg:max-w-[380px]">
                      {locationText}
                    </span>
                  </a>
                ) : (
                  <span className="flex items-center gap-1.5 text-white/85">
                    <MapPin size={12} className="shrink-0 text-flora-marigold" />
                    <span className="max-w-[260px] truncate lg:max-w-[380px]">
                      {locationText}
                    </span>
                  </span>
                )
              )}
              {settings.phone && (
                <a
                  href={`tel:+91${String(settings.phone).replace(/\D/g, '').slice(-10)}`}
                  className="flex shrink-0 items-center gap-1.5 font-medium hover:text-flora-marigold"
                >
                  <Phone size={12} className="shrink-0 text-flora-marigold" /> {settings.phone}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Pink coupon marquee bar */}
        <CouponMarquee settings={settings} />

        {/* Main opaque #FFF9F5 navbar */}
        <div
          className={`w-full bg-[#FFF9F5] transition-shadow duration-200 ${
            scrolled || searchOpen
              ? 'border-b border-flora-blush/70 shadow-[0_6px_24px_-8px_rgba(42,22,32,0.14)]'
              : 'border-b border-flora-blush/40'
          }`}
        >
          <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-4 md:h-[80px] md:gap-4">
            {/* Logo */}
            <div className="flex items-center">
              <Link
                href="/"
                onClick={() => closeOverlays(true)}
                className="flex shrink-0 items-center"
                aria-label={`${name} home`}
              >
                <img
                  src={logo}
                  alt={name}
                  className="h-11 w-auto object-contain sm:h-12 md:h-[54px]"
                />
              </Link>
            </div>

            {/* Desktop & Tablet navigation (single horizontal row, underline only on active link) */}
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-4 whitespace-nowrap md:flex lg:gap-7"
            >
              {NAV_LINKS.map((item) => {
                const isExactActive = matchesNavRoute(pathname, item.matchPaths);

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => closeOverlays(true)}
                    aria-current={isExactActive ? 'page' : undefined}
                    className={`relative py-2 text-[13px] whitespace-nowrap transition-colors duration-200 lg:text-sm ${
                      isExactActive
                        ? 'font-semibold text-[#D6336C] after:absolute after:inset-x-0 after:bottom-0.5 after:h-[2px] after:rounded-full after:bg-[#D6336C]'
                        : 'font-medium text-flora-ink hover:text-[#D6336C]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Header Action Icons: Search, Track Order, Wishlist, Cart */}
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={toggleSearch}
                aria-label={searchOpen ? 'Close search' : 'Open search'}
                aria-expanded={searchOpen}
                aria-controls="navbar-search-overlay"
                className={`flex h-9 w-9 items-center justify-center rounded-full transition sm:h-10 sm:w-10 ${
                  searchOpen
                    ? 'bg-flora-petal text-flora-rose'
                    : 'text-flora-ink hover:bg-flora-petal hover:text-flora-rose'
                }`}
              >
                {searchOpen ? <X size={20} /> : <Search size={20} />}
              </button>

              <span className="hidden sm:inline-flex">
                <ActionIcon href="/orders" label="Track order">
                  <PackageSearch size={20} />
                </ActionIcon>
              </span>

              <ActionIcon href="/wishlist" label="Wishlist" badge={wish}>
                <Heart size={20} />
              </ActionIcon>

              <ActionIcon href="/cart" label="Cart" badge={count}>
                <ShoppingBag size={20} />
              </ActionIcon>

              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-full text-flora-ink hover:bg-flora-petal md:hidden"
                onClick={() => {
                  setSearchOpen(false);
                  setMenu(true);
                }}
                aria-label="Open menu"
                aria-expanded={menu}
              >
                <Menu size={21} />
              </button>
            </div>
          </div>
        </div>

        {/* Search Overlay */}
        {searchOpen && (
          <div
            id="navbar-search-overlay"
            role="dialog"
            aria-label="Search products"
            className="absolute inset-x-0 top-full z-20 border-b border-flora-blush bg-[#FFF9F5] shadow-lift"
          >
            <div className="mx-auto max-w-3xl px-3 py-4 sm:px-4 sm:py-5">
              <form onSubmit={submitSearch} className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-flora-mute sm:left-4"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    inputMode="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search rose bouquets, combos, hampers, lilies..."
                    aria-label="Search products"
                    className="h-11 w-full rounded-full border border-flora-blush bg-white pl-9 pr-9 text-sm text-flora-ink outline-none transition focus:border-flora-rose sm:pl-10 sm:pr-10"
                  />
                  {q && (
                    <button
                      type="button"
                      onClick={() => {
                        setQ('');
                        setResults([]);
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Clear search query"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-flora-mute hover:bg-flora-petal hover:text-flora-rose"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                <button type="submit" className="btn-primary shrink-0 !px-4 !py-2.5 text-sm sm:!px-5">
                  Search
                </button>

                <button
                  type="button"
                  onClick={() => closeOverlays(false)}
                  aria-label="Close search overlay"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-flora-blush bg-white text-flora-ink transition hover:bg-flora-petal hover:text-flora-rose"
                >
                  <X size={18} />
                </button>
              </form>

              {q.trim() && (
                <div className="mt-3 max-h-[calc(100dvh-180px)] overflow-y-auto rounded-2xl border border-flora-blush bg-white p-2 sm:max-h-[60vh]">
                  {searching ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-sm text-flora-mute">
                      <Loader2 size={16} className="animate-spin text-flora-rose" />
                      <span>Searching fresh bouquets...</span>
                    </div>
                  ) : results.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-flora-mute">
                      No products found matching &ldquo;{q.trim()}&rdquo;.
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-flora-petal">
                        {results.slice(0, 8).map((p) => {
                          const firstVariant = p.variants?.[0];
                          const thumb = firstVariant?.images?.[0] || '/placeholder.png';
                          const price = p.basePrice || firstVariant?.price || 0;
                          return (
                            <Link
                              key={p._id}
                              href={`/product/${p.slug}`}
                              onClick={() => closeOverlays(true)}
                              className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#FFF9F5]"
                            >
                              <img
                                src={thumb}
                                alt={p.name}
                                className="h-14 w-12 shrink-0 rounded-xl bg-flora-petal object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-body text-sm font-medium text-flora-ink">
                                  {p.name}
                                </p>
                                <p className="mt-0.5 text-xs font-semibold text-flora-rose">
                                  {formatINR(price)}
                                </p>
                              </div>
                              <ArrowRight size={15} className="shrink-0 text-flora-mute" />
                            </Link>
                          );
                        })}
                      </div>

                      {results.length > 8 && (
                        <div className="border-t border-flora-petal px-2 pt-2">
                          <Link
                            href={`/search?q=${encodeURIComponent(q.trim())}`}
                            onClick={() => closeOverlays(true)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-flora-rose transition hover:bg-flora-petal"
                          >
                            View all {results.length} results <ArrowRight size={13} />
                          </Link>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile navigation drawer */}
      <div className={`fixed inset-0 z-[1100] md:hidden ${menu ? '' : 'pointer-events-none'}`}>
        <div
          onClick={() => setMenu(false)}
          className={`absolute inset-0 bg-flora-ink/40 backdrop-blur-sm transition-opacity duration-300 ${
            menu ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <aside
          aria-label="Mobile navigation"
          className={`absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-[#FFF9F5] shadow-lift transition-transform duration-300 ease-out ${
            menu ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex h-[70px] items-center justify-between border-b border-flora-blush/60 px-4">
            <Link
              href="/"
              onClick={() => closeOverlays(true)}
              aria-label={`${name} home`}
            >
              <img src={logo} alt={name} className="h-11 w-auto object-contain" />
            </Link>
            <button
              type="button"
              onClick={() => setMenu(false)}
              aria-label="Close menu"
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-flora-petal"
            >
              <X size={22} />
            </button>
          </div>

          <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-6">
            <div className="space-y-1">
              {NAV_LINKS.map((item) => {
                const isExactActive = matchesNavRoute(pathname, item.matchPaths);

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => closeOverlays(true)}
                    aria-current={isExactActive ? 'page' : undefined}
                    className={`flex items-center justify-between rounded-2xl px-4 py-3 font-body text-lg transition ${
                      isExactActive
                        ? 'font-semibold text-[#D6336C] underline decoration-[#D6336C] decoration-2 underline-offset-4'
                        : 'text-flora-ink hover:bg-flora-petal hover:text-flora-rose'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={16} className="opacity-60" />
                  </Link>
                );
              })}
            </div>

            <div className="my-4 h-px bg-flora-blush/60" />

            <div className="space-y-1">
              {[
                { label: 'Track Order', href: '/orders' },
                { label: 'Wishlist', href: '/wishlist' },
                { label: 'Cart', href: '/cart' },
              ].map((extra) => (
                <Link
                  key={extra.href}
                  href={extra.href}
                  onClick={() => closeOverlays(true)}
                  className="block rounded-2xl px-4 py-2.5 text-sm font-medium text-flora-mute transition hover:bg-flora-petal hover:text-flora-rose"
                >
                  {extra.label}
                </Link>
              ))}
            </div>
          </nav>

          {settings.phone && (
            <a
              href={`tel:+91${String(settings.phone).replace(/\D/g, '').slice(-10)}`}
              onClick={() => closeOverlays(true)}
              className="m-4 flex items-center justify-center gap-2 rounded-full bg-flora-rose py-3 text-sm font-semibold text-white"
            >
              <Phone size={16} /> Call {settings.phone}
            </a>
          )}
        </aside>
      </div>
    </>
  );
}
