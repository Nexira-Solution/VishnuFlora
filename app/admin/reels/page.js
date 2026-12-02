'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  Loader2,
  Video,
  Eye,
  EyeOff,
} from 'lucide-react';
import { uploadFile } from '@/lib/uploadFile';

const emptyForm = {
  title: '',
  videoUrl: '',
  thumbnail: '',
  instagramLink: '',
  product: '',
  sortOrder: 0,
  isActive: true,
};

const EXT_MIME = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
};

function normalizeSelectedFile(file) {
  if (file.type) return file;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const inferred = EXT_MIME[ext];
  if (!inferred) return file;
  return new File([file], file.name, { type: inferred });
}

function UploadSlot({
  value,
  accept,
  folder,
  placeholder,
  icon: Icon,
  preview: PreviewComp,
  onChange,
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef();

  async function handleFile(e) {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;

    const file = normalizeSelectedFile(raw);
    setUploading(true);
    setProgress(0);
    try {
      const url = await uploadFile(file, folder, (pct) => setProgress(pct));
      onChange(url);
      toast.success('Uploaded');
    } catch (err) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <div
          onClick={() => !uploading && fileRef.current?.click()}
          className="w-full h-32 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-brand-magenta transition-colors overflow-hidden relative bg-brand-cream/40"
        >
          {value ? (
            PreviewComp ? (
              <PreviewComp url={value} />
            ) : (
              <img src={value} alt="Reel thumbnail" className="w-full h-full object-cover" />
            )
          ) : (
            <div className="flex flex-col items-center gap-1 text-brand-ink/40 text-xs px-2 text-center">
              <Icon size={22} />
              <span>{placeholder}</span>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center gap-1">
              <Loader2 size={22} className="animate-spin text-brand-magenta" />
              {progress > 0 && (
                <span className="text-[11px] font-medium text-brand-magenta">{progress}%</span>
              )}
            </div>
          )}
        </div>

        {value && !uploading && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            aria-label="Clear uploaded media"
            className="absolute right-2 top-2 rounded-full bg-black/65 p-1 text-white hover:bg-black/80"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleFile}
      />

      <input
        placeholder={`Or paste URL — ${placeholder}`}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs text-brand-ink/70"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function VideoPreview({ url }) {
  return (
    <video
      src={url}
      className="w-full h-full object-cover"
      muted
      playsInline
      onMouseEnter={(e) => e.target.play().catch(() => {})}
      onMouseLeave={(e) => {
        e.target.pause();
        e.target.currentTime = 0;
      }}
    />
  );
}

export default function AdminReelsPage() {
  const [reels, setReels] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        fetch('/api/reels?all=true'),
        fetch('/api/products?limit=200'),
      ]);
      const d1 = await r1.json();
      const d2 = await r2.json();
      if (!r1.ok) {
        toast.error(d1.error || 'Could not load reels');
      } else {
        setReels(d1.reels || []);
      }
      if (r2.ok) {
        setProducts(d2.products || []);
      }
    } catch {
      toast.error('Could not load reels');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function startEdit(reel) {
    setEditingId(reel._id);
    setForm({
      title: reel.title || '',
      videoUrl: reel.videoUrl || '',
      thumbnail: reel.thumbnail || '',
      instagramLink: reel.instagramLink || '',
      product: reel.product?._id || reel.product || '',
      sortOrder: reel.sortOrder ?? 0,
      isActive: reel.isActive !== false,
    });
    setShowForm(true);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function submit(e) {
    e.preventDefault();
    if (!form.videoUrl.trim()) {
      toast.error('Please upload a reel video or paste a video URL');
      return;
    }

    setSubmitting(true);
    const payload = {
      title: form.title.trim(),
      videoUrl: form.videoUrl.trim(),
      thumbnail: form.thumbnail.trim(),
      instagramLink: form.instagramLink.trim(),
      product: form.product || null,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: Boolean(form.isActive),
    };

    try {
      const url = editingId ? `/api/reels/${editingId}` : '/api/reels';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || (editingId ? 'Could not update reel' : 'Could not add reel'));
        return;
      }
      toast.success(editingId ? 'Reel updated' : 'Reel added');
      closeForm();
      load();
    } catch {
      toast.error('Network error — please try again');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActive(reel) {
    try {
      const res = await fetch(`/api/reels/${reel._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: reel.isActive === false }),
      });
      if (!res.ok) {
        toast.error('Could not update reel visibility');
        return;
      }
      toast.success(reel.isActive === false ? 'Reel activated' : 'Reel hidden');
      load();
    } catch {
      toast.error('Network error');
    }
  }

  async function remove(id) {
    if (!confirm('Delete this reel permanently?')) return;
    try {
      const res = await fetch(`/api/reels/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        toast.error('Could not delete reel');
        return;
      }
      if (editingId === id) closeForm();
      toast.success('Reel deleted');
      load();
    } catch {
      toast.error('Network error');
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-display text-2xl font-bold text-brand-magenta">Shop by Reels</h1>
        <button onClick={openNew} className="btn-primary flex items-center gap-1 text-sm">
          <Plus size={16} /> Add Reel
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card-soft p-5 mb-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold text-lg">{editingId ? 'Edit Reel' : 'New Reel'}</h2>
            <button type="button" onClick={closeForm} className="text-brand-ink/50 hover:text-brand-ink">
              <X size={18} />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-brand-ink/60 mb-1">Video * (.mp4, .mov, .webm)</p>
              <UploadSlot
                value={form.videoUrl}
                accept="video/mp4,video/quicktime,video/webm,video/*"
                folder="reels-videos"
                placeholder="Click to upload video"
                icon={Video}
                preview={VideoPreview}
                onChange={(url) => setForm((f) => ({ ...f, videoUrl: url }))}
              />
            </div>
            <div>
              <p className="text-xs font-medium text-brand-ink/60 mb-1">Thumbnail image (.jpg, .png, .webp)</p>
              <UploadSlot
                value={form.thumbnail}
                accept="image/jpeg,image/png,image/webp,image/avif,image/*"
                folder="reels-thumbs"
                placeholder="Click to upload thumbnail"
                icon={Upload}
                onChange={(url) => setForm((f) => ({ ...f, thumbnail: url }))}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-brand-ink/60 mb-1">Reel Title (optional)</label>
              <input
                placeholder="e.g. Fresh Rose Bouquet Unboxing"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-brand-ink/60 mb-1">Display Order</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-brand-ink/60 mb-1">Instagram Reel Link (optional)</label>
              <input
                placeholder="https://www.instagram.com/reel/..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                value={form.instagramLink}
                onChange={(e) => setForm({ ...form, instagramLink: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-brand-ink/60 mb-1">Link to Product (optional)</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                value={form.product}
                onChange={(e) => setForm({ ...form, product: e.target.value })}
              >
                <option value="">No linked product</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active (visible on storefront)
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary text-sm flex items-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              {submitting ? 'Saving…' : (editingId ? 'Save Changes' : 'Create Reel')}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="text-sm px-4 py-2 rounded-lg border border-gray-300 text-brand-ink/70 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-center text-brand-ink/40 py-10 text-sm">Loading reels...</p>
      ) : reels.length === 0 ? (
        <div className="card-soft p-10 text-center text-sm text-brand-ink/40">
          No reels yet. Click &ldquo;Add Reel&rdquo; to upload your first reel.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {reels.map((r) => {
            const active = r.isActive !== false;
            return (
              <div key={r._id} className="card-soft overflow-hidden flex flex-col">
                <div className="relative aspect-[9/16] bg-brand-cream overflow-hidden">
                  {r.thumbnail ? (
                    <img src={r.thumbnail} alt={r.title || 'Reel thumbnail'} className="w-full h-full object-cover" />
                  ) : r.videoUrl ? (
                    <VideoPreview url={r.videoUrl} />
                  ) : null}
                  <span
                    className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      active ? 'bg-emerald-600 text-white' : 'bg-gray-700/80 text-white'
                    }`}
                  >
                    {active ? 'Active' : 'Hidden'}
                  </span>
                </div>

                <div className="p-3 space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-brand-ink line-clamp-1">
                      {r.title || r.product?.name || 'Untitled Reel'}
                    </p>
                    {r.title && r.product?.name && (
                      <p className="text-[11px] text-brand-ink/55 line-clamp-1">
                        {r.product.name}
                      </p>
                    )}
                    <p className="text-[11px] text-brand-ink/45">Order: {r.sortOrder ?? 0}</p>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-brand-ink/10">
                    <button
                      type="button"
                      onClick={() => toggleActive(r)}
                      title={active ? 'Hide reel' : 'Show reel'}
                      aria-label={active ? 'Hide reel' : 'Show reel'}
                      className="text-brand-ink/70 hover:text-brand-magenta transition-colors"
                    >
                      {active ? <Eye size={15} /> : <EyeOff size={15} />}
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => startEdit(r)}
                        title="Edit reel"
                        aria-label={`Edit reel ${r.title || ''}`}
                        className="text-brand-ink/70 hover:text-brand-magenta transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(r._id)}
                        title="Delete reel"
                        aria-label={`Delete reel ${r.title || ''}`}
                        className="text-brand-magenta hover:opacity-75 transition-opacity"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
