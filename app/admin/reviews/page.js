'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  BadgeCheck,
  Check,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';

const STATUS_TABS = ['All', 'Pending', 'Approved', 'Rejected'];

const STATUS_BADGE = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

async function uploadAdminReviewImage(file) {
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
  if (!signRes.ok) throw new Error(sign.error || 'Could not sign upload');

  const putRes = await fetch(sign.uploadUrl, {
    method: 'PUT',
    headers: sign.headers,
    body: file,
  });
  if (!putRes.ok) throw new Error(`Upload failed for ${file.name}`);
  return sign.url;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [savingId, setSavingId] = useState('');
  const [lightboxImg, setLightboxImg] = useState('');

  // Add Review modal/form state
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    product: '',
    customerName: '',
    rating: 5,
    comment: '',
    images: [],
    isFeatured: false,
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/reviews?all=true');
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to load reviews');
        return;
      }
      const list = data.reviews || [];
      setReviews(list);
      const drafts = {};
      for (const r of list) {
        drafts[r._id] = r.adminNotes || '';
      }
      setNoteDrafts(drafts);
    } catch {
      toast.error('Could not load reviews');
    } finally {
      setLoading(false);
    }
  }

  async function loadProducts() {
    try {
      const res = await fetch('/api/products?limit=200');
      const data = await res.json();
      setProducts(data.products || []);
    } catch {}
  }

  useEffect(() => {
    load();
    loadProducts();
  }, []);

  async function updateReview(id, body, successMsg) {
    setSavingId(id);
    try {
      const res = await fetch(`/api/reviews/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Update failed');
        return;
      }
      if (successMsg) toast.success(successMsg);
      await load();
    } catch {
      toast.error('Network error while updating review');
    } finally {
      setSavingId('');
    }
  }

  async function removeReview(id) {
    if (!confirm('Delete this review permanently?')) return;
    setSavingId(id);
    try {
      const res = await fetch(`/api/reviews/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        toast.error('Could not delete review');
        return;
      }
      toast.success('Review deleted');
      await load();
    } catch {
      toast.error('Network error while deleting review');
    } finally {
      setSavingId('');
    }
  }

  async function handleImageUpload(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setUploading(true);
    try {
      const urls = [];
      for (const file of files) {
        const url = await uploadAdminReviewImage(file);
        urls.push(url);
      }
      setForm((f) => ({ ...f, images: [...f.images, ...urls].slice(0, 5) }));
    } catch (err) {
      toast.error(err?.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  }

  function removeImage(idx) {
    setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  }

  function closeForm() {
    setShowForm(false);
    setForm({
      product: '',
      customerName: '',
      rating: 5,
      comment: '',
      images: [],
      isFeatured: false,
    });
  }

  async function submitNewReview(e) {
    e.preventDefault();
    if (!form.product || !form.customerName.trim()) {
      toast.error('Select a product and enter a customer name');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Review added and approved');
        closeForm();
        load();
      } else {
        toast.error(data.error || 'Could not add review');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSubmitting(false);
    }
  }

  const statusCounts = useMemo(() => {
    const counts = { All: reviews.length, Pending: 0, Approved: 0, Rejected: 0 };
    for (const r of reviews) {
      const st = r.status || (r.isApproved ? 'Approved' : 'Pending');
      if (counts[st] !== undefined) counts[st] += 1;
    }
    return counts;
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((r) => {
      const st = r.status || (r.isApproved ? 'Approved' : 'Pending');
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (!q) return true;
      const prodName = (r.product?.name || '').toLowerCase();
      const custName = (r.customerName || '').toLowerCase();
      const orderNum = (r.order?.orderNumber || '').toLowerCase();
      return prodName.includes(q) || custName.includes(q) || orderNum.includes(q);
    });
  }, [reviews, statusFilter, searchQuery]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-magenta">
            Product Reviews
          </h1>
          <p className="text-xs text-brand-ink/60">
            Moderate verified customer reviews, inspect photos, and manage product ratings.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="btn-primary flex items-center gap-1.5 text-sm"
        >
          <Plus size={16} /> Add Review
        </button>
      </div>

      {/* Filter Tabs + Search */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-brand-sand bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-brand-magenta text-white'
                    : 'bg-brand-ivory text-brand-ink/70 hover:bg-brand-lavender/40'
                }`}
              >
                {tab} ({statusCounts[tab]})
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-ink/40"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product or customer..."
            className="h-9 w-full rounded-full border border-brand-sand bg-brand-ivory pl-9 pr-8 text-xs outline-none focus:border-brand-magenta"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-ink/40 hover:text-brand-ink"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Add Review Form */}
      {showForm && (
        <form onSubmit={submitNewReview} className="card-soft mb-6 grid gap-4 p-5 sm:grid-cols-2">
          <div className="flex items-center justify-between sm:col-span-2">
            <h2 className="text-lg font-semibold">New Review</h2>
            <button type="button" onClick={closeForm}>
              <X size={18} />
            </button>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-brand-ink/60">
              Product
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={form.product}
              onChange={(e) => setForm({ ...form, product: e.target.value })}
            >
              <option value="">Select a product…</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-ink/60">
              Customer Name
            </label>
            <input
              placeholder="e.g. Priya S."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-ink/60">
              Rating
            </label>
            <div className="flex gap-1 py-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => setForm({ ...form, rating: i + 1 })}
                >
                  <Star
                    size={22}
                    className={
                      i < form.rating
                        ? 'fill-brand-gold text-brand-gold'
                        : 'text-brand-ink/20'
                    }
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-brand-ink/60">
              Comment
            </label>
            <textarea
              rows={3}
              placeholder="What did the customer say?"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-brand-ink/60">
              Photos (optional)
            </label>
            <div className="mb-2 flex flex-wrap gap-2">
              {form.images.map((url, i) => (
                <div
                  key={i}
                  className="relative h-16 w-16 overflow-hidden rounded-lg border border-gray-200"
                >
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute right-0 top-0 rounded-bl-lg bg-black/60 p-0.5 text-white"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
              <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-gray-300 text-brand-ink/40">
                {uploading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <ImagePlus size={18} />
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
              </label>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
            Feature on homepage
          </label>

          <div className="flex gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex items-center gap-2 text-sm disabled:opacity-60"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              {submitting ? 'Saving…' : 'Add Review'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Review Moderation List */}
      {loading ? (
        <div className="py-12 text-center text-sm text-brand-ink/50">
          Loading reviews...
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((r) => {
            const st = r.status || (r.isApproved ? 'Approved' : 'Pending');
            const isBusy = savingId === r._id;

            return (
              <div key={r._id} className="card-soft p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    {/* Top row: Rating + Status + Badges */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={14}
                            className={
                              i < r.rating
                                ? 'fill-brand-gold text-brand-gold'
                                : 'text-brand-ink/20'
                            }
                          />
                        ))}
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          STATUS_BADGE[st] || STATUS_BADGE.Pending
                        }`}
                      >
                        {st}
                      </span>
                      {r.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                          <BadgeCheck size={12} /> Verified Purchase
                        </span>
                      )}
                      {r.isFeatured && (
                        <span className="rounded-full bg-brand-pink/20 px-2.5 py-0.5 text-[11px] font-semibold text-brand-magenta">
                          Featured
                        </span>
                      )}
                      <span className="text-xs text-brand-ink/50">
                        {new Date(r.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    {/* Product & Customer Meta */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-ink/70">
                      <span>
                        Customer:{' '}
                        <strong className="text-brand-ink">{r.customerName}</strong>
                      </span>
                      {r.product && (
                        <span>
                          Product:{' '}
                          <Link
                            href={`/product/${r.product.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 font-medium text-brand-magenta hover:underline"
                          >
                            {r.product.name} <ExternalLink size={11} />
                          </Link>
                        </span>
                      )}
                    </div>

                    {/* Verified Order Details */}
                    {r.order && (
                      <div className="mt-2 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-brand-ivory px-3 py-1.5 text-[11px] text-brand-ink/75">
                        <Link
                          href={`/admin/orders/${r.order._id}`}
                          className="font-semibold text-brand-magenta hover:underline"
                        >
                          Order #{r.order.orderNumber}
                        </Link>
                        <span className="capitalize">Status: {r.order.status}</span>
                        <span className="capitalize">
                          Payment: {r.order.paymentMethod?.toUpperCase()} ({r.order.paymentStatus})
                        </span>
                        {r.order.total != null && (
                          <span>Total: {formatINR(r.order.total)}</span>
                        )}
                      </div>
                    )}

                    {/* Feedback Text */}
                    <p className="mt-3 whitespace-pre-line text-sm text-brand-ink">
                      {r.comment || <span className="italic text-brand-ink/40">No written comment.</span>}
                    </p>

                    {/* Customer Uploaded Photos */}
                    {r.images?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {r.images.map((url, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setLightboxImg(url)}
                            className="group relative h-16 w-16 overflow-hidden rounded-lg border border-brand-sand"
                          >
                            <img
                              src={url}
                              alt={`Review image ${i + 1}`}
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Internal Admin Notes */}
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={noteDrafts[r._id] ?? ''}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [r._id]: e.target.value }))
                        }
                        placeholder="Internal admin note (hidden from customers)..."
                        className="h-8 flex-1 rounded-lg border border-brand-sand bg-brand-ivory px-2.5 text-xs outline-none focus:border-brand-magenta"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateReview(
                            r._id,
                            { adminNotes: noteDrafts[r._id] ?? '' },
                            'Admin note saved'
                          )
                        }
                        className="h-8 rounded-lg border border-brand-sand bg-white px-3 text-xs font-medium text-brand-ink hover:bg-brand-ivory disabled:opacity-50"
                      >
                        Save Note
                      </button>
                    </div>
                  </div>

                  {/* Moderation Actions */}
                  <div className="flex flex-wrap gap-2 lg:w-44 lg:flex-col">
                    {st !== 'Approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateReview(
                            r._id,
                            { status: 'Approved', adminNotes: noteDrafts[r._id] ?? '' },
                            'Review approved & published'
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Check size={14} /> Approve
                      </button>
                    )}

                    {st !== 'Rejected' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateReview(
                            r._id,
                            { status: 'Rejected', adminNotes: noteDrafts[r._id] ?? '' },
                            'Review rejected'
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
                      >
                        <X size={14} /> Reject
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        updateReview(
                          r._id,
                          { isFeatured: !r.isFeatured },
                          r.isFeatured ? 'Removed from featured' : 'Marked as featured'
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-sand bg-white px-3 py-2 text-xs font-medium text-brand-magenta transition hover:bg-brand-ivory disabled:opacity-50"
                    >
                      <Star
                        size={14}
                        className={r.isFeatured ? 'fill-brand-magenta' : ''}
                      />
                      {r.isFeatured ? 'Featured' : 'Feature'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => removeReview(r._id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredReviews.length === 0 && (
            <p className="py-10 text-center text-sm text-brand-ink/40">
              No reviews match the current filter.
            </p>
          )}
        </div>
      )}

      {/* Enlarge Image Lightbox */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg('')}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImg('')}
            aria-label="Close image preview"
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X size={20} />
          </button>
          <img
            src={lightboxImg}
            alt="Customer review photo"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
