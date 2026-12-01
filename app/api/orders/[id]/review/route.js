import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Order from '@/models/Order';
import Review from '@/models/Review';
import { normalizePhone10 } from '@/lib/customerAuth';
import { sanitizeReviewImages, validateDeliveredOrderReview } from '@/lib/reviewStats';

// POST /api/orders/:id/review -> customer rates one product from their own delivered order
export async function POST(req, { params }) {
  try {
    await dbConnect();
    const body = await req.json().catch(() => ({}));
    const { phone, productId, rating, comment, feedback, images, reviewImages } = body;

    const ratingNum = Number(rating);
    const text = String(feedback ?? comment ?? '').trim();

    if (!phone || !productId || !rating) {
      return NextResponse.json({ error: 'Phone, product and rating are required' }, { status: 400 });
    }
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
    }
    if (text.length < 10 || text.length > 1000) {
      return NextResponse.json(
        { error: 'Review feedback must be between 10 and 1000 characters' },
        { status: 400 }
      );
    }

    const order = await Order.findById(params.id);
    const check = await validateDeliveredOrderReview({
      order,
      productId,
      customerPhone: phone,
    });
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const review = await Review.create({
      product: productId,
      order: order._id,
      orderItemId: String(productId),
      customerPhone: normalizePhone10(phone),
      customerName: order.customer?.name || 'Verified Customer',
      rating: ratingNum,
      comment: text,
      images: sanitizeReviewImages(reviewImages || images),
      status: 'Pending',
      isApproved: false,
      isVerifiedPurchase: true,
      adminNotes: '',
    });

    return NextResponse.json(
      {
        review,
        message: 'Your review has been submitted and is awaiting admin approval.',
      },
      { status: 201 }
    );
  } catch (err) {
    if (err?.code === 11000) {
      return NextResponse.json({ error: 'You already reviewed this product' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 });
  }
}
