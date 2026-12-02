const HEX_CLIP = 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)';
const WASHES = ['#FFEEF3', '#FFF2CC', '#E3F5EA', '#F0EAFF', '#FFE8DF'];

export function SkeletonBlock({ className = '', style }) {
  return <div aria-hidden="true" className={`flora-shimmer rounded-lg ${className}`} style={style} />;
}

export function SectionHeadingSkeleton() {
  return (
    <div aria-hidden="true" className="mb-10 flex flex-col items-center text-center sm:mb-12">
      <SkeletonBlock className="h-3 w-28 rounded-full" />
      <SkeletonBlock className="mt-3 h-9 w-64 rounded-full sm:h-11 sm:w-80" />
    </div>
  );
}

export function CategoryHoneycombSkeleton() {
  const cols = [0, 1, 2, 3, 4];

  return (
    <div aria-hidden="true" className="w-full overflow-hidden py-6 sm:py-8">
      <div className="mx-auto flex items-center justify-center">
        {cols.map((colIdx) => {
          const offsetClass = colIdx % 2 === 0 ? 'translate-y-10 sm:translate-y-14' : '';
          return (
            <div
              key={colIdx}
              className={`-mx-4 flex flex-col gap-2.5 sm:-mx-5 sm:gap-3 ${offsetClass}`}
            >
              {[0, 1].map((rowIdx) => (
                <div
                  key={rowIdx}
                  className="flora-shimmer h-[126px] w-[146px] shrink-0 sm:h-[164px] sm:w-[190px] lg:h-[195px] lg:w-[225px]"
                  style={{ clipPath: HEX_CLIP, WebkitClipPath: HEX_CLIP }}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProductCardSkeleton({ index = 0 }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col rounded-3xl border border-[#FAD1DE]/60 bg-white/80 p-1.5 sm:p-2.5"
    >
      <div
        className="flora-shimmer aspect-[3/4] w-full rounded-t-[999px] rounded-b-2xl sm:aspect-[4/5] sm:rounded-b-3xl"
        style={{ backgroundColor: WASHES[index % WASHES.length] }}
      />
      <div className="flex flex-1 flex-col items-center px-2 pb-2 pt-3 text-center sm:pt-3.5">
        <SkeletonBlock className="h-3.5 w-4/5 rounded-full" />
        <SkeletonBlock className="mt-2 h-3.5 w-3/5 rounded-full" />
        <SkeletonBlock className="mt-3 h-4 w-20 rounded-full" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 8,
  className = 'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 sm:gap-x-6 lg:gap-x-8',
}) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} index={i} />
      ))}
    </div>
  );
}

export function ProductRailSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className={i >= 2 ? 'hidden sm:block' : i >= 3 ? 'hidden lg:block' : ''}>
          <ProductCardSkeleton index={i} />
        </div>
      ))}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading store">
      {/* Hero Banner Skeleton */}
      <div className="hero-box flora-shimmer mx-2 mt-2 rounded-[2rem] sm:mx-4 lg:mx-auto lg:max-w-[1600px]" />

      {/* Shop by Category Honeycomb Skeleton */}
      <section className="mx-auto w-full py-12 sm:py-16">
        <div className="px-4">
          <SectionHeadingSkeleton />
        </div>
        <CategoryHoneycombSkeleton />
      </section>

      {/* Bestsellers / Products Rail Skeleton */}
      <section className="mx-auto w-full max-w-[1600px] px-4 py-8 md:px-6 lg:px-10 lg:py-12">
        <SectionHeadingSkeleton />
        <ProductRailSkeleton />
        <div className="mt-10 flex justify-center">
          <SkeletonBlock className="h-11 w-48 rounded-full" />
        </div>
      </section>

      {/* Special Offers Skeleton */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12">
        <SectionHeadingSkeleton />
        <ProductGridSkeleton count={4} className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-8 lg:grid-cols-4" />
      </section>

      {/* Shop by Reels Skeleton */}
      <section className="border-t border-[#FAD1DE]/70 bg-[#FFF9F4] py-16">
        <div className="mx-auto max-w-6xl px-4">
          <SectionHeadingSkeleton />
          <div className="flex gap-4 overflow-hidden sm:gap-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="min-w-[150px] shrink-0 sm:min-w-[180px]">
                <SkeletonBlock className="aspect-[9/16] w-full rounded-none" />
                <SkeletonBlock className="mx-auto mt-3 h-3 w-28 rounded-full" />
                <div className="mt-2 flex justify-center gap-2">
                  <SkeletonBlock className="h-6 w-16 rounded-full" />
                  <SkeletonBlock className="h-6 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function CatalogPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading products" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      {/* Header + Toolbar */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SkeletonBlock className="h-3 w-24 rounded-full" />
          <SkeletonBlock className="mt-2.5 h-9 w-56 rounded-full sm:h-11 sm:w-72" />
          <SkeletonBlock className="mt-2 h-3.5 w-36 rounded-full" />
        </div>
        <div className="flex gap-3">
          <SkeletonBlock className="h-10 w-28 rounded-full lg:hidden" />
          <SkeletonBlock className="h-10 w-44 rounded-full" />
        </div>
      </div>

      {/* Desktop sidebar + product grid */}
      <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden space-y-6 rounded-2xl border border-[#FAD1DE]/70 bg-white/70 p-5 lg:block">
          <SkeletonBlock className="h-5 w-28 rounded-full" />
          <div className="space-y-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-4 w-full rounded-full" />
            ))}
          </div>
          <SkeletonBlock className="h-px w-full" />
          <SkeletonBlock className="h-5 w-24 rounded-full" />
          <SkeletonBlock className="h-10 w-full rounded-xl" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-7 w-16 rounded-full" />
            ))}
          </div>
        </aside>

        <ProductGridSkeleton
          count={8}
          className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4 sm:gap-x-6"
        />
      </div>
    </div>
  );
}

export function CategoryPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading category" className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
      <SkeletonBlock className="mb-5 h-3.5 w-44 rounded-full" />

      <div className="mb-8 flex flex-col items-start gap-3">
        <SkeletonBlock className="h-9 w-64 rounded-full sm:h-11 sm:w-80" />
        <SkeletonBlock className="h-4 w-80 max-w-full rounded-full" />
        <div className="mt-2 flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-8 w-24 rounded-full" />
          ))}
        </div>
      </div>

      <div className="mb-6 flex items-center justify-between gap-3">
        <SkeletonBlock className="h-4 w-28 rounded-full" />
        <SkeletonBlock className="h-10 w-44 rounded-full" />
      </div>

      <ProductGridSkeleton count={8} className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 sm:gap-6" />
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading product" className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8">
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-12 lg:gap-16">
        {/* Gallery */}
        <div>
          <SkeletonBlock className="aspect-[4/5] w-full rounded-[4px]" />
          <div className="mt-3 hidden gap-3 sm:flex">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-[60px] w-12 rounded-[3px]" />
            ))}
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-col">
          <SkeletonBlock className="h-3 w-28 rounded-full" />
          <SkeletonBlock className="mt-3 h-9 w-4/5 rounded-full sm:h-10" />
          <SkeletonBlock className="mt-2 h-4 w-36 rounded-full" />
          <SkeletonBlock className="mt-5 h-8 w-32 rounded-full" />

          <div className="mt-8 space-y-4 border-t border-[#FAD1DE]/60 pt-8">
            <SkeletonBlock className="h-4 w-20 rounded-full" />
            <div className="flex gap-2.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-10 w-24 rounded-lg" />
              ))}
            </div>
            <SkeletonBlock className="h-4 w-24 rounded-full" />
            <div className="flex gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-9 w-16 rounded-md" />
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <SkeletonBlock className="h-12 w-full rounded-[4px]" />
            <SkeletonBlock className="h-12 w-full rounded-[4px]" />
          </div>

          <div className="mt-8 space-y-2.5 border-t border-[#FAD1DE]/60 pt-6">
            <SkeletonBlock className="h-3.5 w-full rounded-full" />
            <SkeletonBlock className="h-3.5 w-5/6 rounded-full" />
            <SkeletonBlock className="h-3.5 w-2/3 rounded-full" />
          </div>
        </div>
      </div>

      {/* Related Products Skeleton */}
      <section className="mt-16 sm:mt-24">
        <SkeletonBlock className="mb-2 h-8 w-52 rounded-full" />
        <SkeletonBlock className="mb-6 h-4 w-64 rounded-full" />
        <ProductGridSkeleton count={4} className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6" />
      </section>
    </div>
  );
}

export function OrderListSkeleton({ count = 2 }) {
  return (
    <div aria-busy="true" aria-label="Searching orders" className="mt-6 space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-[4px] border border-[#FAD1DE]/70 bg-white/70 p-4">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-3.5 w-24 rounded-full" />
            <SkeletonBlock className="h-5 w-20 rounded-[3px]" />
          </div>
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-14 w-12 shrink-0 rounded-[3px]" />
            <div className="flex-1 space-y-2">
              <SkeletonBlock className="h-3.5 w-2/3 rounded-full" />
              <SkeletonBlock className="h-3 w-1/3 rounded-full" />
            </div>
          </div>
          <div className="flex justify-between border-t border-[#FAD1DE]/50 pt-3">
            <SkeletonBlock className="h-3.5 w-24 rounded-full" />
            <SkeletonBlock className="h-4 w-16 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
