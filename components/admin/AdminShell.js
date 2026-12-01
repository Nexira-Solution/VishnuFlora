'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Package, ListTree, ShoppingCart, Boxes, Image as ImageIcon, Sparkles, BellRing,
  Clapperboard, Star, Ticket, Layers, FileBarChart, Settings as SettingsIcon, Menu, X, LogOut, Percent,
  Receipt
} from 'lucide-react';

// Design tokens: same royal purple / gold / ivory system as the rest of the site.
// Palette: #D6336C #FFB627 #FFF9F4 #2A1620 #FAD1DE
const INK = '#2A1620';        // deep purple for text
const INK_SOFT = '#7B6470';   // muted purple-grey for secondary text
const PURPLE = '#D6336C';     // royal purple: brand name, active nav item
const GOLD = '#FFB627';       // active item accent
const WASH = '#FFEEF3';       // hover fill (light lavender tint)
const LINE = '#FAD1DE';       // soft lavender borders
const PAPER = '#FFF9F4';      // ivory background

const NAV = [
  { href: '/admin',            label: 'Dashboard',       icon: LayoutDashboard },
  { href: '/admin/products',   label: 'Products',        icon: Package },
  { href: '/admin/discounts',  label: 'Discounts',       icon: Percent },
  { href: '/admin/categories', label: 'Categories',      icon: ListTree },
  { href: '/admin/orders',     label: 'Orders',          icon: ShoppingCart },
  { href: '/admin/invoices',   label: 'Invoices',        icon: Receipt },
  { href: '/admin/inventory',  label: 'Inventory',       icon: Boxes },
  { href: '/admin/notify',     label: 'Notify Requests', icon: BellRing },
  { href: '/admin/combos',     label: 'Combo Offers',    icon: Layers },
  { href: '/admin/banners',    label: 'Hero Banners',    icon: ImageIcon },
  { href: '/admin/reels',      label: 'Shop by Reels',   icon: Clapperboard },
  { href: '/admin/reviews',    label: 'Reviews',         icon: Star },
  { href: '/admin/coupons',    label: 'Coupons',         icon: Ticket },
  { href: '/admin/reports',    label: 'Sales Reports',   icon: FileBarChart },
  { href: '/admin/cofounder',  label: 'AI Cofounder',    icon: Sparkles },
  { href: '/admin/settings',   label: 'Settings',        icon: SettingsIcon },
];

export default function AdminShell({ admin, children }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  return (
    <div className="min-h-screen flex" style={{ background: PAPER }}>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: 'rgba(42,22,32,0.45)' }}
          onClick={() => setOpen(false)}
        />
      )}

      {/* Fixed Sidebar — menu list scrolls internally with hidden scrollbar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col transform transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          background: PAPER,
          borderRight: `1px solid ${LINE}`,
        }}
      >
        {/* Sidebar header with small transparent brand logo */}
        <div
          className="flex shrink-0 items-center justify-between px-4 py-3.5"
          style={{ borderBottom: `1px solid ${LINE}` }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo-transparent.png"
              alt="Vishnu Flora"
              className="h-9 w-auto shrink-0 object-contain"
            />
            <div className="flex flex-col leading-tight min-w-0">
              <span className="truncate font-semibold text-sm" style={{ color: PURPLE }}>
                Vishnu Flora
              </span>
              <span
                className="text-[10px] tracking-widest uppercase mt-0.5"
                style={{ color: INK_SOFT }}
              >
                Admin Panel
              </span>
            </div>
          </div>
          <button
            className="lg:hidden"
            onClick={() => setOpen(false)}
            style={{ color: INK_SOFT }}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Nav links with invisible scrollbar */}
        <nav className="no-scrollbar scrollbar-hide flex-1 overflow-y-auto p-3 space-y-0.5">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== '/admin' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors"
                style={{
                  borderRadius: '4px',
                  background: active ? PURPLE : 'transparent',
                  color: active ? PAPER : INK_SOFT,
                  // thin gold bar on the active item
                  boxShadow: active ? `inset 3px 0 0 ${GOLD}` : 'none',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.background = WASH;
                    e.currentTarget.style.color = INK;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = INK_SOFT;
                  }
                }}
              >
                <Icon size={17} />
                {label}
              </Link>
            );
          })}

          {/* Divider */}
          <div className="my-3" style={{ height: '1px', background: LINE }} />

          {/* Logout */}
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium w-full transition-colors"
            style={{ borderRadius: '4px', color: INK_SOFT }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = WASH;
              e.currentTarget.style.color = INK;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = INK_SOFT;
            }}
          >
            <LogOut size={17} /> Logout
          </button>
        </nav>
      </aside>

      {/* Full-width main content area offset by fixed desktop sidebar */}
      <div className="flex-1 min-w-0 w-full lg:pl-64">
        {/* Mobile topbar */}
        <header
          className="lg:hidden sticky top-0 z-30 flex items-center gap-2.5 px-4 py-2.5"
          style={{
            background: PAPER,
            borderBottom: `1px solid ${LINE}`,
          }}
        >
          <button onClick={() => setOpen(true)} style={{ color: INK }} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <img
            src="/logo-transparent.png"
            alt="Vishnu Flora"
            className="h-8 w-auto shrink-0 object-contain"
          />
          <span className="font-medium text-sm" style={{ color: PURPLE }}>
            Vishnu Flora Admin
          </span>
        </header>

        <main className="admin-typography w-full p-4 sm:p-6 lg:p-8" style={{ color: INK }}>{children}</main>
      </div>
    </div>
  );
}