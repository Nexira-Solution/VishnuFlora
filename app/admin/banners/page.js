'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Eye,
  GripVertical,
  Loader2,
  Monitor,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

const emptyForm = {
  title: '',
  description: '',
  desktopImage: '',
  desktopImageMeta: undefined,
  mobileImage: '',
  mobileImageMeta: undefined,
  buttonLabel: 'Explore Collections',
  buttonLink: '/collections',
  displayOrder: 1,
  isActive: true,
  autoplayInterval: 6000,
  imagePositionDesktop: 'center center',
  imagePositionMobile: 'center center',
};

const POSITION_PRESETS = [
  'center center',
  'center top',
  'center bottom',
  'left center',
  'right center',
  '50% 25%',
  '50% 75%',
];

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_BYTES = 8 * 1024 * 1024;

async function uploadHeroImage(file) {
  const signRes = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contentType: file.type,
      size: file.size,
      folder: 'hero',
    }),
  });
  const signData = await signRes.json();
  if (!signRes.ok) throw new Error(signData.error || 'Could not start upload');

  const putRes = await fetch(signData.uploadUrl, {
    method: 'PUT',
    headers: signData.headers,
    body: file,
  });
  if (!putRes.ok) throw new Error('Upload to storage failed');

  return {
    url: signData.url,
    meta: { name: file.name, type: file.type, size: file.size },
  };
}

export default function AdminHeroBannerManagementPage() {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [uploadingField, setUploadingField] = useState(''); // 'desktopImage' | 'mobileImage' | ''
  const [saving, setSaving] = useState(false);

  const [dragIdx, setDragIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [reordering, setReordering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const desktopFileRef = useRef(null);
  const mobileFileRef = useRef(null);

  async function loadSlides() {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/hero-slides?all=true');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load hero slides');
      setSlides(data.slides || []);
    } catch (err) {
      setLoadError(err.message || 'Failed to load hero slides');
      toast.error(err.message || 'Failed to load hero slides');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSlides();
  }, []);

  async function handleFileChange(e, field) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Use a JPG, PNG, WebP or AVIF image');
      input.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error('Image must be 8 MB or less');
      input.value = '';
      return;
    }

    setUploadingField(field);
    try {
      const { url, meta } = await uploadHeroImage(file);
      const metaField = field === 'mobileImage' ? 'mobileImageMeta' : 'desktopImageMeta';
      setForm((prev) => ({ ...prev, [field]: url, [metaField]: meta }));
      toast.success(field === 'mobileImage' ? 'Mobile hero image uploaded' : 'Desktop hero image uploaded');
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploadingField('');
      input.value = '';
    }
  }

  function openCreate() {
    const nextOrder = slides.length
      ? Math.max(...slides.map((s) => Number(s.displayOrder) || 0)) + 1
      : 1;
    setEditingId(null);
    setForm({ ...emptyForm, displayOrder: nextOrder });
    setShowPreview(true);
    setPreviewDevice('desktop');
    setShowForm(true);
  }

  function openEdit(s) {
    setEditingId(s._id);
    setForm({
      title: s.title || '',
      description: s.description || '',
      desktopImage: s.desktopImage || '',
      desktopImageMeta: s.desktopImageMeta,
      mobileImage: s.mobileImage || '',
      mobileImageMeta: s.mobileImageMeta,
      buttonLabel: s.buttonLabel ?? 'Explore Collections',
      buttonLink: s.buttonLink ?? '/collections',
      displayOrder: s.displayOrder ?? 1,
      isActive: s.isActive ?? true,
      autoplayInterval: s.autoplayInterval ?? 6000,
      imagePositionDesktop: s.imagePositionDesktop || 'center center',
      imagePositionMobile: s.imagePositionMobile || 'center center',
    });
    setShowPreview(true);
    setPreviewDevice('desktop');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function submitForm(e) {
    e.preventDefault();
    if (uploadingField || saving) return;

    if (!form.title.trim()) {
      toast.error('Hero slide title is required');
      return;
    }
    if (!form.desktopImage) {
      toast.error('Please upload a desktop hero image');
      return;
    }

    setSaving(true);
    const isEditing = Boolean(editingId);
    try {
      const res = await fetch(
        isEditing ? `/api/hero-slides/${editingId}` : '/api/hero-slides',
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || (isEditing ? 'Failed to update slide' : 'Failed to create slide'));
      }
      toast.success(isEditing ? 'Hero slide updated & published' : 'Hero slide created');
      closeForm();
      loadSlides();
    } catch (err) {
      toast.error(err.message || 'Failed to save hero slide');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(slide) {
    try {
      const res = await fetch(`/api/hero-slides/${slide._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !slide.isActive }),
      });
      if (!res.ok) throw new Error('Update failed');
      toast.success(slide.isActive ? 'Slide hidden from homepage' : 'Slide activated on homepage');
      loadSlides();
    } catch {
      toast.error('Failed to update slide visibility');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/hero-slides/${deleteTarget._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Hero slide deleted');
      setDeleteTarget(null);
      loadSlides();
    } catch {
      toast.error('Failed to delete hero slide');
    } finally {
      setDeleting(false);
    }
  }

  async function persistOrder(reordered) {
    setSlides(reordered.map((s, idx) => ({ ...s, displayOrder: idx + 1 })));
    setReordering(true);
    try {
      const res = await fetch('/api/hero-slides/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((s) => s._id) }),
      });
      if (!res.ok) throw new Error('Reorder failed');
      toast.success('Slide display order updated');
    } catch {
      toast.error('Could not save new slide order');
      loadSlides();
    } finally {
      setReordering(false);
    }
  }

  function handleDrop(dropIdx) {
    if (dragIdx === null || dragIdx === dropIdx) {
      setDragIdx(null);
      setDragOverIdx(null);
      return;
    }
    const next = [...slides];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(dropIdx, 0, moved);
    setDragIdx(null);
    setDragOverIdx(null);
    persistOrder(next);
  }

  function moveSlide(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    persistOrder(next);
  }

  const activePreviewImage =
    previewDevice === 'mobile' && form.mobileImage ? form.mobileImage : form.desktopImage;
  const activePreviewPos =
    previewDevice === 'mobile'
      ? form.imagePositionMobile || 'center center'
      : form.imagePositionDesktop || 'center center';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-brand-magenta sm:text-3xl">
            Hero Banner Management
          </h1>
          <p className="mt-1 text-xs text-brand-ink/60 sm:text-sm">
            Manage homepage hero carousel images, copy, links, focal positions, and drag-and-drop slide order.
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-1.5 text-sm">
          <Plus size={16} /> Add Hero Slide
        </button>
      </div>

      {/* Create / Edit Slide Modal Card */}
      {showForm && (
        <form onSubmit={submitForm} className="card-soft space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-flora-petal pb-3">
            <h2 className="font-display text-lg font-semibold text-flora-ink">
              {editingId ? 'Edit Hero Slide' : 'Create Hero Slide'}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-sand px-3 py-1.5 text-xs font-medium text-brand-ink transition hover:border-brand-magenta"
              >
                <Eye size={14} /> {showPreview ? 'Hide Banner Preview' : 'Preview Banner'}
              </button>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Close slide editor"
                className="rounded-full p-1 text-brand-ink/60 hover:bg-flora-petal hover:text-brand-ink"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Complete Live Hero Banner Preview */}
          {showPreview && (
            <div className="space-y-2.5 rounded-2xl border border-[#F0D5DF] bg-[#FFF9F4] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-flora-mute">
                  Live Hero Banner Preview ({previewDevice === 'desktop' ? 'Desktop 100vh' : 'Mobile 75svh'})
                </span>
                <div className="flex items-center gap-1.5 rounded-full border border-[#F0D5DF] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                      previewDevice === 'desktop'
                        ? 'bg-[#244A25] text-white'
                        : 'text-flora-mute hover:text-flora-ink'
                    }`}
                  >
                    <Monitor size={13} /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                      previewDevice === 'mobile'
                        ? 'bg-[#244A25] text-white'
                        : 'text-flora-mute hover:text-flora-ink'
                    }`}
                  >
                    <Smartphone size={13} /> Mobile
                  </button>
                </div>
              </div>

              <div
                className={`relative mx-auto overflow-hidden rounded-xl bg-gradient-to-br from-[#FFF9F4] via-[#FFEEF3] to-[#E3F5EA] shadow-sm ${
                  previewDevice === 'desktop' ? 'h-64 w-full sm:h-80' : 'h-[360px] max-w-[270px]'
                }`}
              >
                {activePreviewImage ? (
                  <img
                    src={activePreviewImage}
                    alt="Hero slide preview"
                    className="h-full w-full object-cover"
                    style={{ objectPosition: activePreviewPos }}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-flora-mute">
                    Upload a hero image to preview framing
                  </div>
                )}

                <div
                  className="pointer-events-none absolute bottom-0 left-0 h-[38%] min-h-[120px] w-full md:h-[32%]"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(20, 10, 10, 0.65) 0%, rgba(20, 10, 10, 0.18) 55%, rgba(20, 10, 10, 0) 100%)',
                  }}
                />

                <div
                  className={`absolute inset-x-0 bottom-0 text-left ${
                    previewDevice === 'mobile' ? 'p-4' : 'p-6 sm:p-8'
                  }`}
                >
                  <h3
                    className={`line-clamp-2 font-display font-semibold leading-tight text-white drop-shadow ${
                      previewDevice === 'mobile' ? 'text-xl' : 'max-w-lg text-2xl sm:text-3xl'
                    }`}
                  >
                    {form.title || 'A Garden of Beautiful Moments'}
                  </h3>
                  {form.description && (
                    <p
                      className={`mt-1.5 line-clamp-2 font-body text-white/90 ${
                        previewDevice === 'mobile' ? 'text-xs' : 'max-w-md text-sm'
                      }`}
                    >
                      {form.description}
                    </p>
                  )}
                  {form.buttonLabel && (
                    <span
                      className={`mt-3 inline-flex items-center gap-1.5 rounded-full bg-white font-semibold text-[#244A25] shadow-sm ${
                        previewDevice === 'mobile'
                          ? 'px-4 py-2 text-xs'
                          : 'px-5 py-2.5 text-xs sm:text-sm'
                      }`}
                    >
                      <span>{form.buttonLabel}</span>
                      <ArrowRight size={14} />
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Desktop & Mobile Image Uploaders */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-medium text-brand-ink/70">
                Desktop Image * <span className="text-brand-ink/45">(JPG, PNG, WebP, AVIF · max 8 MB)</span>
              </p>
              <div
                onClick={() => !uploadingField && desktopFileRef.current?.click()}
                className="relative flex h-40 w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-brand-sand bg-flora-cream transition hover:border-brand-magenta"
              >
                {form.desktopImage ? (
                  <img
                    src={form.desktopImage}
                    alt="Desktop hero preview"
                    className="h-full w-full object-cover"
                    style={{ objectPosition: form.imagePositionDesktop || 'center center' }}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-xs text-brand-ink/50">
                    <Upload size={22} />
                    <span>Click to upload desktop hero image</span>
                  </div>
                )}
                {uploadingField === 'desktopImage' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                    <Loader2 size={24} className="animate-spin text-brand-magenta" />
                  </div>
                )}
              </div>
              <input
                ref={desktopFileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => handleFileChange(e, 'desktopImage')}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-xs font-medium text-brand-ink/70">
                  Mobile Image <span className="text-brand-ink/45">(optional portrait crop)</span>
                </p>
                {form.mobileImage && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, mobileImage: '', mobileImageMeta: undefined }))
                    }
                    className="text-[11px] font-medium text-brand-magenta hover:underline"
                  >
                    Clear mobile image
                  </button>
                )}
              </div>
              <div
                onClick={() => !uploadingField && mobileFileRef.current?.click()}
                className="relative flex h-40 w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-brand-sand bg-flora-cream transition hover:border-brand-magenta"
              >
                {form.mobileImage ? (
                  <img
                    src={form.mobileImage}
                    alt="Mobile hero preview"
                    className="h-full w-full object-cover"
                    style={{ objectPosition: form.imagePositionMobile || 'center center' }}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 px-4 text-center text-xs text-brand-ink/50">
                    <Upload size={20} />
                    <span>Optional mobile image (uses desktop image if empty)</span>
                  </div>
                )}
                {uploadingField === 'mobileImage' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                    <Loader2 size={24} className="animate-spin text-brand-magenta" />
                  </div>
                )}
              </div>
              <input
                ref={mobileFileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => handleFileChange(e, 'mobileImage')}
              />
            </div>
          </div>

          {/* Slide Text & CTA Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-brand-ink/70">
                Slide Title *
              </label>
              <input
                required
                placeholder="e.g. A Garden of Beautiful Moments"
                className="w-full rounded-lg border border-brand-sand px-3 py-2 text-sm outline-none focus:border-brand-magenta"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-brand-ink/70">
                Description
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Discover the beauty of fresh flowers."
                className="w-full rounded-lg border border-brand-sand px-3 py-2 text-sm outline-none focus:border-brand-magenta"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-brand-ink/70">
                CTA Button Label
              </label>
              <input
                placeholder="Explore Collections"
                className="w-full rounded-lg border border-brand-sand px-3 py-2 text-sm outline-none focus:border-brand-magenta"
                value={form.buttonLabel}
                onChange={(e) => setForm({ ...form, buttonLabel: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-brand-ink/70">
                CTA Button Destination URL
              </label>
              <input
                placeholder="/collections"
                className="w-full rounded-lg border border-brand-sand px-3 py-2 text-sm outline-none focus:border-brand-magenta"
                value={form.buttonLink}
                onChange={(e) => setForm({ ...form, buttonLink: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-brand-ink/70">
                Desktop Image Position
              </label>
              <div className="flex gap-2">
                <select
                  className="w-full rounded-lg border border-brand-sand px-3 py-2 text-sm outline-none focus:border-brand-magenta"
                  value={
                    POSITION_PRESETS.includes(form.imagePositionDesktop)
                      ? form.imagePositionDesktop
                      : '__custom__'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') {
                      setForm({ ...form, imagePositionDesktop: e.target.value });
                    }
                  }}
                >
                  {POSITION_PRESETS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                  <option value="__custom__">Custom CSS position</option>
                </select>
                <input
                  aria-label="Desktop CSS object position"
                  placeholder="center center"
                  className="w-36 rounded-lg border border-brand-sand px-2.5 py-2 text-xs outline-none focus:border-brand-magenta"
                  value={form.imagePositionDesktop}
                  onChange={(e) => setForm({ ...form, imagePositionDesktop: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-brand-ink/70">
                Mobile Image Position
              </label>
              <div className="flex gap-2">
                <select
                  className="w-full rounded-lg border border-brand-sand px-3 py-2 text-sm outline-none focus:border-brand-magenta"
                  value={
                    POSITION_PRESETS.includes(form.imagePositionMobile)
                      ? form.imagePositionMobile
                      : '__custom__'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') {
                      setForm({ ...form, imagePositionMobile: e.target.value });
                    }
                  }}
                >
                  {POSITION_PRESETS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                  <option value="__custom__">Custom CSS position</option>
                </select>
                <input
                  aria-label="Mobile CSS object position"
                  placeholder="center center"
                  className="w-36 rounded-lg border border-brand-sand px-2.5 py-2 text-xs outline-none focus:border-brand-magenta"
                  value={form.imagePositionMobile}
                  onChange={(e) => setForm({ ...form, imagePositionMobile: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-brand-ink/70">
                Display Order *
              </label>
              <input
                type="number"
                min="0"
                required
                className="w-full rounded-lg border border-brand-sand px-3 py-2 text-sm outline-none focus:border-brand-magenta"
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-brand-ink/70">
                Autoplay Interval (ms)
              </label>
              <input
                type="number"
                min="2500"
                max="30000"
                step="500"
                className="w-full rounded-lg border border-brand-sand px-3 py-2 text-sm outline-none focus:border-brand-magenta"
                value={form.autoplayInterval}
                onChange={(e) => setForm({ ...form, autoplayInterval: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-flora-petal pt-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-flora-ink">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#D6336C]"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Active (visible on homepage hero carousel)
            </label>

            <div className="flex items-center gap-2">
              <button type="button" onClick={closeForm} className="btn-secondary text-sm">
                Cancel
              </button>
              <button
                type="submit"
                disabled={Boolean(uploadingField) || saving}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                <span>
                  {uploadingField
                    ? 'Uploading...'
                    : saving
                    ? 'Saving...'
                    : editingId
                    ? 'Save Changes'
                    : 'Create Slide'}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Drag & Drop Order Banner Tip */}
      {slides.length > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-[#FAD1DE] bg-white px-4 py-2.5 text-xs text-brand-ink/70">
          <span className="flex items-center gap-2">
            <ArrowUpDown size={14} className="text-brand-magenta" />
            Drag and drop any slide card (or use the up/down arrows) to reorder carousel slides.
          </span>
          {reordering && (
            <span className="inline-flex items-center gap-1 font-medium text-brand-magenta">
              <Loader2 size={12} className="animate-spin" /> Saving order...
            </span>
          )}
        </div>
      )}

      {/* Loading / Error / Empty / Slide Cards */}
      {loading ? (
        <div className="flex h-44 items-center justify-center rounded-2xl border border-flora-petal bg-white text-sm text-flora-mute">
          <Loader2 size={18} className="mr-2 animate-spin text-brand-magenta" />
          Loading hero carousel slides...
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p>{loadError}</p>
          <button onClick={loadSlides} className="mt-3 btn-secondary text-xs">
            Retry
          </button>
        </div>
      ) : slides.length === 0 ? (
        <div className="card-soft p-10 text-center">
          <p className="font-display text-lg font-semibold text-flora-ink">
            No hero carousel slides configured
          </p>
          <p className="mt-1 text-sm text-flora-mute">
            Add your first floral slide to showcase on the homepage hero banner.
          </p>
          <button onClick={openCreate} className="btn-primary mt-4 inline-flex items-center gap-1.5 text-sm">
            <Plus size={16} /> Add Hero Slide
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {slides.map((s, idx) => (
            <div
              key={s._id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverIdx !== idx) setDragOverIdx(idx);
              }}
              onDrop={() => handleDrop(idx)}
              onDragEnd={() => {
                setDragIdx(null);
                setDragOverIdx(null);
              }}
              className={`card-soft overflow-hidden transition-all ${
                dragOverIdx === idx && dragIdx !== idx
                  ? 'ring-2 ring-brand-magenta'
                  : ''
              } ${dragIdx === idx ? 'opacity-60' : ''}`}
            >
              <div className="relative h-48 bg-flora-petal">
                <img
                  src={s.desktopImage}
                  alt={s.title || 'Hero slide'}
                  className="h-full w-full object-cover"
                  style={{ objectPosition: s.imagePositionDesktop || 'center center' }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 left-0 h-[40%] w-full"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(20, 10, 10, 0.65) 0%, rgba(20, 10, 10, 0) 100%)',
                  }}
                />
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <span
                    title="Drag to reorder"
                    className="inline-flex cursor-grab items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-flora-ink shadow-sm active:cursor-grabbing"
                  >
                    <GripVertical size={12} /> #{s.displayOrder}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      s.isActive
                        ? 'bg-emerald-600/95 text-white'
                        : 'bg-zinc-700/85 text-white'
                    }`}
                  >
                    {s.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="absolute inset-x-3 bottom-2.5">
                  <p className="line-clamp-1 font-display text-base font-semibold text-white">
                    {s.title}
                  </p>
                  {s.description && (
                    <p className="line-clamp-1 text-xs text-white/85">{s.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-3.5">
                <div className="min-w-0 text-xs text-brand-ink/65">
                  <p className="truncate font-medium text-brand-ink">
                    CTA: {s.buttonLabel || 'None'} {s.buttonLink ? `(${s.buttonLink})` : ''}
                  </p>
                  <p className="mt-0.5 truncate">
                    Interval: {(s.autoplayInterval || 6000) / 1000}s · Desktop: {s.imagePositionDesktop || 'center center'}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSlide(idx, -1)}
                    disabled={idx === 0 || reordering}
                    aria-label="Move slide earlier"
                    className="rounded p-1.5 text-brand-ink/55 hover:bg-flora-petal hover:text-brand-ink disabled:opacity-30"
                  >
                    <ChevronUp size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlide(idx, 1)}
                    disabled={idx === slides.length - 1 || reordering}
                    aria-label="Move slide later"
                    className="rounded p-1.5 text-brand-ink/55 hover:bg-flora-petal hover:text-brand-ink disabled:opacity-30"
                  >
                    <ChevronDown size={15} />
                  </button>
                  <label className="mx-1 flex cursor-pointer items-center gap-1 text-xs font-medium text-brand-ink/80">
                    <input
                      type="checkbox"
                      className="accent-[#D6336C]"
                      checked={s.isActive}
                      onChange={() => toggleActive(s)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="rounded p-1.5 text-brand-ink/65 hover:bg-flora-petal hover:text-brand-magenta"
                    aria-label="Edit hero slide"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    className="rounded p-1.5 text-brand-magenta hover:bg-flora-petal"
                    aria-label="Delete hero slide"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lift">
            <h3 className="font-display text-lg font-semibold text-flora-ink">
              Delete Hero Slide?
            </h3>
            <p className="mt-2 text-sm text-flora-mute">
              Are you sure you want to remove <strong className="text-flora-ink">{deleteTarget.title}</strong> from the hero carousel? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Slide'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
