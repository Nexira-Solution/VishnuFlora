import Link from 'next/link';
import { Truck, Flower2, Clock, MapPin, Phone, MessageCircle, Sparkles } from 'lucide-react';
import { dbConnect } from '@/lib/mongodb';
import Product from '@/models/Product';
import Review from '@/models/Review';
import Category from '@/models/Category';
import Reel from '@/models/Reel';
import HeroSection from '@/components/HeroSection';
import ProductCard from '@/components/ProductCard';
import ProductRail from '@/components/ProductRail';
import ReviewSection from '@/components/ReviewSection';
import ReelsSection from '@/components/ReelsSection';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import FloatingPetals from '@/components/FloatingPetals';
import BotanicalBackdrop from '@/components/BotanicalBackdrop';
import CategoryPetalGallery from '@/components/CategoryPetalGallery';
import { formatINR } from '@/lib/utils';
import { toCardProduct } from '@/lib/cardProduct';
import { liveDiscountQuery } from '@/lib/discount';
import { getSiteSettings } from '@/lib/getSettings';
import { getActiveHeroSlides } from '@/lib/heroSlides';

// ISR: built once, refreshed in the background every 10 minutes.
export const revalidate = 600;

const WASHES = ['#FFEEF3', '#FFF2CC', '#E3F5EA', '#F0EAFF', '#FFE8DF'];

async function getData() {
  await dbConnect();
  const [heroSlides, bestsellers, newArrivals, discountProducts, reviews, categories, reels, total] = await Promise.all([
    getActiveHeroSlides(),
    Product.find({ isActive: true, isBestSeller: true }).sort({ soldCount: -1 }).limit(10).lean(),
    Product.find({ isActive: true, isActiveSeller: true }).sort({ createdAt: -1 }).limit(8).lean(),
    Product.find({ isActive: true, ...liveDiscountQuery() }).sort({ createdAt: -1 }).limit(4).lean(),
    Review.find({ isApproved: true, isFeatured: true }).populate('product', 'name').limit(10).lean(),
    Category.find({ isActive: true, parent: null }).sort({ sortOrder: 1, name: 1 }).lean(),
    Reel.find({ isActive: true }).sort({ createdAt: -1 }).populate('product', 'name slug').limit(10).lean(),
    Product.countDocuments({ isActive: true }),
  ]);
  return JSON.parse(JSON.stringify({ heroSlides, bestsellers, newArrivals, discountProducts, reviews, categories, reels, total }));
}

export default async function HomePage() {
  const [d, settings] = await Promise.all([getData(), getSiteSettings()]);
  const { heroSlides, bestsellers, newArrivals, discountProducts, reviews, categories, reels } = d;

  const showcase = bestsellers.length >= 4 ? bestsellers : newArrivals; // rail never looks empty
  const spotlight = (bestsellers[0] || newArrivals[0]);
  const spotImg = spotlight?.variants?.[0]?.images?.[0];

  return (
    <div className="overflow-x-hidden">
      <HeroSection slides={heroSlides} siteName={settings.storeName} />

      <div className="relative overflow-x-clip">
        <BotanicalBackdrop variant="home" />
        <div className="relative z-10 pb-8">

      {/* ───────── Categories: honeycomb gallery ───────── */}
      {categories.length > 0 && (
        <section className="box-border w-full [overflow-x:clip] overflow-y-visible py-[28px] md:py-[36px] lg:py-[48px]">
          <Reveal className="mb-8 w-full max-w-full overflow-visible text-center sm:mb-10 lg:mb-12">
            <span className="block text-xs font-semibold uppercase tracking-[0.25em] text-flora-leaf">
              PICK YOUR MOOD
            </span>
            <h2 className="mt-2 w-full max-w-full overflow-visible whitespace-normal font-display text-[32px] font-semibold leading-[1.15] text-[#211419] md:text-[42px] lg:text-[56px]">
              Shop by{' '}
              <span
                className="text-bloom italic"
                style={{
                  backgroundImage: 'linear-gradient(100deg, #D93675 0%, #F4A34A 100%)',
                }}
              >
                category
              </span>
            </h2>
          </Reveal>
          <CategoryPetalGallery initialCategories={categories} />
        </section>
      )}

      {/* ───────── Bestsellers: infinite carousel + Explore all ───────── */}
      {showcase.length > 0 && (
        <section className="mx-auto box-border w-full max-w-[1600px] [overflow-x:clip] overflow-y-visible px-[16px] py-[28px] md:px-[24px] md:py-[36px] lg:px-[40px] lg:py-[48px]">
          <SectionHeading eyebrow={bestsellers.length >= 4 ? 'Loved by Chennai' : 'Fresh in'} title={bestsellers.length >= 4 ? 'Our' : 'Latest'} accent={bestsellers.length >= 4 ? 'bestsellers' : 'bouquets'} />
          <ProductRail products={showcase.map((p) => toCardProduct(p))} />
          <div className="mt-10 text-center">
            <Link href="/products" className="btn-outline inline-block">Explore all Products</Link>
          </div>
        </section>
      )}

      {/* ───────── Spotlight split: image left, promises right ───────── */}
      {spotImg && (
        <section className="relative mx-2 mt-24 flex min-h-[90svh] items-center overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-flora-mint via-flora-cream to-flora-sun py-12 sm:mx-4 sm:mt-32 sm:py-16 lg:mx-auto lg:max-w-7xl">
          <FloatingPetals />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 lg:grid-cols-2">
            <Reveal from="left" className="relative mx-auto w-full max-w-md">
              <div aria-hidden className="absolute -right-5 -top-5 h-full w-full rotate-6 rounded-[3rem] bg-flora-blush" />
              <img src={spotImg} alt={spotlight.name} loading="lazy" className="relative aspect-[4/5] w-full rounded-[3rem] object-cover shadow-lift" />
              <Link href={`/product/${spotlight.slug}`} className="absolute -bottom-5 left-1/2 w-[calc(100%_-_1.5rem)] -translate-x-1/2 rounded-2xl bg-white px-5 py-3 shadow-lift transition hover:-translate-y-1 sm:-left-8 sm:w-auto sm:translate-x-0">
                <span className="block text-xs uppercase tracking-widest text-flora-mute">Florist's pick</span>
                <span className="block font-display text-lg font-semibold">{spotlight.name}</span>
                <span className="font-bold text-flora-rose">{formatINR(spotlight.basePrice)}</span>
              </Link>
            </Reveal>

            <div>
              <Reveal>
                <span className="text-xs font-semibold uppercase tracking-[0.25em] text-flora-leaf">Why {settings.storeName}</span>
                <h2 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">Made fresh, <span className="text-bloom italic">sent with love</span></h2>
              </Reveal>
              <div className="mt-10 space-y-6">
                {[
                  { Icon: Flower2, c: 'bg-flora-petal text-flora-rose', t: 'Fresh-cut daily', s: 'Stems picked each morning, never stored for days.' },
                  { Icon: Truck, c: 'bg-flora-sun text-[#8A5A00]', t: 'Fast delivery', s: settings.deliveryNote || 'Same-day delivery across Chennai.' },
                  { Icon: Sparkles, c: 'bg-flora-lilac text-[#6D4FD6]', t: 'Hand-wrapped', s: 'Every bouquet is arranged by our florists.' },
                ].map(({ Icon, c, t, s }, k) => (
                  <Reveal key={t} delay={k * 140} from="right" className="flex items-start gap-4">
                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${c}`}><Icon size={26} /></span>
                    <div><h3 className="font-display text-xl font-semibold">{t}</h3><p className="mt-0.5 text-flora-mute">{s}</p></div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ───────── Discount offers ───────── */}
      {discountProducts.length > 0 && (
        <section className="mx-auto mt-24 max-w-7xl px-4 py-14 sm:mt-32 sm:px-10">
          <SectionHeading eyebrow="Limited time" title="Special" accent="offers" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-8 lg:grid-cols-4">
            {discountProducts.map((p, k) => (
              <Reveal key={p._id} delay={k * 90}><ProductCard product={toCardProduct(p, { discount: true })} index={k + 1} /></Reveal>
            ))}
          </div>
          <div className="mt-10 text-center"><Link href="/discounts" className="btn-outline inline-block">View all offers</Link></div>
        </section>
      )}

      <ReelsSection reels={reels} instagram={settings.instagram} />
      <ReviewSection reviews={reviews} />

      {/* ───────── Visit us ───────── */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:pt-32">
        <Reveal variant="fade" from="zoom" className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-flora-rose via-[#E8588A] to-flora-peach p-8 text-white sm:p-14">
          <FloatingPetals />
          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">Drop by our <span className="inline-block pr-2 italic">flower shop</span></h2>
              <p className="mt-4 flex gap-2 text-white/90"><MapPin className="mt-1 shrink-0" size={20} />{settings.address}</p>
              {settings.openingHours && <p className="mt-2 flex gap-2 text-white/90"><Clock className="mt-1 shrink-0" size={20} />{settings.openingHours}</p>}
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              {settings.phone && <a href={`tel:+91${String(settings.phone).replace(/\D/g, '').slice(-10)}`} className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-flora-rose transition hover:scale-105"><Phone size={18} /> Call {settings.phone}</a>}
              {settings.whatsapp && <a href={`https://wa.me/${String(settings.whatsapp).replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 font-semibold text-white transition hover:scale-105"><MessageCircle size={18} /> WhatsApp</a>}
              <a href={settings.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address || '')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border-2 border-white/80 px-6 py-3 font-semibold transition hover:bg-white hover:text-flora-rose">Directions</a>
            </div>
          </div>
        </Reveal>
      </section>
        </div>
      </div>
    </div>
  );
}