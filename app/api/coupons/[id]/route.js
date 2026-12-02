import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Coupon from '@/models/Coupon';
import { requireAdmin } from '@/lib/apiAuth';

export const PUT = requireAdmin(async (req, { params }) => {
  await dbConnect();
  const body = await req.json();
  const update = { ...body };

  if (update.code !== undefined) {
    update.code = String(update.code || '').toUpperCase().trim();
    if (!update.code) {
      return NextResponse.json({ error: 'Coupon code is required' }, { status: 400 });
    }
    const exists = await Coupon.findOne({ code: update.code, _id: { $ne: params.id } });
    if (exists) {
      return NextResponse.json({ error: 'Coupon code already exists' }, { status: 409 });
    }
  }

  if (update.value !== undefined && Number(update.value) <= 0) {
    return NextResponse.json({ error: 'Discount value must be greater than 0' }, { status: 400 });
  }

  const coupon = await Coupon.findByIdAndUpdate(params.id, update, { new: true });
  if (!coupon) {
    return NextResponse.json({ error: 'Coupon not found' }, { status: 404 });
  }
  return NextResponse.json({ coupon });
});

export const DELETE = requireAdmin(async (req, { params }) => {
  await dbConnect();
  await Coupon.findByIdAndDelete(params.id);
  return NextResponse.json({ success: true });
});
