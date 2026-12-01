export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { dbConnect } from '@/lib/mongodb';
import Banner from '@/models/Banner';
import { getAdminFromRequest, requireAdmin } from '@/lib/apiAuth';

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

export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const all = searchParams.get('all');

  if (all === 'true') {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const banners = await Banner.find({}).sort({ sortOrder: 1, createdAt: -1 }).lean();
    return NextResponse.json({ banners });
  }

  const banners = await Banner.find({ isActive: true })
    .sort({ sortOrder: 1, createdAt: -1 })
    .lean();
  return NextResponse.json({ banners });
}

export const POST = requireAdmin(async (req) => {
  await dbConnect();
  const body = await req.json();
  if (!body.image) {
    return NextResponse.json({ error: 'Banner image URL is required' }, { status: 400 });
  }

  const payload = {
    ...body,
    link: sanitizeBannerHref(body.link),
    secondaryLink: sanitizeBannerHref(body.secondaryLink),
  };

  const banner = await Banner.create(payload);
  revalidatePath('/');
  return NextResponse.json({ banner }, { status: 201 });
});
