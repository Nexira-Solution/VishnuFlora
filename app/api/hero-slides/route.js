export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { dbConnect } from '@/lib/mongodb';
import HeroSlide from '@/models/HeroSlide';
import Settings from '@/models/Settings';
import { getAdminFromRequest } from '@/lib/auth';
import { requireAdmin } from '@/lib/apiAuth';
import {
  clampAutoplayInterval,
  getActiveHeroSlides,
  getAllHeroSlides,
  isValidHeroImageUrl,
  sanitizeHeroHref,
  sanitizeImagePosition,
} from '@/lib/heroSlides';

function sanitizeImageMeta(meta) {
  if (!meta || typeof meta !== 'object') return undefined;
  return {
    name: String(meta.name || '').slice(0, 120),
    type: String(meta.type || '').slice(0, 60),
    size: Number.isFinite(Number(meta.size)) ? Math.max(0, Number(meta.size)) : 0,
  };
}

function buildSlidePayload(body, isCreate = true) {
  const errors = [];
  const payload = {};

  if (isCreate || 'title' in body) {
    const title = String(body.title || '').trim();
    if (!title) errors.push('Slide title is required');
    else payload.title = title.slice(0, 140);
  }

  if (isCreate || 'description' in body) {
    payload.description = String(body.description || '').trim().slice(0, 360);
  }

  if (isCreate || 'desktopImage' in body) {
    const desktopImage = String(body.desktopImage || '').trim();
    if (!desktopImage) errors.push('Desktop image is required');
    else if (!isValidHeroImageUrl(desktopImage)) errors.push('Desktop image must be a valid image URL');
    else payload.desktopImage = desktopImage;
  }

  if ('desktopImageMeta' in body) {
    payload.desktopImageMeta = sanitizeImageMeta(body.desktopImageMeta);
  }

  if (isCreate || 'mobileImage' in body) {
    const mobileImage = String(body.mobileImage || '').trim();
    if (mobileImage && !isValidHeroImageUrl(mobileImage)) {
      errors.push('Mobile image must be a valid image URL');
    } else {
      payload.mobileImage = mobileImage;
    }
  }

  if ('mobileImageMeta' in body) {
    payload.mobileImageMeta = sanitizeImageMeta(body.mobileImageMeta);
  }

  if (isCreate || 'buttonLabel' in body) {
    payload.buttonLabel = String(body.buttonLabel || '').trim().slice(0, 60);
  }

  if (isCreate || 'buttonLink' in body) {
    payload.buttonLink = sanitizeHeroHref(body.buttonLink);
  }

  if (isCreate || 'displayOrder' in body) {
    const order = Number(body.displayOrder);
    if (!Number.isFinite(order) || order < 0) {
      errors.push('Display order must be a valid non-negative number');
    } else {
      payload.displayOrder = Math.round(order);
    }
  }

  if (isCreate || 'isActive' in body) {
    payload.isActive = Boolean(body.isActive ?? true);
  }

  if (isCreate || 'autoplayInterval' in body) {
    payload.autoplayInterval = clampAutoplayInterval(body.autoplayInterval);
  }

  if (isCreate || 'imagePositionDesktop' in body) {
    payload.imagePositionDesktop = sanitizeImagePosition(body.imagePositionDesktop);
  }

  if (isCreate || 'imagePositionMobile' in body) {
    payload.imagePositionMobile = sanitizeImagePosition(body.imagePositionMobile);
  }

  return { payload, errors };
}

export async function GET(req) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const all = searchParams.get('all') === 'true';

    if (all) {
      const admin = getAdminFromRequest(req);
      if (!admin) {
        return NextResponse.json({ error: 'Unauthorized. Please login to admin.' }, { status: 401 });
      }
      const slides = await getAllHeroSlides();
      return NextResponse.json({ slides });
    }

    const slides = await getActiveHeroSlides();
    return NextResponse.json({ slides });
  } catch (err) {
    console.error('GET /api/hero-slides error:', err);
    return NextResponse.json({ error: 'Failed to load hero slides' }, { status: 500 });
  }
}

export const POST = requireAdmin(async (req) => {
  try {
    await dbConnect();
    const body = await req.json();
    const { payload, errors } = buildSlidePayload(body, true);

    if (errors.length) {
      return NextResponse.json({ error: errors[0], errors }, { status: 400 });
    }

    const slide = await HeroSlide.create(payload);
    await Settings.updateOne(
      { key: 'global' },
      { $set: { heroSlidesInitialized: true }, $setOnInsert: { key: 'global' } },
      { upsert: true }
    );

    revalidatePath('/');
    return NextResponse.json({ slide }, { status: 201 });
  } catch (err) {
    console.error('POST /api/hero-slides error:', err);
    return NextResponse.json({ error: 'Failed to create hero slide' }, { status: 500 });
  }
});
