import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Reel from '@/models/Reel';
import { requireAdmin } from '@/lib/apiAuth';

export const PUT = requireAdmin(async (req, { params }) => {
  await dbConnect();
  const body = await req.json();
  if (body.videoUrl !== undefined && !String(body.videoUrl || '').trim()) {
    return NextResponse.json({ error: 'Video URL is required' }, { status: 400 });
  }
  const reel = await Reel.findByIdAndUpdate(params.id, body, { new: true }).populate('product', 'name slug');
  if (!reel) {
    return NextResponse.json({ error: 'Reel not found' }, { status: 404 });
  }
  return NextResponse.json({ reel });
});

export const DELETE = requireAdmin(async (req, { params }) => {
  await dbConnect();
  const deleted = await Reel.findByIdAndDelete(params.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Reel not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
});
