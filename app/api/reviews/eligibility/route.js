export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Order from '@/models/Order';
import Review from '@/models/Review';
import { getCustomerFromRequest } from '@/lib/customerAuth';
import { isOrderPaidForReview, resolveReviewStatus } from '@/lib/reviewStats';

/**
 * GET /api/reviews/eligibility?productId=<id>
 * Checks whether the authenticated customer has at least one delivered, paid,
 * unreviewed order containing `productId`.
 */
export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('productId');

  if (!productId) {
    return NextResponse.json({ error: 'productId is required' }, { status: 400 });
  }

  const customer = getCustomerFromRequest(req);
  if (!customer?.phone) {
    return NextResponse.json({
      authenticated: false,
      eligible: false,
      eligibleOrders: [],
      myReviews: [],
    });
  }

  const phone10 = customer.phone;
  const orders = await Order.find({
    'customer.phone': { $regex: phone10 + '$' },
    status: 'delivered',
    'items.product': productId,
  })
    .sort({ createdAt: -1 })
    .select('orderNumber status paymentMethod paymentStatus items customer.name createdAt')
    .lean();

  const paidDeliveredOrders = orders.filter((o) => {
    const hasNonComboItem = (o.items || []).some(
      (it) => it.product && !it.isCombo && String(it.product) === String(productId)
    );
    return hasNonComboItem && isOrderPaidForReview(o);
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

  const myReviews = existingReviews.map((r) => ({
    _id: String(r._id),
    orderId: r.order ? String(r.order) : null,
    rating: r.rating,
    comment: r.comment,
    status: resolveReviewStatus(r),
    approvedAt: r.approvedAt,
    createdAt: r.createdAt,
  }));

  return NextResponse.json({
    authenticated: true,
    eligible: eligibleOrders.length > 0,
    eligibleOrders,
    myReviews,
  });
}
