import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { dbConnect } from '@/lib/mongodb';
import Banner from '@/models/Banner';
import { requireAdmin } from '@/lib/apiAuth';
import { pickSlideFields, serializeSlide } from '@/lib/heroSlides';

export const PUT = requireAdmin(async (req, { params }) => {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: 'Invalid slide id' }, { status: 400 });
  }

  await dbConnect();

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const data = pickSlideFields(body);

  if ('desktopImage' in data && !data.desktopImage) {
    return NextResponse.json({ error: 'Hero image is required' }, { status: 400 });
  }

  try {
    const slide = await Banner.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    ).lean();
    if (!slide) {
      return NextResponse.json({ error: 'Slide not found' }, { status: 404 });
    }
    revalidatePath('/');
    return NextResponse.json({ slide: serializeSlide(slide) });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to update slide' }, { status: 400 });
  }
});

export const DELETE = requireAdmin(async (req, { params }) => {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: 'Invalid slide id' }, { status: 400 });
  }

  await dbConnect();
  await Banner.findByIdAndDelete(id);
  revalidatePath('/');
  return NextResponse.json({ success: true });
});