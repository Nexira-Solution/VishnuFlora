'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import toast from 'react-hot-toast';
import {
  BadgeCheck,
  CheckCircle2,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  ShieldCheck,
  Star,
  X,
  ZoomIn,
} from 'lucide-react';

const PAGE_SIZE = 6;
const MAX_IMAGES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function uploadReviewImage(file) {
  const signRes = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contentType: file.type,
      size: file.size,
      folder: 'reviews',
    }),
  });
  const sign = await signRes.json().catch(() => ({}));
  if (!signRes.ok) {
    throw new Error(sign.error || `Failed to prepare upload for ${file.name}`);
  }

  const putRes = await fetch(sign.uploadUrl, {
    method: 'PUT',
    headers: sign.headers,
    body: file,
  });
  if (!putRes.ok) {
    throw new Error(`Upload failed for ${file.name}`);
  }
  return sign.url;
}

export default function ProductReviewsSection({
  productId,
  productName,
  reviews = [],
  summary = { total: 0, average: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
  onOpenLightbox,
}) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Eligibility & buyer verification state
  const [eligibility, setEligibility] = useState({
    loading: true,
    authenticated: false,
    eligible: false,
    eligibleOrders: [],
    myReviews: [],
  });
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState('');

  // Review submission form state
  const [formOpen, setFormOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [imageDrafts, setImageDrafts] = useState([]); // { file, previewUrl, id }
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');

  // Load eligibility when product changes
  useEffect(() => {
    let active = true;
    setVisibleCount(PAGE_SIZE);
    setFormOpen(false);
    setSubmitSuccess('');
    setVerifyMessage('');

    fetch(`/api/reviews/eligibility?productId=${encodeURIComponent(productId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const nextOrders = d.eligibleOrders || [];
        setEligibility({
          loading: false,
          authenticated: !!d.authenticated,
          eligible: !!d.eligible,
          eligibleOrders: nextOrders,
          myReviews: d.myReviews || [],
        });
        if (nextOrders.length > 0) {
          setSelectedOrderId(nextOrders[0]._id);
        }
      })
      .catch(() => {
        if (!active) return;
        setEligibility((prev) => ({ ...prev, loading: false }));
      });

    return () => {
      active = false;
    };
  }, [productId]);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      imageDrafts.forEach((d) => URL.revokeObjectURL(d.previewUrl));
    };
  }, [imageDrafts]);

  const approvedTotal = summary?.total ?? reviews.length;
  const averageRating = summary?.average ?? 0;
  const distribution = summary?.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  const visibleReviews = useMemo(
    () => reviews.slice(0, visibleCount),
    [reviews, visibleCount]
  );

  const hasMore = visibleCount < reviews.length;

  async function handleVerifyBuyer(e) {
    e.preventDefault();
    const cleanedPhone = phone.replace(/\D/g, '').slice(-10);
    if (!orderNumber.trim() || cleanedPhone.length !== 10) {
      setVerifyMessage('Please enter your Order Number and 10-digit phone number.');
      return;
    }

    setVerifying(true);
    setVerifyMessage('');
    try {
      const res = await fetch('/api/reviews/verify-buyer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          phone: cleanedPhone,
          productId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyMessage(data.error || 'Could not verify this order.');
        return;
      }

      const nextOrders = data.eligibleOrders || [];
      setEligibility({
        loading: false,
        authenticated: true,
        eligible: !!data.eligible,
        eligibleOrders: nextOrders,
        myReviews: data.myReviews || [],
      });

      if (nextOrders.length > 0) {
        setSelectedOrderId(nextOrders[0]._id);
        setVerifyOpen(false);
        setFormOpen(true);
        toast.success('Delivered purchase verified! You can now write a review.');
      } else {
        setVerifyMessage(
          data.reason || 'No delivered unreviewed orders found for this product.'
        );
      }
    } catch {
      setVerifyMessage('Network error while verifying your order.');
    } finally {
      setVerifying(false);
    }
  }

  function handleSelectImages(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    const remaining = MAX_IMAGES - imageDrafts.length;
    if (remaining <= 0) {
      toast.error(`You can upload up to ${MAX_IMAGES} images per review.`);
      return;
    }

    const accepted = [];
    for (const file of files.slice(0, remaining)) {
      if (!ACCEPTED_TYPES.has(file.type)) {
        toast.error(`${file.name}: Only JPEG, PNG, and WebP images are allowed.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name}: Maximum file size is 5 MB.`);
        continue;
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (files.length > remaining) {
      toast.error(`Only ${MAX_IMAGES} photos can be attached.`);
    }
    if (accepted.length) {
      setImageDrafts((prev) => [...prev, ...accepted]);
    }
  }

  function removeDraftImage(id) {
    setImageDrafts((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    const trimmed = feedback.trim();
    if (rating < 1 || rating > 5) {
      toast.error('Please select a star rating.');
      return;
    }
    if (trimmed.length < 10 || trimmed.length > 1000) {
      toast.error('Please write between 10 and 1000 characters in your feedback.');
      return;
    }
    const orderId = selectedOrderId || eligibility.eligibleOrders[0]?._id;
    if (!orderId) {
      toast.error('No eligible delivered order selected.');
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls = [];
      for (const draft of imageDrafts) {
        const url = await uploadReviewImage(draft.file);
        uploadedUrls.push(url);
      }

      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          orderId,
          rating,
          feedback: trimmed,
          reviewImages: uploadedUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not submit your review.');
        return;
      }

      const successText =
        data.message || 'Your review has been submitted and is awaiting admin approval.';
      setSubmitSuccess(successText);
      toast.success(successText);

      imageDrafts.forEach((d) => URL.revokeObjectURL(d.previewUrl));
      setImageDrafts([]);
      setFeedback('');
      setRating(5);
      setFormOpen(false);

      const remainingOrders = eligibility.eligibleOrders.filter((o) => o._id !== orderId);
      setEligibility((prev) => ({
        ...prev,
        eligible: remainingOrders.length > 0,
        eligibleOrders: remainingOrders,
        myReviews: [
          {
            _id: data.review?._id || String(Date.now()),
            orderId,
            rating,
            comment: trimmed,
            status: 'Pending',
            createdAt: new Date().toISOString(),
          },
          ...prev.myReviews,
        ],
      }));
      setSelectedOrderId(remainingOrders[0]?._id || '');
    } catch (err) {
      toast.error(err?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="customer-reviews"
      className="mt-16 scroll-mt-24 border-t border-[#F0E2E5] pt-14 sm:mt-24 sm:pt-16"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#2A1620] sm:text-3xl">
            Customer Reviews
          </h2>
          <p className="mt-1 text-sm text-[#7B6470]">
            Real experiences from customers who received their flowers.
          </p>
        </div>

        {/* Write a Review button ONLY for eligible delivered customers */}
        {!eligibility.loading && eligibility.eligible && (
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-[#FFB627] px-5 py-2.5 text-sm font-semibold text-[#2A1620] shadow-sm transition hover:brightness-95 active:scale-95"
          >
            <MessageSquarePlus size={16} />
            {formOpen ? 'Close Review Form' : 'Write a Review'}
          </button>
        )}
      </div>

      {/* Review Summary & Star Distribution */}
      <div className="mt-8 grid gap-6 rounded-2xl border border-[#F0E2E5] bg-white p-5 sm:grid-cols-12 sm:items-center sm:p-7">
        <div className="flex flex-col items-start sm:col-span-4 sm:border-r sm:border-[#F0E2E5] sm:pr-6">
          <div className="flex items-baseline gap-2.5">
            <span className="font-body text-4xl font-semibold text-[#2A1620] sm:text-5xl">
              {approvedTotal > 0 ? averageRating.toFixed(1) : '0.0'}
            </span>
            <span className="text-sm text-[#7B6470]">out of 5</span>
          </div>
          <div className="mt-2 flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={16}
                className={
                  i < Math.round(averageRating)
                    ? 'fill-[#FFB627] text-[#FFB627]'
                    : 'text-[#E5D5DA]'
                }
              />
            ))}
          </div>
          <p className="mt-2 text-xs font-medium text-[#7B6470]">
            Based on {approvedTotal} approved {approvedTotal === 1 ? 'review' : 'reviews'}
          </p>
        </div>

        <div className="space-y-2 sm:col-span-8 sm:pl-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = distribution[stars] || 0;
            const pct = approvedTotal > 0 ? Math.round((count / approvedTotal) * 100) : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="flex w-10 shrink-0 items-center gap-1 font-medium text-[#2A1620]">
                  {stars} <Star size={11} className="fill-[#FFB627] text-[#FFB627]" />
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#FCE8EF]">
                  <div
                    className="h-full rounded-full bg-[#D6336C] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right text-[#7B6470]">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Private status notification for the verified customer's own reviews */}
      {(submitSuccess || eligibility.myReviews.length > 0) && (
        <div className="mt-5 space-y-2">
          {submitSuccess && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FAD1DE] bg-[#FFEEF3] px-4 py-3 text-sm text-[#2A1620]">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#D6336C]" />
              <span>{submitSuccess}</span>
            </div>
          )}
          {eligibility.myReviews
            .filter((r) => r.status === 'Approved' || r.status === 'Pending')
            .slice(0, 2)
            .map((r) => (
              <div
                key={r._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#F0E2E5] bg-white px-4 py-2.5 text-xs"
              >
                <span className="text-[#2A1620]">
                  {r.status === 'Approved'
                    ? 'Your verified review for this bouquet has been approved and is now live.'
                    : 'Your verified review is awaiting admin approval before appearing publicly.'}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 font-semibold ${
                    r.status === 'Approved'
                      ? 'bg-[#E3F5EA] text-[#1F6B41]'
                      : 'bg-[#FFF2CC] text-[#8A5A00]'
                  }`}
                >
                  {r.status}
                </span>
              </div>
            ))}
        </div>
      )}

      {/* Subtle buyer order verification trigger (not a Write a Review button) */}
      {!eligibility.loading && !eligibility.eligible && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7B6470]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-[#D6336C]" />
            Only customers with a delivered purchase of {productName} can submit a review.
          </span>
          {!eligibility.authenticated && (
            <button
              type="button"
              onClick={() => setVerifyOpen((v) => !v)}
              className="font-medium text-[#D6336C] hover:underline"
            >
              {verifyOpen ? 'Hide order check' : 'Verify a delivered order'}
            </button>
          )}
        </div>
      )}

      {/* Inline Delivered Order Verification Box */}
      {verifyOpen && !eligibility.eligible && (
        <form
          onSubmit={handleVerifyBuyer}
          className="mt-4 rounded-2xl border border-[#F0E2E5] bg-white p-4 sm:p-5"
        >
          <p className="text-sm font-medium text-[#2A1620]">
            Verify your delivered order
          </p>
          <p className="mt-0.5 text-xs text-[#7B6470]">
            Enter the Order Number and phone number used at checkout.
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="Order Number (e.g. MT2026...)"
              className="h-10 rounded-xl border border-[#F0E2E5] bg-[#FFF9F4] px-3 text-sm text-[#2A1620] outline-none focus:border-[#D6336C]"
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              placeholder="10-digit checkout phone"
              className="h-10 rounded-xl border border-[#F0E2E5] bg-[#FFF9F4] px-3 text-sm text-[#2A1620] outline-none focus:border-[#D6336C]"
            />
            <button
              type="submit"
              disabled={verifying}
              className="h-10 rounded-xl bg-[#D6336C] px-4 text-sm font-semibold text-white transition hover:bg-[#B02458] disabled:opacity-50"
            >
              {verifying ? 'Checking...' : 'Check Eligibility'}
            </button>
          </div>
          {verifyMessage && (
            <p className="mt-2.5 text-xs font-medium text-[#B02458]">{verifyMessage}</p>
          )}
        </form>
      )}

      {/* Verified Customer Review Submission Form */}
      {formOpen && eligibility.eligible && (
        <form
          onSubmit={handleSubmitReview}
          className="mt-6 rounded-2xl border border-[#FAD1DE] bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#2A1620]">
                Write Your Review
              </h3>
              <p className="text-xs text-[#7B6470]">
                Verified delivered purchase · Reviews appear after admin approval
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close review form"
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#FFEEF3]"
            >
              <X size={16} />
            </button>
          </div>

          {eligibility.eligibleOrders.length > 1 && (
            <div className="mb-4">
              <label className="mb-1 block text-xs font-medium text-[#7B6470]">
                Select Delivered Order
              </label>
              <select
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#F0E2E5] bg-[#FFF9F4] px-3 text-sm text-[#2A1620] outline-none focus:border-[#D6336C]"
              >
                {eligibility.eligibleOrders.map((o) => (
                  <option key={o._id} value={o._id}>
                    Order #{o.orderNumber} (
                    {new Date(o.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                    )
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Star Rating */}
          <div className="mb-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B6470]">
              Your Rating *
            </label>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 5 }).map((_, i) => {
                const value = i + 1;
                const active = value <= rating;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    aria-label={`Rate ${value} star${value > 1 ? 's' : ''}`}
                    className="p-1 transition hover:scale-110"
                  >
                    <Star
                      size={24}
                      className={
                        active ? 'fill-[#FFB627] text-[#FFB627]' : 'text-[#E5D5DA]'
                      }
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-xs font-medium text-[#2A1620]">{rating} / 5</span>
            </div>
          </div>

          {/* Written Feedback */}
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="review-feedback"
                className="text-xs font-semibold uppercase tracking-wider text-[#7B6470]"
              >
                Your Feedback *
              </label>
              <span className="text-[11px] text-[#7B6470]">{feedback.length}/1000</span>
            </div>
            <textarea
              id="review-feedback"
              rows={4}
              minLength={10}
              maxLength={1000}
              required
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Share your experience with this product."
              className="w-full rounded-xl border border-[#F0E2E5] bg-[#FFF9F4] p-3 text-sm text-[#2A1620] outline-none transition focus:border-[#D6336C]"
            />
          </div>

          {/* Photo Upload (up to 5 JPEG/PNG/WebP, max 5 MB each) */}
          <div className="mb-5">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B6470]">
              Upload Product Photos (Optional · up to 5)
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {imageDrafts.map((draft) => (
                <div
                  key={draft.id}
                  className="relative h-16 w-16 overflow-hidden rounded-xl border border-[#F0E2E5] bg-[#FFEEF3]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={draft.previewUrl}
                    alt="Selected review preview"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeDraftImage(draft.id)}
                    aria-label="Remove image"
                    className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}

              {imageDrafts.length < MAX_IMAGES && (
                <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#D6336C]/50 bg-[#FFF9F4] text-[#D6336C] transition hover:bg-[#FFEEF3]">
                  <ImagePlus size={18} />
                  <span className="mt-0.5 text-[10px] font-medium">Add</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={handleSelectImages}
                  />
                </label>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-[#7B6470]">
              Accepted formats: JPG, PNG, WebP (max 5 MB per photo).
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-[#D6336C] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B02458] disabled:opacity-50"
          >
            {submitting && <Loader2 size={15} className="animate-spin" />}
            {submitting ? 'Submitting Review...' : 'Submit Review'}
          </button>
        </form>
      )}

      {/* Approved Reviews List or Empty State */}
      {reviews.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#F0E2E5] bg-white px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#FFEEF3] text-[#D6336C]">
            <Star size={20} />
          </div>
          <h3 className="font-display text-lg font-semibold text-[#2A1620]">
            No Approved Reviews Yet
          </h3>
          <p className="mt-1 text-sm text-[#7B6470]">
            Be the first to share your experience with this product.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {visibleReviews.map((r) => (
              <article
                key={r._id}
                className="flex flex-col justify-between rounded-2xl border border-[#F0E2E5] bg-white p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          className={
                            i < r.rating
                              ? 'fill-[#FFB627] text-[#FFB627]'
                              : 'text-[#E5D5DA]'
                          }
                        />
                      ))}
                    </div>
                    {r.createdAt && (
                      <time className="text-xs text-[#7B6470]">
                        {new Date(r.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </time>
                    )}
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#2A1620]">
                    {r.comment}
                  </p>

                  {r.images?.length > 0 && (
                    <div className="mt-3.5 grid grid-cols-4 gap-2 sm:grid-cols-5">
                      {r.images.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => onOpenLightbox?.(img)}
                          aria-label={`Enlarge review photo ${i + 1}`}
                          className="group relative aspect-square overflow-hidden rounded-lg border border-[#F0E2E5] bg-[#FFEEF3]"
                        >
                          <Image
                            src={img}
                            alt={`Customer photo ${i + 1}`}
                            fill
                            sizes="80px"
                            quality={60}
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute inset-0 flex items-center justify-center bg-[#2A1620]/30 opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn size={14} className="text-white" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F0E2E5] pt-3">
                  <span className="text-xs font-semibold text-[#2A1620]">
                    {r.customerName}
                  </span>
                  {r.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F5EA] px-2 py-0.5 text-[11px] font-medium text-[#1F6B41]">
                      <BadgeCheck size={12} /> Verified Purchase
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>

          {hasMore && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex items-center justify-center rounded-full border border-[#D6336C] bg-white px-6 py-2.5 text-sm font-medium text-[#D6336C] transition hover:bg-[#FFEEF3]"
              >
                Load More Reviews
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
