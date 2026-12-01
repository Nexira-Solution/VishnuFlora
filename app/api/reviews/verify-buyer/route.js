import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Order from '@/models/Order';
import Review from '@/models/Review';
import { normalizePhone10, setCustomerCookie } from '@/lib/customerAuth';
import { isOrderPaidForReview, resolveReviewStatus } from '@/lib/reviewStats';

const RATE_LIMIT = 10;
const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > RATE_LIMIT;
}

/**
 * POST /api/reviews/verify-buyer
 * Authenticates a customer using their Order Number + checkout Phone Number,
 * sets a signed HttpOnly cookie, and checks review eligibility for `productId`.
 */
export async function POST(req) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many verification attempts. Please try again in a few minutes.' },
      { status: 429 }
    );
  }

  await dbConnect();
  const body = await req.json().catch(() => ({}));
  const orderNumber = String(body.orderNumber || '').trim();
  const phone10 = normalizePhone10(body.phone);
  const productId = body.productId;

  if (!orderNumber || phone10.length !== 10 || !productId) {
    return NextResponse.json(
      { error: 'Enter your Order Number and 10-digit checkout phone number.' },
      { status: 400 }
    );
  }

  const order = await Order.findOne({
    orderNumber: { $regex: `^${orderNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
  }).lean();

  if (!order || normalizePhone10(order.customer?.phone) !== phone10) {
    return NextResponse.json(
      { error: 'No matching order found for that Order Number and phone number.' },
      { status: 404 }
    );
  }

  // Check if this specific order is eligible for this product
  let reason = '';
  const hasProduct = (order.items || []).some(
    (it) => it.product && !it.isCombo && String(it.product) === String(productId)
  );
  if (!hasProduct) {
    reason = 'This order does not contain this product.';
  } else if (order.status === 'cancelled') {
    reason = 'Cancelled orders cannot be reviewed.';
  } else if (order.status !== 'delivered') {
    reason = 'Reviews can only be submitted after your order has been delivered.';
  } else if (!isOrderPaidForReview(order)) {
    reason = 'Only paid and delivered orders are eligible to submit a review.';
  }

  // Check all delivered paid orders for this verified customer containing this product
  const allDelivered = await Order.find({
    'customer.phone': { $regex: phone10 + '$' },
    status: 'delivered',
    'items.product': productId,
  })
    .sort({ createdAt: -1 })
    .select('orderNumber status paymentMethod paymentStatus items createdAt')
    .lean();

  const paidDeliveredOrders = allDelivered.filter((o) => {
    const matchesProduct = (o.items || []).some(
      (it) => it.product && !it.isCombo && String(it.product) === String(productId)
    );
    return matchesProduct && isOrderPaidForReview(o);
  });

  const orderIds = paidDeliveredOrders.map((o) => o._id);
  const existingReviews = await Review.find({
    product: productId,
    $or: [{ order: { $in: orderIds } }, { customerPhone: phone10 }],
  })
    .sort({ createdAt: -1 })
    .select('order rating comment status isApproved approvedAt createdAt')
    .lean();

  const reviewedOrderIds = new Set(
    existingReviews.filter((r) => r.order).map((r) => String(r.order))
  );

  const eligibleOrders = paidDeliveredOrders
    .filter((o) => !reviewedOrderIds.has(String(o._id)))
    .map((o) => ({
      _id: String(o._id),
      orderNumber: o.orderNumber,
      createdAt: o.createdAt,
    }));

  if (!reason && eligibleOrders.length === 0 && existingReviews.length > 0) {
    reason = 'You have already submitted a review for this delivered product.';
  }

  const res = NextResponse.json({
    authenticated: true,
    eligible: eligibleOrders.length > 0,
    eligibleOrders,
    myReviews: existingReviews.map((r) => ({
      _id: String(r._id),
      orderId: r.order ? String(r.order) : null,
      rating: r.rating,
      comment: r.comment,
      status: resolveReviewStatus(r),
      approvedAt: r.approvedAt,
      createdAt: r.createdAt,
    })),
    reason: eligibleOrders.length > 0 ? '' : reason,
  });

  setCustomerCookie(res, phone10);
  return res;
}
