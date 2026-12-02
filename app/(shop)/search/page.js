'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import { ProductGridSkeleton } from '@/components/Skeletons';

function SearchResults() {
  const params = useSearchParams();
  const q = params.get('q') || '';
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(q)}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 mb-1">Search results for "{q}"</h1>
      <p className="text-neutral-400 text-sm mb-6">{products.length} products found</p>

      {loading ? (
        <ProductGridSkeleton count={8} className="grid grid-cols-2 sm:grid-cols-4 gap-4" />
      ) : products.length === 0 ? (
        <p className="text-neutral-400 py-10 text-center">No products matched your search.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="h-7 w-56 rounded-full flora-shimmer mb-2" />
          <div className="h-4 w-32 rounded-full flora-shimmer mb-6" />
          <ProductGridSkeleton count={8} className="grid grid-cols-2 sm:grid-cols-4 gap-4" />
        </div>
      }
    >
      <SearchResults />
    </Suspense>
  );
}