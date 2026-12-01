import { dbConnect } from '@/lib/mongodb';
import HeroSlide from '@/models/HeroSlide';
import Settings from '@/models/Settings';

export const INITIAL_HERO_SLIDES = [
  {
    title: 'A Garden of Beautiful Moments',
    description: 'Discover the beauty of fresh flowers.',
    desktopImage: '/hero/hero-1.png',
    mobileImage: '',
    buttonLabel: 'Explore Collections',
    buttonLink: '/collections',
    displayOrder: 1,
    isActive: true,
    autoplayInterval: 6000,
    imagePositionDesktop: 'center center',
    imagePositionMobile: 'center center',
  },
  {
    title: 'Every Bloom Tells a Story',
    description: 'Find the perfect flowers for every occasion.',
    desktopImage: '/hero/hero-2.png',
    mobileImage: '',
    buttonLabel: 'Explore Collections',
    buttonLink: '/collections',
    displayOrder: 2,
    isActive: true,
    autoplayInterval: 6000,
    imagePositionDesktop: 'center center',
    imagePositionMobile: 'center center',
  },
  {
    title: 'Make Every Moment Bloom',
    description: 'Thoughtfully arranged flowers and gifts.',
    desktopImage: '/hero/hero-3.png',
    mobileImage: '',
    buttonLabel: 'Explore Collections',
    buttonLink: '/collections',
    displayOrder: 3,
    isActive: true,
    autoplayInterval: 6000,
    imagePositionDesktop: 'center center',
    imagePositionMobile: 'center center',
  },
];

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|avi)(\?|#|$)/i;
const SAFE_POS_RE = /^(center|top|bottom|left|right|\d{1,3}%)( (center|top|bottom|left|right|\d{1,3}%))?$/i;

export function sanitizeHeroHref(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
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

export function isValidHeroImageUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || VIDEO_EXT_RE.test(trimmed)) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeImagePosition(raw) {
  if (!raw || typeof raw !== 'string') return 'center center';
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  return SAFE_POS_RE.test(cleaned) ? cleaned : 'center center';
}

export function clampAutoplayInterval(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 6000;
  return Math.min(30000, Math.max(2500, Math.round(num)));
}

export async function ensureInitialHeroSlides() {
  await dbConnect();
  const settings = await Settings.findOne({ key: 'global' })
    .select('heroSlidesInitialized')
    .lean();

  if (settings?.heroSlidesInitialized) return;

  const existingCount = await HeroSlide.countDocuments();
  if (existingCount === 0) {
    await HeroSlide.insertMany(INITIAL_HERO_SLIDES);
  }

  await Settings.updateOne(
    { key: 'global' },
    { $set: { heroSlidesInitialized: true }, $setOnInsert: { key: 'global' } },
    { upsert: true }
  );
}

export async function getActiveHeroSlides() {
  await ensureInitialHeroSlides();
  const slides = await HeroSlide.find({ isActive: true })
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean();
  return JSON.parse(JSON.stringify(slides));
}

export async function getAllHeroSlides() {
  await ensureInitialHeroSlides();
  const slides = await HeroSlide.find({})
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean();
  return JSON.parse(JSON.stringify(slides));
}
