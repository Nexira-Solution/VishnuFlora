export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Coupon from '@/models/Coupon';
import { getAdminFromRequest } from '@/lib/auth';
import { requireAdmin } from '@/lib/apiAuth';

export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get('active') === 'true';

  if (activeOnly) {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .select('code type value minOrderValue')
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json({ coupons });
  }

  const admin = getAdminFromRequest(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  return NextResponse.json({ coupons });
}

export const POST = requireAdmin(async (req) => {
  await dbConnect();
  const body = await req.json();
  body.code = (body.code || '').toUpperCase().trim();
  if (!body.code || !body.value) {
    return NextResponse.json({ error: 'Coupon code and value are required' }, { status: 400 });
  }
  const exists = await Coupon.findOne({ code: body.code });
  if (exists) {
    return NextResponse.json({ error: 'Coupon code already exists' }, { status: 409 });
  }
  const coupon = await Coupon.create(body);
  return NextResponse.json({ coupon }, { status: 201 });
});
