import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  generateBannerSlideId,
  isValidHttpsUrl,
  sortBannerSlides,
  validateBannerSlide,
  type BannerSlideErrors,
} from '../utils/bannerSlides';
import type { BannerSlide } from '../types/bitveda';

interface BannerSlidesManagerProps {
  slides: BannerSlide[];
  onSaveSlide: (slide: BannerSlide) => Promise<void> | void;
  onDeleteSlide: (slideId: string) => Promise<void> | void;
}

function SlideThumbnail({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState(false);
  const trimmed = url.trim();
  const valid = isValidHttpsUrl(trimmed);

  useEffect(() => {
    setFailed(false);
  }, [trimmed]);

  if (!valid || failed) {
    return (
      <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-400">
        <ImageIcon className="h-4 w-4" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={trimmed}
      alt={title || 'Banner preview'}
      onError={() => setFailed(true)}
      className="h-16 w-28 shrink-0 rounded-xl border border-slate-200 object-cover"
    />
  );
}

export function BannerSlidesManager({
  slides,
  onSaveSlide,
  onDeleteSlide,
}: BannerSlidesManagerProps) {
  const sorted = sortBannerSlides(slides);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [title, setTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [orderInput, setOrderInput] = useState('0');
  const [enabled, setEnabled] = useState(true);
  const [errors, setErrors] = useState<BannerSlideErrors>({});
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setImageUrl('');
    setTitle('');
    setLinkUrl('');
    const nextOrder =
      sorted.length > 0 ? Math.min(999, Math.max(...sorted.map((s) => s.order)) + 1) : 1;
    setOrderInput(String(nextOrder));
    setEnabled(true);
    setErrors({});
  };

  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (slide: BannerSlide) => {
    setEditingId(slide.id);
    setImageUrl(slide.imageUrl);
    setTitle(slide.title);
    setLinkUrl(slide.linkUrl);
    setOrderInput(String(slide.order));
    setEnabled(slide.enabled);
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const orderNum = Number(orderInput);
    const validation = validateBannerSlide({
      imageUrl,
      title,
      linkUrl,
      order: orderNum,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await onSaveSlide({
        id: editingId ?? generateBannerSlideId(),
        imageUrl: imageUrl.trim(),
        title: title.trim(),
        linkUrl: linkUrl.trim(),
        order: Math.round(orderNum),
        enabled,
      });
      setSavedFlag(true);
      setFormOpen(false);
      resetForm();
      window.setTimeout(() => setSavedFlag(false), 2200);
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;
    const current = sorted[index];
    const neighbor = sorted[targetIndex];
    const nextCurrentOrder = neighbor.order === current.order ? targetIndex : neighbor.order;
    const nextNeighborOrder = neighbor.order === current.order ? index : current.order;
    await Promise.all([
      onSaveSlide({ ...current, order: nextCurrentOrder }),
      onSaveSlide({ ...neighbor, order: nextNeighborOrder }),
    ]);
  };

  return (
    <section
      aria-labelledby="banner-slides-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="banner-slides-heading"
            className="font-display text-base font-bold text-[#0B1220]"
          >
            Front Screen Scrolling Banner
          </h2>
          <p className="mt-1 text-xs text-[#526075]">
            Add HTTPS banner images shown as an auto-scrolling bar at the top of the front screen
            after users sign in.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedFlag && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#059669]">
              <Check className="h-3 w-3" aria-hidden="true" />
              Saved
            </span>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B52F5] px-3.5 text-xs font-semibold text-white hover:bg-[#0842CC]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Banner Image</span>
          </button>
        </div>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-blue-200 bg-[#F4F8FF] p-4 space-y-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#0B1220]">
              {editingId ? 'Edit Banner Slide' : 'New Banner Slide'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                resetForm();
              }}
              aria-label="Close banner slide form"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-[#0B1220]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-8 space-y-3">
              <div>
                <label
                  htmlFor="banner-image-url"
                  className="block text-xs font-semibold text-[#0B1220]"
                >
                  Image URL (required, https://)
                </label>
                <input
                  id="banner-image-url"
                  type="url"
                  maxLength={500}
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    if (errors.imageUrl) setErrors((prev) => ({ ...prev, imageUrl: undefined }));
                  }}
                  placeholder="https://example.com/promo-banner.jpg"
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5]"
                />
                {errors.imageUrl && (
                  <p className="mt-1 text-xs text-rose-600" role="alert">
                    {errors.imageUrl}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="banner-title"
                    className="block text-xs font-semibold text-[#0B1220]"
                  >
                    Caption Title (optional)
                  </label>
                  <input
                    id="banner-title"
                    type="text"
                    maxLength={80}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Zero Fee Weekend"
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="banner-order"
                    className="block text-xs font-semibold text-[#0B1220]"
                  >
                    Display Order (0–999)
                  </label>
                  <input
                    id="banner-order"
                    type="number"
                    min={0}
                    max={999}
                    step={1}
                    value={orderInput}
                    onChange={(e) => setOrderInput(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5]"
                  />
                  {errors.order && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {errors.order}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="banner-link-url"
                  className="block text-xs font-semibold text-[#0B1220]"
                >
                  Click-through Link URL (optional, https://)
                </label>
                <input
                  id="banner-link-url"
                  type="url"
                  maxLength={300}
                  value={linkUrl}
                  onChange={(e) => {
                    setLinkUrl(e.target.value);
                    if (errors.linkUrl) setErrors((prev) => ({ ...prev, linkUrl: undefined }));
                  }}
                  placeholder="https://example.com/offer"
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5]"
                />
                {errors.linkUrl && (
                  <p className="mt-1 text-xs text-rose-600" role="alert">
                    {errors.linkUrl}
                  </p>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0B1220]">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0B52F5] focus:ring-[#0B52F5]"
                />
                <span>Visible on storefront for signed-in users</span>
              </label>
            </div>

            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:col-span-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
                  Live Preview
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">Wide landscape (e.g. 16:5) looks sharpest.</p>
              </div>
              <SlideThumbnail url={imageUrl} title={title} />
              <div className="flex w-full gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    resetForm();
                  }}
                  className="h-9 flex-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#526075] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 flex-1 rounded-xl bg-[#0B52F5] px-3 text-xs font-semibold text-white hover:bg-[#0842CC] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Add Slide'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
          <ImageIcon className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
          <p className="mt-2 text-xs font-semibold text-[#0B1220]">No banner images added yet</p>
          <p className="mt-1 text-[11px] text-[#526075]">
            Click &ldquo;Add Banner Image&rdquo; to display a scrolling promo bar at the top of the
            front screen for signed-in users.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((slide, index) => (
            <div
              key={slide.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/50 p-3 sm:flex-nowrap sm:gap-4"
            >
              <SlideThumbnail url={slide.imageUrl} title={slide.title} />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-bold text-[#0B1220]">
                    {slide.title || 'Untitled Banner Slide'}
                  </p>
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                      slide.enabled
                        ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                        : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    {slide.enabled ? 'Active' : 'Hidden'}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">Order #{slide.order}</span>
                </div>
                <p className="mt-0.5 truncate font-mono text-[11px] text-[#526075]">
                  {slide.imageUrl}
                </p>
                {slide.linkUrl && (
                  <p className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-[11px] text-[#0B52F5]">
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{slide.linkUrl}</span>
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => void handleMove(index, -1)}
                  aria-label={`Move ${slide.title || 'slide'} up`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === sorted.length - 1}
                  onClick={() => void handleMove(index, 1)}
                  aria-label={`Move ${slide.title || 'slide'} down`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void onSaveSlide({ ...slide, enabled: !slide.enabled })}
                  className={`h-8 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                    slide.enabled
                      ? 'border-slate-200 bg-white text-[#526075] hover:bg-slate-50'
                      : 'border-emerald-200 bg-emerald-50 text-[#059669] hover:bg-emerald-100'
                  }`}
                >
                  {slide.enabled ? 'Hide' : 'Show'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(slide)}
                  aria-label={`Edit ${slide.title || 'slide'}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#0B52F5] hover:text-[#0B52F5]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteSlide(slide.id)}
                  aria-label={`Delete ${slide.title || 'slide'}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
