'use client';

import { memo, useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Bell, Star, ArrowUpRight } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { getVariantTotalStock } from '@/lib/stock';
import { useWishlist } from '@/components/WhishlistContext';

const NotifyMeModal = dynamic(() => import('@/components/Notifymemodal'), { ssr: false });

// soft pastel backdrops that rotate per card so the grid feels like a flower stall
const WASHES = ['#FFEEF3', '#FFF2CC', '#E3F5EA', '#F0EAFF', '#FFE8DF'];

function ProductCard({ product, priority = false, index = 0 }) {
  const variant = product.variants?.[0];
  const image = variant?.images?.[0] || '/placeholder.png';
  const image2 = variant?.images?.[1];

  const regularPrice = product.basePrice || variant?.price || 0;
  const isDiscount = product.discountPrice != null && product.discountPrice < regularPrice;
  const price = isDiscount ? product.discountPrice : regularPrice;
  const compareAt = isDiscount ? regularPrice : variant?.compareAtPrice || 0;
  const hasOffer = compareAt > price;
  const pct = hasOffer ? Math.round(((compareAt - price) / compareAt) * 100) : 0;

  const href = product.href || `/product/${product.slug}`;
  const stock = getVariantTotalStock(variant);
  const out = stock <= 0;
  const low = !out && stock <= 5;

  const wishId = product.id ?? product._id ?? product.slug;
  const { isWishlisted, toggleWishlist } = useWishlist();
  const wished = isWishlisted(wishId);
  const [notify, setNotify] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const onHeart = useCallback((e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist(wishId); }, [toggleWishlist, wishId]);

  const badge = out
    ? { t: 'Out of Stock', c: 'bg-flora-mute text-white' }
    : low
    ? { t: `Only ${stock} left`, c: 'bg-flora-peach text-white' }
    : pct > 0
    ? { t: `${pct}% off`, c: 'bg-flora-marigold text-flora-ink' }
    : product.isBestSeller
    ? { t: 'Bestseller', c: 'bg-flora-rose text-white' }
    : null;

  const CardBody = out ? 'div' : Link;
  const cardBodyProps = out
    ? {
        'aria-disabled': 'true',
        className: 'flex h-full cursor-not-allowed flex-col select-none',
      }
    : {
        href,
        prefetch: false,
        className: 'flex h-full flex-col',
      };

  return (
    <div className="flora-glow-card group relative h-full overflow-visible rounded-3xl">
      <div className="flora-glow-surface flex h-full flex-col rounded-3xl p-1.5 sm:p-2.5">
        <div className="relative flex-1">
          <button
            type="button"
            onClick={onHeart}
            aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
            aria-pressed={wished}
            className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm backdrop-blur transition active:scale-90 sm:right-2.5 sm:top-2.5 sm:h-9 sm:w-9 sm:hover:scale-110"
          >
            <Heart
              className={`h-4 w-4 transition sm:h-[18px] sm:w-[18px] ${
                wished ? 'fill-flora-rose text-flora-rose' : 'text-[#191414]'
              }`}
            />
          </button>

          <CardBody {...cardBodyProps}>
            <div
              className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[999px] rounded-b-2xl sm:aspect-[4/5] sm:rounded-b-3xl"
              style={{ background: WASHES[index % WASHES.length] }}
            >
              {!imgLoaded && (
                <div
                  aria-hidden="true"
                  className="flora-shimmer pointer-events-none absolute inset-0 z-[1]"
                />
              )}
              <Image
                src={image}
                alt={product.name}
                fill
                sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
                quality={80}
                priority={priority}
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgLoaded(true)}
                className={`card-img card-img-main object-cover transition-opacity duration-300 ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                } ${out ? 'grayscale opacity-70' : ''}`}
              />
              {image2 && (
                <Image
                  src={image2}
                  alt=""
                  fill
                  sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
                  quality={80}
                  className="card-img card-img-alt object-cover opacity-0"
                />
              )}

              {badge && (
                <span
                  className={`absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide shadow sm:bottom-3 sm:left-3 sm:px-3 sm:py-1 sm:text-[11px] ${badge.c}`}
                >
                  {badge.t}
                </span>
              )}

              {!out && (
                <span className="pointer-events-none absolute bottom-3 right-3 hidden h-10 w-10 translate-y-3 items-center justify-center rounded-full bg-white text-flora-rose opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:flex">
                  <ArrowUpRight size={18} />
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between px-1 pb-1.5 pt-2.5 text-center sm:pb-2 sm:pt-3.5">
              <div>
                <h3 className="line-clamp-2 min-h-[2.25rem] font-display text-[13px] font-medium leading-snug text-[#191414] sm:min-h-[2.6rem] sm:text-[15px] lg:text-base">
                  {product.name}
                </h3>

                {product.rating > 0 && (
                  <div className="mt-1 flex items-center justify-center gap-1 text-[11px] text-[#777777] sm:text-xs">
                    <Star size={12} className="fill-flora-marigold text-flora-marigold sm:h-[13px] sm:w-[13px]" />
                    <span className="font-semibold text-[#191414]">{product.rating.toFixed(1)}</span>
                    {product.reviewCount > 0 && <span>({product.reviewCount})</span>}
                  </div>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-baseline justify-center gap-x-1.5 gap-y-0.5 sm:gap-x-2">
                <span className="text-sm font-bold text-[#D6336C] sm:text-lg">{formatINR(price)}</span>
                {hasOffer && (
                  <span className="text-[11px] text-[#777777] line-through sm:text-sm">{formatINR(compareAt)}</span>
                )}
              </div>
            </div>
          </CardBody>
        </div>

        {out && (
          <>
            <button
              type="button"
              onClick={() => setNotify(true)}
              className="btn-primary mt-2 flex w-full items-center justify-center gap-1.5 !py-2 text-xs sm:mt-3 sm:!py-2.5 sm:text-sm"
            >
              <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Notify me
            </button>
            {notify && <NotifyMeModal product={product} onClose={() => setNotify(false)} />}
          </>
        )}
      </div>
    </div>
  );
}

export default memo(ProductCard);
