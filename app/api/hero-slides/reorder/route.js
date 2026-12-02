import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { dbConnect } from '@/lib/mongodb';
import Banner from '@/models/Banner';
import { requireAdmin } from '@/lib/apiAuth';

export const PUT = requireAdmin(async (req) => {
  await dbConnect();

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const ids = Array.isArray(body?.orderedIds) ? body.orderedIds : [];
  if (!ids.length || !ids.every((id) => mongoose.isValidObjectId(id))) {
    return NextResponse.json({ error: 'orderedIds must be a list of valid ids' }, { status: 400 });
  }

  await Banner.bulkWrite(
    ids.map((id, idx) => ({
      updateOne: { filter: { _id: id }, update: { $set: { displayOrder: idx + 1 } } },
    }))
  );

  revalidatePath('/');
  return NextResponse.json({ success: true });
});