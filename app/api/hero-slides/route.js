export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { dbConnect } from '@/lib/mongodb';
import Banner from '@/models/Banner';
import { requireAdmin } from '@/lib/apiAuth';
import { pickSlideFields, serializeSlide } from '@/lib/heroSlides';

const SORT = { displayOrder: 1, sortOrder: 1, createdAt: -1 };

// Admin list (includes inactive slides)
const listAll = requireAdmin(async () => {
  await dbConnect();
  const docs = await Banner.find({}).sort(SORT).lean();
  return NextResponse.json({ slides: docs.map(serializeSlide) });
});

export async function GET(req, ctx) {
  const { searchParams } = new URL(req.url);

  if (searchParams.get('all') === 'true') {
    return listAll(req, ctx);
  }

  await dbConnect();
  const docs = await Banner.find({ isActive: true }).sort(SORT).lean();
  return NextResponse.json({ slides: docs.map(serializeSlide) });
}

export const POST = requireAdmin(async (req) => {
  await dbConnect();

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const data = pickSlideFields(body);

  // The ONLY mandatory field
  if (!data.desktopImage) {
    return NextResponse.json({ error: 'Hero image is required' }, { status: 400 });
  }

  try {
    const slide = await Banner.create(data);
    revalidatePath('/');
    return NextResponse.json({ slide: serializeSlide(slide.toObject()) }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to create slide' }, { status: 400 });
  }
});