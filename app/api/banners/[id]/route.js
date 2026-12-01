import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { dbConnect } from '@/lib/mongodb';
import Banner from '@/models/Banner';
import { requireAdmin } from '@/lib/apiAuth';

function sanitizeBannerHref(raw) {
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

export const PUT = requireAdmin(async (req, { params }) => {
  await dbConnect();
  const body = await req.json();
  if ('link' in body) body.link = sanitizeBannerHref(body.link);
  if ('secondaryLink' in body) body.secondaryLink = sanitizeBannerHref(body.secondaryLink);

  const banner = await Banner.findByIdAndUpdate(params.id, body, { new: true });
  if (!banner) {
    return NextResponse.json({ error: 'Banner not found' }, { status: 404 });
  }
  revalidatePath('/');
  return NextResponse.json({ banner });
});

export const DELETE = requireAdmin(async (req, { params }) => {
  await dbConnect();
  await Banner.findByIdAndDelete(params.id);
  revalidatePath('/');
  return NextResponse.json({ success: true });
});
