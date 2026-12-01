'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';

const WishlistContext = createContext(null);
const STORAGE_KEY = 'lb_wishlist_v1';

function normalizeWishlistIds(ids) {
  if (!Array.isArray(ids)) return [];

  const normalized = ids
    .map((item) => {
      if (typeof item === 'string' || typeof item === 'number') return String(item);
      if (item && typeof item === 'object') {
        const id = item._id ?? item.id;
        return id == null ? '' : String(id);
      }
      return '';
    })
    .filter(Boolean);

  return [...new Set(normalized)];
}

// Palette: #D6336C #FFB627 #FFF9F4 #2A1620 #FAD1DE
const toastStyle = {
  fontSize: '13px',
  fontWeight: 600,
  color: '#2A1620',
  background: '#FFF9F4',
  borderRadius: '4px',
  padding: '10px 14px',
  boxShadow: '0 2px 12px rgba(42,22,32,0.12)',
  borderLeft: '3px solid #FFB627',
};

export function WishlistProvider({ children }) {
  const [wishlist, setWishlist] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setWishlist(normalizeWishlistIds(JSON.parse(raw)));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlist));
  }, [wishlist, loaded]);

  const addToWishlist = useCallback((productId) => {
    const id = normalizeWishlistIds([productId])[0];
    if (!id) return;
    setWishlist((prev) => normalizeWishlistIds([...prev, id]));
    toast.success('Added to wishlist', {
      style: toastStyle,
      iconTheme: { primary: '#D6336C', secondary: '#FFF9F4' },
    });
  }, []);

  const removeFromWishlist = useCallback((productId) => {
    const id = normalizeWishlistIds([productId])[0];
    setWishlist((prev) => prev.filter((savedId) => savedId !== id));
    toast('Removed from wishlist', { icon: '💔', style: { ...toastStyle, borderLeftColor: '#FAD1DE' } });
  }, []);

  const toggleWishlist = useCallback((productId) => {
    const id = normalizeWishlistIds([productId])[0];
    if (!id) return;
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((savedId) => savedId !== id) : normalizeWishlistIds([...prev, id])
    );
  }, []);

  const isWishlisted = useCallback(
    (productId) => wishlist.includes(normalizeWishlistIds([productId])[0]),
    [wishlist]
  );
  const reconcileWishlist = useCallback((validIds) => {
    const valid = new Set(normalizeWishlistIds(validIds));
    setWishlist((prev) => {
      const reconciled = prev.filter((id) => valid.has(id));
      return reconciled.length === prev.length ? prev : reconciled;
    });
  }, []);

  return (
    <WishlistContext.Provider
      value={{ wishlist, addToWishlist, removeFromWishlist, toggleWishlist, isWishlisted, reconcileWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}