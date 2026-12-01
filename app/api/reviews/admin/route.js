import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Review from '@/models/Review';
import { requireAdmin } from '@/lib/apiAuth';
import { recomputeProductReviewStats, sanitizeReviewImages } from '@/lib/reviewStats';

// POST /api/reviews/admin -> admin creates a review directly (e.g. seeding social proof)
export const POST = requireAdmin(async (req) => {
  await dbConnect();
  const body = await req.json();
  const { product, customerName, rating, comment, images, isFeatured } = body;

  if (!product || !customerName || !rating) {
    return NextResponse.json({ error: 'Product, name and rating are required' }, { status: 400 });
  }

  const review = await Review.create({
    product,
    customerName: String(customerName).trim(),
    rating: Number(rating),
    comment: String(comment || '').trim(),
    images: sanitizeReviewImages(images),
    isFeatured: !!isFeatured,
    status: 'Approved',
    isApproved: true,
    isVerifiedPurchase: false,
    approvedAt: new Date(),
  });

  await recomputeProductReviewStats(product);

  return NextResponse.json({ review }, { status: 201 });
});
