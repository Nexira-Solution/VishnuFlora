import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Review from '@/models/Review';
import { requireAdmin } from '@/lib/apiAuth';
import { recomputeProductReviewStats, resolveReviewStatus } from '@/lib/reviewStats';

const ALLOWED_STATUSES = new Set(['Pending', 'Approved', 'Rejected']);

export const PUT = requireAdmin(async (req, { params }) => {
  await dbConnect();
  const body = await req.json().catch(() => ({}));

  const existing = await Review.findById(params.id);
  if (!existing) {
    return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  }

  const updates = {};

  if (body.status !== undefined) {
    if (!ALLOWED_STATUSES.has(body.status)) {
      return NextResponse.json(
        { error: 'Invalid review status. Must be Pending, Approved, or Rejected.' },
        { status: 400 }
      );
    }
    updates.status = body.status;
    updates.isApproved = body.status === 'Approved';
  } else if (typeof body.isApproved === 'boolean') {
    updates.isApproved = body.isApproved;
    updates.status = body.isApproved ? 'Approved' : 'Pending';
  }

  if (updates.status === 'Approved' && resolveReviewStatus(existing) !== 'Approved') {
    updates.approvedAt = new Date();
    updates.customerNotified = true;
  }

  if (typeof body.isFeatured === 'boolean') {
    updates.isFeatured = body.isFeatured;
  }

  if (typeof body.adminNotes === 'string') {
    updates.adminNotes = body.adminNotes.trim().slice(0, 1000);
  }

  const review = await Review.findByIdAndUpdate(params.id, updates, { new: true })
    .populate('product', 'name slug')
    .populate('order', 'orderNumber status paymentStatus paymentMethod total customer createdAt');

  const stats = await recomputeProductReviewStats(review.product?._id || review.product);

  return NextResponse.json({
    review: {
      ...review.toObject(),
      status: resolveReviewStatus(review),
    },
    stats,
  });
});

export const DELETE = requireAdmin(async (req, { params }) => {
  await dbConnect();
  const deleted = await Review.findByIdAndDelete(params.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  }

  await recomputeProductReviewStats(deleted.product);
  return NextResponse.json({ success: true });
});
