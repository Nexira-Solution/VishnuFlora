export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Review from '@/models/Review';
import Order from '@/models/Order';
import { getAdminFromRequest } from '@/lib/apiAuth';
import { getCustomerFromRequest, normalizePhone10 } from '@/lib/customerAuth';
import {
  APPROVED_REVIEW_FILTER,
  resolveReviewStatus,
  sanitizeReviewImages,
  validateDeliveredOrderReview,
} from '@/lib/reviewStats';

// GET /api/reviews?featured=true       -> homepage review section
// GET /api/reviews?productId=<id>      -> approved reviews for one product
// GET /api/reviews?all=true            -> admin only: all reviews + order metadata
// GET /api/reviews?orderId=<id>        -> which products on this order already have a review
export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const featured = searchParams.get('featured');
  const productId = searchParams.get('productId');
  const all = searchParams.get('all');
  const orderId = searchParams.get('orderId');

  if (orderId) {
    const reviews = await Review.find({ order: orderId }).select('product').lean();
    return NextResponse.json({
      reviewedProductIds: reviews.map((r) => String(r.product)),
    });
  }

  if (all === 'true') {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const reviews = await Review.find({})
      .sort({ createdAt: -1 })
      .populate('product', 'name slug')
      .populate('order', 'orderNumber status paymentStatus paymentMethod total customer createdAt')
      .limit(200)
      .lean();

    const normalized = reviews.map((r) => ({
      ...r,
      status: resolveReviewStatus(r),
    }));
    return NextResponse.json({ reviews: normalized });
  }

  const query = { ...APPROVED_REVIEW_FILTER };
  if (featured === 'true') query.isFeatured = true;
  if (productId) query.product = productId;

  const reviews = await Review.find(query)
    .sort({ createdAt: -1 })
    .populate('product', 'name slug')
    .select('product customerName rating comment images isVerifiedPurchase isFeatured createdAt')
    .limit(100)
    .lean();

  return NextResponse.json({ reviews });
}

// POST /api/reviews -> authenticated customer submits a verified purchase review
export async function POST(req) {
  try {
    await dbConnect();
    const customer = getCustomerFromRequest(req);
    if (!customer?.phone) {
      return NextResponse.json(
        { error: 'Please verify your delivered order before submitting a review.' },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const productId = body.productId || body.product;
    const orderId = body.orderId || body.order;
    const rating = Number(body.rating);
    const feedback = String(body.feedback ?? body.comment ?? '').trim();
    const images = sanitizeReviewImages(body.reviewImages || body.images);

    if (!productId || !orderId) {
      return NextResponse.json(
        { error: 'Product and delivered order are required.' },
        { status: 400 }
      );
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Please select a star rating between 1 and 5.' },
        { status: 400 }
      );
    }

    if (feedback.length < 10 || feedback.length > 1000) {
      return NextResponse.json(
        { error: 'Review feedback must be between 10 and 1000 characters.' },
        { status: 400 }
      );
    }

    const order = await Order.findById(orderId);
    const check = await validateDeliveredOrderReview({
      order,
      productId,
      customerPhone: customer.phone,
    });

    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const review = await Review.create({
      product: productId,
      order: order._id,
      orderItemId: String(productId),
      customerPhone: normalizePhone10(customer.phone),
      customerName: order.customer?.name || 'Verified Customer',
      rating,
      comment: feedback,
      images,
      status: 'Pending',
      isApproved: false,
      isVerifiedPurchase: true,
      adminNotes: '',
    });

    return NextResponse.json(
      {
        review: {
          _id: review._id,
          rating: review.rating,
          status: review.status,
          createdAt: review.createdAt,
        },
        message: 'Your review has been submitted and is awaiting admin approval.',
      },
      { status: 201 }
    );
  } catch (err) {
    if (err?.code === 11000) {
      return NextResponse.json(
        { error: 'You have already submitted a review for this order item.' },
        { status: 409 }
      );
    }
    console.error('POST /api/reviews error:', err);
    return NextResponse.json(
      { error: 'Could not submit review right now.' },
      { status: 500 }
    );
  }
}
