export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import mongoose from 'mongoose';
import { dbConnect } from '@/lib/mongodb';
import HeroSlide from '@/models/HeroSlide';
import { requireAdmin } from '@/lib/apiAuth';

export const PUT = requireAdmin(async (req) => {
  try {
    await dbConnect();
    const body = await req.json();
    const orderedIds = Array.isArray(body?.orderedIds) ? body.orderedIds : [];

    if (!orderedIds.length) {
      return NextResponse.json({ error: 'orderedIds array is required' }, { status: 400 });
    }

    const validIds = orderedIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length !== orderedIds.length) {
      return NextResponse.json({ error: 'Invalid slide ID in reorder list' }, { status: 400 });
    }

    const ops = validIds.map((id, idx) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { displayOrder: idx + 1 } },
      },
    }));

    await HeroSlide.bulkWrite(ops);
    const slides = await HeroSlide.find({}).sort({ displayOrder: 1, createdAt: 1 }).lean();

    revalidatePath('/');
    return NextResponse.json({ slides });
  } catch (err) {
    console.error('PUT /api/hero-slides/reorder error:', err);
    return NextResponse.json({ error: 'Failed to reorder hero slides' }, { status: 500 });
  }
});
