'use client';

import { useEffect, useRef } from 'react';

// Scroll-reveal wrapper. Adds the `.in` class once the element enters the
// viewport (CSS lives in globals.css). One IntersectionObserver per element,
// disconnected after the first reveal, so it is very light.
//   <Reveal delay={120} from="left">...</Reveal>
//   from: 'up' (default) | 'left' | 'right' | 'zoom'
//   variant="clip" -> arch "curtain" reveal for images
export default function Reveal({
  as: Tag = 'div',
  delay = 0,
  from = 'up',
  variant = 'fade',
  className = '',
  children,
  ...rest
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('in');
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('in');
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-from={from}
      style={{ '--d': `${delay}ms` }}
      className={`${variant === 'clip' ? 'clip-reveal' : 'reveal'} ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
