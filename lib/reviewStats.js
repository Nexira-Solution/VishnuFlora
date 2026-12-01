import { revalidatePath, revalidateTag } from 'next/cache';
import Review from '@/models/Review';
import Product from '@/models/Product';
import { normalizePhone10 } from '@/lib/customerAuth';

/**
 * Mongo query fragment matching publicly approved reviews, including legacy records
 * created before the explicit `status` enum was introduced.
 */
export const APPROVED_REVIEW_FILTER = {
  $or: [
    { status: 'Approved' },
    { status: { $exists: false }, isApproved: true },
  ],
};

export function resolveReviewStatus(review) {
  if (review?.status === 'Approved' || review?.status === 'Rejected' || review?.status === 'Pending') {
    return review.status;
  }
  return review?.isApproved ? 'Approved' : 'Pending';
}

/**
 * Recompute product average rating and approved review count from approved reviews only.
 */
export async function recomputeProductReviewStats(productId) {
  if (!productId) return { rating: 0, reviewCount: 0 };

  const approved = await Review.find({
    product: productId,
    ...APPROVED_REVIEW_FILTER,
  })
    .select('rating')
    .lean();

  const reviewCount = approved.length;
  const rating = reviewCount
    ? Math.round((approved.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviewCount) * 10) / 10
    : 0;

  const updatedProduct = await Product.findByIdAndUpdate(
    productId,
    { rating, reviewCount },
    { new: true }
  )
    .select('slug')
    .lean();

  try {
    revalidateTag('products');
    revalidatePath('/');
    revalidatePath('/products');
    if (updatedProduct?.slug) {
      revalidatePath(`/product/${updatedProduct.slug}`);
    }
  } catch {
    // Revalidation can be a no-op outside Next request lifecycle
  }

  return { rating, reviewCount };
}

export function isOrderPaidForReview(order) {
  if (!order) return false;
  if (order.paymentStatus === 'paid') return true;
  // COD orders collected upon delivery may still carry pending until reconciled
  return (
    order.paymentMethod === 'cod' &&
    order.status === 'delivered' &&
    order.paymentStatus !== 'failed' &&
    order.paymentStatus !== 'refunded'
  );
}

/**
 * Validate whether an order + product + customer phone is eligible to submit a review.
 */
export async function validateDeliveredOrderReview({ order, productId, customerPhone }) {
  if (!order) {
    return { ok: false, status: 404, error: 'Order not found' };
  }

  const phoneInput = normalizePhone10(customerPhone);
  const orderPhone = normalizePhone10(order.customer?.phone);
  if (!phoneInput || phoneInput !== orderPhone) {
    return { ok: false, status: 403, error: 'This order does not belong to the verified customer.' };
  }

  if (order.status === 'cancelled') {
    return { ok: false, status: 400, error: 'Cancelled orders cannot be reviewed.' };
  }

  if (order.status !== 'delivered') {
    return { ok: false, status: 400, error: 'You can only review a product after delivery.' };
  }

  if (!isOrderPaidForReview(order)) {
    return { ok: false, status: 400, error: 'Only paid and delivered orders can be reviewed.' };
  }

  const matchedItem = (order.items || []).find(
    (it) => it.product && !it.isCombo && String(it.product) === String(productId)
  );
  if (!matchedItem) {
    return { ok: false, status: 400, error: 'This product was not found in the specified order.' };
  }

  const existing = await Review.findOne({
    order: order._id,
    product: productId,
  })
    .select('_id status isApproved')
    .lean();

  if (existing) {
    return { ok: false, status: 409, error: 'You have already submitted a review for this order item.' };
  }

  return { ok: true, matchedItem, phone10: phoneInput };
}

/**
 * Sanitize uploaded review image URLs (max 5, never store raw base64/data URLs).
 */
export function sanitizeReviewImages(images) {
  if (!Array.isArray(images)) return [];
  const clean = [];
  for (const raw of images) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('data:')) continue;
    const isLocalUpload = trimmed.startsWith('/uploads/');
    const isHttpUrl = /^https:\/\/[^\s]+$/i.test(trimmed);
    if (isLocalUpload || isHttpUrl) {
      clean.push(trimmed);
    }
    if (clean.length >= 5) break;
  }
  return clean;
}
