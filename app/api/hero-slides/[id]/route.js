export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import mongoose from 'mongoose';
import { dbConnect } from '@/lib/mongodb';
import HeroSlide from '@/models/HeroSlide';
import { requireAdmin } from '@/lib/apiAuth';
import {
  clampAutoplayInterval,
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

export const PUT = requireAdmin(async (req, { params }) => {
  try {
    await dbConnect();
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid slide ID' }, { status: 400 });
    }

    const body = await req.json();
    const update = {};

    if ('title' in body) {
      const title = String(body.title || '').trim();
      if (!title) return NextResponse.json({ error: 'Slide title is required' }, { status: 400 });
      update.title = title.slice(0, 140);
    }

    if ('description' in body) {
      update.description = String(body.description || '').trim().slice(0, 360);
    }

    if ('desktopImage' in body) {
      const desktopImage = String(body.desktopImage || '').trim();
      if (!isValidHeroImageUrl(desktopImage)) {
        return NextResponse.json({ error: 'Valid desktop image is required' }, { status: 400 });
      }
      update.desktopImage = desktopImage;
    }

    if ('desktopImageMeta' in body) {
      update.desktopImageMeta = sanitizeImageMeta(body.desktopImageMeta);
    }

    if ('mobileImage' in body) {
      const mobileImage = String(body.mobileImage || '').trim();
      if (mobileImage && !isValidHeroImageUrl(mobileImage)) {
        return NextResponse.json({ error: 'Invalid mobile image URL' }, { status: 400 });
      }
      update.mobileImage = mobileImage;
    }

    if ('mobileImageMeta' in body) {
      update.mobileImageMeta = sanitizeImageMeta(body.mobileImageMeta);
    }

    if ('buttonLabel' in body) {
      update.buttonLabel = String(body.buttonLabel || '').trim().slice(0, 60);
    }

    if ('buttonLink' in body) {
      update.buttonLink = sanitizeHeroHref(body.buttonLink);
    }

    if ('displayOrder' in body) {
      const order = Number(body.displayOrder);
      if (!Number.isFinite(order) || order < 0) {
        return NextResponse.json({ error: 'Invalid display order' }, { status: 400 });
      }
      update.displayOrder = Math.round(order);
    }

    if ('isActive' in body) {
      update.isActive = Boolean(body.isActive);
    }

    if ('autoplayInterval' in body) {
      update.autoplayInterval = clampAutoplayInterval(body.autoplayInterval);
    }

    if ('imagePositionDesktop' in body) {
      update.imagePositionDesktop = sanitizeImagePosition(body.imagePositionDesktop);
    }

    if ('imagePositionMobile' in body) {
      update.imagePositionMobile = sanitizeImagePosition(body.imagePositionMobile);
    }

    const slide = await HeroSlide.findByIdAndUpdate(params.id, { $set: update }, { new: true });
    if (!slide) {
      return NextResponse.json({ error: 'Hero slide not found' }, { status: 404 });
    }

    revalidatePath('/');
    return NextResponse.json({ slide });
  } catch (err) {
    console.error('PUT /api/hero-slides/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update hero slide' }, { status: 500 });
  }
});

export const DELETE = requireAdmin(async (req, { params }) => {
  try {
    await dbConnect();
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid slide ID' }, { status: 400 });
    }

    const deleted = await HeroSlide.findByIdAndDelete(params.id);
    if (!deleted) {
      return NextResponse.json({ error: 'Hero slide not found' }, { status: 404 });
    }

    revalidatePath('/');
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/hero-slides/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete hero slide' }, { status: 500 });
  }
});
