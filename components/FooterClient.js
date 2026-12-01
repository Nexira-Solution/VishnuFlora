'use client';
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail } from 'lucide-react';

const DEFAULT_SHOP_LINKS = [
  { label: 'All Bouquets', route: '/bouquets' },
  { label: 'Combo Offers', route: '/combo' },
  { label: 'Gift Hampers', route: '/gift-hampers' },
];

const DEFAULT_HELP_LINKS = [
  { label: 'Track Order', route: '/orders' },
  { label: 'Wishlist', route: '/wishlist' },
  { label: 'Offers', route: '/discounts' },
  { label: 'Events & Bulk Orders', route: '/bulk-enquiries' },
];

const DEFAULT_DESCRIPTION = [
  'Every bloom tells a story of love and joy.',
  'Fresh handcrafted bouquets, delivered with care.',
].join('\n');

function safeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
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

function sanitizeInternalRoute(route) {
  if (!route || typeof route !== 'string') return '';
  const trimmed = route.trim();
  if (trimmed.startsWith('/')) return trimmed;
  return '';
}

export default function FooterClient({ initialSettings = null }) {
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(!initialSettings);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/settings', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.settings) {
          setSettings((prev) => ({ ...(prev || {}), ...data.settings }));
        }
      })
      .catch(() => {
        // Keep cached initialSettings fallback on error
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const currentYear = new Date().getFullYear();

  const view = useMemo(() => {
    const s = settings || {};
    const storeName = (s.storeName || 'Vishnu Flora').trim();
    const rawLogo = (s.footerLogo || s.logo || '').trim();
    const logo =
      !rawLogo || rawLogo === '/logo.jpeg' || rawLogo === '/logo.svg'
        ? '/logo-transparent.png'
        : rawLogo;
    const description = (s.footerDescription || DEFAULT_DESCRIPTION).trim();

    const bg = /^#[0-9a-f]{3,8}$/i.test(s.footerBg || '') ? s.footerBg : '#FFF0F5';
    const primaryText = /^#[0-9a-f]{3,8}$/i.test(s.footerTextColor || '')
      ? s.footerTextColor
      : '#35252B';
    const accent = /^#[0-9a-f]{3,8}$/i.test(s.footerAccentColor || '')
      ? s.footerAccentColor
      : '#D6336C';

    const configuredShop = Array.isArray(s.shopLinks)
      ? s.shopLinks
          .filter((l) => l && l.enabled !== false && l.label && sanitizeInternalRoute(l.route))
          .map((l) => ({ label: String(l.label).trim(), route: sanitizeInternalRoute(l.route) }))
          .slice(0, 3)
      : [];
    const shopLinks = configuredShop.length > 0 ? configuredShop : DEFAULT_SHOP_LINKS;

    const configuredHelp = Array.isArray(s.helpLinks)
      ? s.helpLinks
          .filter((l) => l && l.enabled !== false && l.label && sanitizeInternalRoute(l.route))
          .map((l) => ({ label: String(l.label).trim(), route: sanitizeInternalRoute(l.route) }))
      : [];
    const helpLinks = configuredHelp.length > 0 ? configuredHelp : DEFAULT_HELP_LINKS;

    const address = String(s.address || '').trim();
    const phone = String(s.phone || '').trim();
    const phoneDigits = phone.replace(/\D/g, '').slice(-10);
    const email = String(s.email || '').trim();
    const mapUrl = safeHttpUrl(s.mapUrl);

    const developerCredit = String(s.developerCredit || 'Crafted by Nexira Solutions').trim();
    const developerUrl = safeHttpUrl(s.developerUrl);

    return {
      storeName,
      logo,
      description,
      bg,
      primaryText,
      accent,
      shopLinks,
      helpLinks,
      address,
      phone,
      phoneDigits,
      email,
      mapUrl,
      developerCredit,
      developerUrl,
    };
  }, [settings]);

  if (loading && !settings) {
    return (
      <footer
        className="relative mt-24 w-full bg-[#FFF0F5]"
        aria-label="Site footer loading"
      >
        <div className="mx-auto max-w-7xl px-6 py-14">
          <div className="h-32 animate-pulse rounded-2xl bg-[#F1DDE5]/40" />
        </div>
      </footer>
    );
  }

  return (
    <footer
      className="relative mt-24 w-full overflow-x-clip"
      style={{
        backgroundColor: view.bg,
        color: view.primaryText,
        '--footer-accent': view.accent,
      }}
    >
      {/* Scalloped petal top edge matching boutique visual identity */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -top-[39px] left-0 h-10 w-full"
        style={{ color: view.bg }}
      >
        <path
          fill="currentColor"
          d="M0 40V20c25 0 25-20 50-20s25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20 25-20 50-20 25 20 50 20V40z"
        />
      </svg>

      {/* Main Multi-Column Content */}
      <div className="mx-auto max-w-7xl px-6 pb-12 pt-14 sm:pt-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Transparent Brand Logo & Centered Two-Line Description */}
          <div className="flex flex-col items-center justify-center text-center sm:col-span-2 lg:col-span-5">
            <Link
              href="/"
              aria-label={`${view.storeName} home`}
              className="inline-flex items-center justify-center animate-[fadeIn_400ms_ease-out] motion-reduce:animate-none"
            >
              <img
                src={view.logo}
                alt={view.storeName}
                className="h-auto w-[136px] object-contain sm:w-[160px]"
              />
            </Link>

            {view.description && (
              <p className="mt-4 max-w-[380px] whitespace-pre-line text-center text-[13.5px] font-normal leading-[1.7] text-[#77636C]">
                {view.description}
              </p>
            )}
          </div>

          {/* Column 2: Shop (minimal, max 3 links) */}
          <div className="lg:col-span-2">
            <h3
              className="font-body text-[17px] font-semibold tracking-tight"
              style={{ color: view.primaryText }}
            >
              Shop
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#77636C]">
              {view.shopLinks.map((item) => (
                <li key={item.route + item.label}>
                  <Link
                    href={item.route}
                    className="inline-block transition-colors duration-200 hover:text-[var(--footer-accent)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Help */}
          <div className="lg:col-span-2">
            <h3
              className="font-body text-[17px] font-semibold tracking-tight"
              style={{ color: view.primaryText }}
            >
              Help
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#77636C]">
              {view.helpLinks.map((item) => (
                <li key={item.route + item.label}>
                  <Link
                    href={item.route}
                    className="inline-block transition-colors duration-200 hover:text-[var(--footer-accent)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Visit Us */}
          <div className="sm:col-span-2 lg:col-span-3">
            <h3
              className="font-body text-[17px] font-semibold tracking-tight"
              style={{ color: view.primaryText }}
            >
              Visit Us
            </h3>
            <ul className="mt-4 space-y-3.5 text-sm text-[#77636C]">
              {view.address && (
                <li className="flex items-start gap-3">
                  <MapPin
                    size={18}
                    className="mt-0.5 shrink-0"
                    style={{ color: view.accent }}
                  />
                  {view.mapUrl ? (
                    <a
                      href={view.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="leading-relaxed transition-colors duration-200 hover:text-[#D6336C]"
                    >
                      {view.address}
                    </a>
                  ) : (
                    <span className="leading-relaxed">{view.address}</span>
                  )}
                </li>
              )}

              {view.phone && (
                <li className="flex items-center gap-3">
                  <Phone size={18} className="shrink-0 text-[#2E8B57]" />
                  <a
                    href={`tel:${view.phoneDigits.length === 10 ? `+91${view.phoneDigits}` : view.phone}`}
                    className="transition-colors duration-200 hover:text-[#D6336C]"
                  >
                    {view.phone}
                  </a>
                </li>
              )}

              {view.email && (
                <li className="flex items-center gap-3">
                  <Mail size={18} className="shrink-0 text-[#FF8A65]" />
                  <a
                    href={`mailto:${view.email}`}
                    className="break-all transition-colors duration-200 hover:text-[#D6336C]"
                  >
                    {view.email}
                  </a>
                </li>
              )}
            </ul>

            {view.mapUrl && (
              <a
                href={view.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center justify-center rounded-full border border-[var(--footer-accent)] bg-transparent px-5 py-2.5 text-sm font-medium text-[var(--footer-accent)] transition-colors duration-200 hover:bg-[var(--footer-accent)] hover:text-white"
              >
                Get Directions
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Copyright Section */}
      <div className="border-t border-[#F1DDE5] px-6 py-[18px]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-center text-xs text-[#77636C] sm:flex-row sm:text-left">
          <p>
            © {currentYear} {view.storeName}. Handcrafted with love in Chennai.
          </p>

          <p>
            {view.developerCredit.toLowerCase().includes('nexira solutions') ? (
              <>
                Crafted by{' '}
                {view.developerUrl ? (
                  <a
                    href={view.developerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#35252B] transition-colors duration-200 hover:text-[#D6336C]"
                  >
                    Nexira Solutions
                  </a>
                ) : (
                  <span className="font-medium text-[#35252B]">Nexira Solutions</span>
                )}
              </>
            ) : view.developerUrl ? (
              <a
                href={view.developerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#35252B] transition-colors duration-200 hover:text-[#D6336C]"
              >
                {view.developerCredit}
              </a>
            ) : (
              <span className="font-medium text-[#35252B]">{view.developerCredit}</span>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
