import { dbConnect } from '@/lib/mongodb';
import Banner from '@/models/Banner';

export function sanitizeHref(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** Whitelist incoming fields. Only keys present in `body` are returned. */
export function pickSlideFields(body = {}) {
  const out = {};

  if ('desktopImage' in body) out.desktopImage = str(body.desktopImage);
  if ('desktopImageMeta' in body && body.desktopImageMeta && typeof body.desktopImageMeta === 'object') {
    out.desktopImageMeta = body.desktopImageMeta;
  }

  if ('title' in body) out.title = str(body.title);
  if ('description' in body) out.description = str(body.description);
  if ('buttonLabel' in body) out.buttonLabel = str(body.buttonLabel);
  if ('buttonLink' in body) out.buttonLink = sanitizeHref(body.buttonLink);

  if ('imagePositionDesktop' in body) {
    out.imagePositionDesktop = str(body.imagePositionDesktop) || 'center center';
  }
  if ('imagePositionMobile' in body) {
    out.imagePositionMobile = str(body.imagePositionMobile) || 'center center';
  }

  if ('displayOrder' in body) {
    const n = Number(body.displayOrder);
    out.displayOrder = Number.isFinite(n) ? n : 0;
  }
  if ('autoplayInterval' in body) {
    const n = Number(body.autoplayInterval);
    out.autoplayInterval = Math.min(30000, Math.max(2500, Number.isFinite(n) && n > 0 ? n : 6000));
  }
  if ('isActive' in body) out.isActive = Boolean(body.isActive);

  return out;
}

/** Maps old and new banner documents to one shape (old `image` becomes `desktopImage`) */
export function serializeSlide(d) {
  return {
    _id: String(d._id),
    title: d.title || '',
    description: d.description || d.subtitle || '',
    desktopImage: d.desktopImage || d.image || '',
    desktopImageMeta: d.desktopImageMeta,
    buttonLabel: d.buttonLabel || d.buttonText || '',
    buttonLink: sanitizeHref(d.buttonLink || d.link),
    displayOrder: Number(d.displayOrder ?? d.sortOrder ?? 0),
    autoplayInterval: d.autoplayInterval || 6000,
    imagePositionDesktop: d.imagePositionDesktop || 'center center',
    imagePositionMobile: d.imagePositionMobile || 'center center',
    isActive: d.isActive ?? true,
  };
}

/** Active slides for the homepage hero (server-side). Never throws. */
export async function getActiveHeroSlides() {
  try {
    await dbConnect();
    const docs = await Banner.find({ isActive: true })
      .sort({ displayOrder: 1, sortOrder: 1, createdAt: -1 })
      .lean();
    return docs.map(serializeSlide).filter((s) => s.desktopImage);
  } catch (err) {
    console.error('getActiveHeroSlides failed:', err);
    return [];
  }
}