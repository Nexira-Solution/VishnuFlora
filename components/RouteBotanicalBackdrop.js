'use client';

import { usePathname } from 'next/navigation';
import BotanicalBackdrop from '@/components/BotanicalBackdrop';

function resolveVariant(pathname) {
  if (!pathname || pathname === '/') return null; // Homepage renders home backdrop below HeroSection
  if (pathname.startsWith('/bulk-enquir')) return null; // Uses dedicated 'bulk' theme in page
  if (pathname.startsWith('/invoice') || pathname.startsWith('/courier-bill')) return null; // Keep bills print-clean

  if (pathname.startsWith('/bouquets')) return 'bouquets';
  if (pathname.startsWith('/gift-hampers')) return 'gift-hampers';
  if (pathname.startsWith('/combos') || pathname.startsWith('/combo')) return 'combos';
  if (pathname.startsWith('/category')) return 'category';
  if (pathname.startsWith('/discounts')) return 'discounts';
  if (pathname.startsWith('/product/')) return 'product';
  if (pathname.startsWith('/products') || pathname.startsWith('/collections')) return 'collections';
  if (
    pathname.startsWith('/cart') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/order-success')
  ) {
    return 'cart';
  }
  if (
    pathname.startsWith('/wishlist') ||
    pathname.startsWith('/orders') ||
    pathname.startsWith('/search')
  ) {
    return 'wishlist';
  }

  return 'collections';
}

export default function RouteBotanicalBackdrop() {
  const pathname = usePathname();
  const variant = resolveVariant(pathname);
  if (!variant) return null;

  return <BotanicalBackdrop variant={variant} />;
}
