'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Fixed 3px top reading progress bar (#E1306C) reflecting exact page scroll percentage.
 * Remains visible even when the smart navbar slides out of view.
 */
export default function ScrollProgress() {
  const barRef = useRef(null);
  const pathname = usePathname();

  useEffect(() => {
    const updateProgress = () => {
      if (!barRef.current) return;
      const doc = document.documentElement;
      const scrollY = window.scrollY || doc.scrollTop || 0;
      const scrollableHeight = doc.scrollHeight - window.innerHeight;
      const pct =
        scrollableHeight > 0
          ? Math.min(100, Math.max(0, (scrollY / scrollableHeight) * 100))
          : 0;

      barRef.current.style.transform = `scaleX(${pct / 100})`;
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateProgress);
      ro.observe(document.documentElement);
    }

    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
      if (ro) ro.disconnect();
    };
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-[9999] h-[3px] w-full rounded-none bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left rounded-none"
        style={{
          transform: 'scaleX(0)',
          backgroundColor: '#E1306C',
          boxShadow: 'none',
        }}
      />
    </div>
  );
}
