import { useEffect, useState, type FormEvent } from 'react';
import { Check, ExternalLink, Image as ImageIcon, Palette, RotateCcw } from 'lucide-react';
import {
  DEFAULT_SITE_SETTINGS,
  deriveHoverHex,
  isLightHexColor,
  isValidHexColor,
  THEME_PRESETS,
  validateSiteSettings,
  type ValidationErrors,
} from '../utils/exchange';
import {
  buildWhatsappSupportUrl,
  formatWhatsappDisplay,
  normalizeWhatsappNumber,
} from '../utils/whatsapp';
import { WhatsAppIcon } from './WhatsAppButton';
import type { SiteSettings } from '../types/bitveda';

interface CustomizeSiteTabProps {
  siteSettings: SiteSettings;
  onSaveSiteSettings: (settings: SiteSettings) => Promise<void> | void;
}

function ImageUrlPreview({ url, alt, label }: { url: string; alt: string; label: string }) {
  const [failed, setFailed] = useState(false);
  const trimmed = url.trim();
  const isHttps = /^https:\/\/.+/i.test(trimmed);

  useEffect(() => {
    setFailed(false);
  }, [trimmed]);

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3 text-center">
      {isHttps && !failed ? (
        <img
          src={trimmed}
          alt={alt || label}
          onError={() => setFailed(true)}
          className="h-24 w-full rounded-lg object-contain"
        />
      ) : (
        <div className="flex h-24 flex-col items-center justify-center gap-1.5 text-slate-400">
          <ImageIcon className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px]">
            {failed ? 'Unable to load image URL' : `No ${label.toLowerCase()} set`}
          </span>
        </div>
      )}
    </div>
  );
}

interface ColorPickerFieldProps {
  id: string;
  label: string;
  hint: string;
  value: string;
  error?: string;
  onChange: (next: string) => void;
}

function ColorPickerField({ id, label, hint, value, error, onChange }: ColorPickerFieldProps) {
  const safePickerValue = isValidHexColor(value) ? value : '#0B52F5';
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#0B1220]">
        {label}
      </label>
      <p className="mt-0.5 text-[11px] text-[#526075]">{hint}</p>
      <div className="mt-1.5 flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={safePickerValue}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
        />
        <input
          id={id}
          type="text"
          maxLength={7}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="#0B52F5"
          className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] uppercase outline-none focus:border-[#0B52F5] focus:bg-white"
        />
      </div>
      {error && (
        <p className="mt-1 text-xs text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function CustomizeSiteTab({ siteSettings, onSaveSiteSettings }: CustomizeSiteTabProps) {
  const [form, setForm] = useState<SiteSettings>(siteSettings);
  const [errors, setErrors] = useState<ValidationErrors<SiteSettings>>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(siteSettings);
  }, [siteSettings]);

  const updateField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validation = validateSiteSettings(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setSaved(false);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await onSaveSiteSettings({
        brandName: form.brandName.trim(),
        logoImageUrl: form.logoImageUrl.trim(),
        bannerText: form.bannerText.trim(),
        heroEyebrow: form.heroEyebrow.trim(),
        heroTitle: form.heroTitle.trim(),
        heroHighlight: form.heroHighlight.trim(),
        heroSubtitle: form.heroSubtitle.trim(),
        heroImageUrl: form.heroImageUrl.trim(),
        heroImageAlt: form.heroImageAlt.trim(),
        promoHeading: form.promoHeading.trim(),
        promoDescription: form.promoDescription.trim(),
        promoImageUrl: form.promoImageUrl.trim(),
        footerTagline: form.footerTagline.trim(),
        footerCopyright: form.footerCopyright.trim(),
        primaryColor: form.primaryColor.trim().toUpperCase(),
        primaryHoverColor: form.primaryHoverColor.trim().toUpperCase(),
        accentColor: form.accentColor.trim().toUpperCase(),
        backgroundColor: form.backgroundColor.trim().toUpperCase(),
        surfaceColor: form.surfaceColor.trim().toUpperCase(),
        textColor: form.textColor.trim().toUpperCase(),
        footerBgColor: form.footerBgColor.trim().toUpperCase(),
        walletBgColor: form.walletBgColor.trim().toUpperCase(),
        whatsappNumber: normalizeWhatsappNumber(form.whatsappNumber),
        whatsappMessage: form.whatsappMessage.trim(),
      });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Header action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1220]">
            Customize Site Text &amp; Images
          </h2>
          <p className="mt-1 text-xs text-[#526075]">
            Edit live headings, banner copy, footer text, logo, and featured HTTPS image URLs across the storefront.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setForm(DEFAULT_SITE_SETTINGS);
              setErrors({});
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#526075] hover:bg-slate-50 hover:text-[#0B1220]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC] disabled:opacity-60"
          >
            {saved ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saved</span>
              </>
            ) : (
              <span>{saving ? 'Saving...' : 'Save Site Changes'}</span>
            )}
          </button>
        </div>
      </div>

      {/* WhatsApp Support Settings */}
      {(() => {
        const previewUrl = buildWhatsappSupportUrl(form.whatsappNumber, form.whatsappMessage);
        const formatted = formatWhatsappDisplay(form.whatsappNumber);
        return (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#25D366] text-white">
                    <WhatsAppIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0B1220]">
                      WhatsApp Support
                    </h3>
                    <p className="text-[11px] text-[#526075]">
                      Updates the floating WhatsApp button, FAQ banner, and footer link for all users.
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    previewUrl
                      ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                      : 'border-slate-200 bg-slate-50 text-[#526075]'
                  }`}
                >
                  {previewUrl ? 'Active on site' : 'Pending number'}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="site-whatsapp-number"
                    className="block text-xs font-semibold text-[#0B1220]"
                  >
                    WhatsApp Number (with country code)
                  </label>
                  <input
                    id="site-whatsapp-number"
                    type="tel"
                    inputMode="tel"
                    maxLength={20}
                    value={form.whatsappNumber}
                    onChange={(e) => updateField('whatsappNumber', e.target.value)}
                    placeholder="e.g. 919876543210"
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#25D366] focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Digits only with country code (e.g. 91 for India). Save to connect all WhatsApp buttons directly to your chat.
                  </p>
                  {errors.whatsappNumber && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {errors.whatsappNumber}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="site-whatsapp-message"
                    className="block text-xs font-semibold text-[#0B1220]"
                  >
                    Default Pre-filled Message
                  </label>
                  <input
                    id="site-whatsapp-message"
                    type="text"
                    maxLength={300}
                    value={form.whatsappMessage}
                    onChange={(e) => updateField('whatsappMessage', e.target.value)}
                    placeholder="Hello Bitveda Support, I need help..."
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-[#0B1220] outline-none focus:border-[#25D366] focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Automatically filled when a user taps WhatsApp.
                  </p>
                  {errors.whatsappMessage && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {errors.whatsappMessage}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
                  Live WhatsApp Preview
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatted || 'Enter a number to enable WhatsApp support.'}
                </p>
              </div>
              <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/60 p-4 text-center">
                {previewUrl ? (
                  <div className="space-y-3">
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1EBE5D]"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      <span>Test WhatsApp Link</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <p className="truncate font-mono text-[10px] text-[#526075]">{previewUrl}</p>
                  </div>
                ) : (
                  <p className="py-2 text-xs text-[#526075]">
                    WhatsApp Support buttons are visible to all users. Save a valid number with country code (e.g. <span className="font-mono">919876543210</span>) to open direct chat.
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Site Colors & Theme */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#0B52F5]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#0B1220]">
              Site Colors &amp; Theme
            </h3>
          </div>

          <div>
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
              Quick Theme Presets
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEME_PRESETS.map((preset) => {
                const isActive =
                  form.primaryColor.toUpperCase() === preset.colors.primaryColor.toUpperCase() &&
                  form.accentColor.toUpperCase() === preset.colors.accentColor.toUpperCase() &&
                  form.footerBgColor.toUpperCase() === preset.colors.footerBgColor.toUpperCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, ...preset.colors }));
                      setErrors((prev) => ({
                        ...prev,
                        primaryColor: undefined,
                        primaryHoverColor: undefined,
                        accentColor: undefined,
                        backgroundColor: undefined,
                        surfaceColor: undefined,
                        textColor: undefined,
                        footerBgColor: undefined,
                        walletBgColor: undefined,
                      }));
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-[#0B52F5] bg-[#EEF4FF] text-[#0B1220]'
                        : 'border-slate-200 bg-white text-[#526075] hover:border-slate-300 hover:text-[#0B1220]'
                    }`}
                  >
                    <span className="flex shrink-0 -space-x-1">
                      <span
                        className="h-4 w-4 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: preset.colors.primaryColor }}
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: preset.colors.accentColor }}
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: preset.colors.footerBgColor }}
                      />
                    </span>
                    <span className="truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ColorPickerField
              id="color-primary"
              label="Primary Brand Color"
              hint="Buttons, links, banner & highlights"
              value={form.primaryColor}
              error={errors.primaryColor}
              onChange={(next) => {
                updateField('primaryColor', next);
                if (isValidHexColor(next)) {
                  updateField('primaryHoverColor', deriveHoverHex(next));
                }
              }}
            />
            <ColorPickerField
              id="color-primary-hover"
              label="Primary Hover Color"
              hint="Hover state on main buttons"
              value={form.primaryHoverColor}
              error={errors.primaryHoverColor}
              onChange={(next) => updateField('primaryHoverColor', next)}
            />
            <ColorPickerField
              id="color-accent"
              label="Accent / Buy Color"
              hint="Buy USDT buttons & positive badges"
              value={form.accentColor}
              error={errors.accentColor}
              onChange={(next) => updateField('accentColor', next)}
            />
            <ColorPickerField
              id="color-bg"
              label="Page Background"
              hint="Main storefront background"
              value={form.backgroundColor}
              error={errors.backgroundColor}
              onChange={(next) => updateField('backgroundColor', next)}
            />
            <ColorPickerField
              id="color-surface"
              label="Section Surface Tint"
              hint="Hero gradient & alternate sections"
              value={form.surfaceColor}
              error={errors.surfaceColor}
              onChange={(next) => updateField('surfaceColor', next)}
            />
            <ColorPickerField
              id="color-text"
              label="Main Text Color"
              hint="Headings and primary body ink"
              value={form.textColor}
              error={errors.textColor}
              onChange={(next) => updateField('textColor', next)}
            />
            <ColorPickerField
              id="color-footer"
              label="Dark Section Color"
              hint="Dark showcase & referral section band"
              value={form.footerBgColor}
              error={errors.footerBgColor}
              onChange={(next) => updateField('footerBgColor', next)}
            />
            <ColorPickerField
              id="color-wallet-bg"
              label="Homepage Wallet Background"
              hint="Wallet card color on homepage & drawer for all users"
              value={form.walletBgColor}
              error={errors.walletBgColor}
              onChange={(next) => updateField('walletBgColor', next)}
            />
          </div>
        </div>

        {/* Live Theme Mini Preview */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
              Live Color Preview
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Preview before saving changes to the live site.
            </p>
          </div>
          <div
            className="overflow-hidden rounded-xl border border-slate-200 shadow-xs"
            style={{
              backgroundColor: isValidHexColor(form.backgroundColor)
                ? form.backgroundColor
                : '#FFFFFF',
            }}
          >
            <div
              className="px-3 py-1.5 text-center text-[10px] font-semibold text-white"
              style={{
                backgroundColor: isValidHexColor(form.primaryColor)
                  ? form.primaryColor
                  : '#0B52F5',
              }}
            >
              {form.brandName || 'Bitveda'} Announcement Bar
            </div>
            <div
              className="space-y-2.5 p-3.5"
              style={{
                backgroundColor: isValidHexColor(form.surfaceColor)
                  ? form.surfaceColor
                  : '#F8FBFF',
              }}
            >
              <div
                className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-[10px] font-semibold ${
                  isLightHexColor(form.walletBgColor)
                    ? 'border border-slate-200 text-[#0B1220]'
                    : 'text-white'
                }`}
                style={{
                  backgroundColor: isValidHexColor(form.walletBgColor)
                    ? form.walletBgColor
                    : '#081024',
                }}
              >
                <span>INR Wallet</span>
                <span className="font-mono tabular-nums">₹12,500.00</span>
              </div>
              <p
                className="font-display text-sm font-extrabold leading-snug"
                style={{
                  color: isValidHexColor(form.textColor) ? form.textColor : '#0B1220',
                }}
              >
                {form.heroTitle || 'Buy & Sell USDT.'}{' '}
                <span
                  style={{
                    color: isValidHexColor(form.primaryColor)
                      ? form.primaryColor
                      : '#0B52F5',
                  }}
                >
                  {form.heroHighlight || 'Instant Payouts.'}
                </span>
              </p>
              <div className="flex gap-2">
                <span
                  className="inline-flex h-7 flex-1 items-center justify-center rounded-lg text-[10px] font-semibold text-white"
                  style={{
                    backgroundColor: isValidHexColor(form.primaryColor)
                      ? form.primaryColor
                      : '#0B52F5',
                  }}
                >
                  Sell USDT
                </span>
                <span
                  className="inline-flex h-7 flex-1 items-center justify-center rounded-lg text-[10px] font-semibold text-white"
                  style={{
                    backgroundColor: isValidHexColor(form.accentColor)
                      ? form.accentColor
                      : '#059669',
                  }}
                >
                  Buy USDT
                </span>
              </div>
            </div>
            <div
              className="px-3 py-2 text-[10px] font-medium text-slate-300"
              style={{
                backgroundColor: isValidHexColor(form.footerBgColor)
                  ? form.footerBgColor
                  : '#081024',
              }}
            >
              © {new Date().getFullYear()} {form.brandName || 'Bitveda'} Footer
            </div>
          </div>
          <p className="text-[11px] text-[#526075]">
            Changes apply immediately across the storefront once saved. The Admin Panel stays in crisp light mode for easy editing.
          </p>
        </div>
      </div>

      {/* Brand & Announcement Banner */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#0B1220]">
            Brand Identity &amp; Announcement Bar
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="site-brand-name" className="block text-xs font-semibold text-[#0B1220]">
                Brand Name
              </label>
              <input
                id="site-brand-name"
                type="text"
                maxLength={40}
                value={form.brandName}
                onChange={(e) => updateField('brandName', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
              {errors.brandName && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.brandName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="site-logo-url" className="block text-xs font-semibold text-[#0B1220]">
                Custom Logo Image URL (Optional, https://)
              </label>
              <input
                id="site-logo-url"
                type="url"
                maxLength={500}
                value={form.logoImageUrl}
                onChange={(e) => updateField('logoImageUrl', e.target.value)}
                placeholder="https://example.com/logo.png"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
              {errors.logoImageUrl && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.logoImageUrl}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="site-banner-text" className="block text-xs font-semibold text-[#0B1220]">
              Top Announcement Banner Text (Optional)
            </label>
            <input
              id="site-banner-text"
              type="text"
              maxLength={220}
              value={form.bannerText}
              onChange={(e) => updateField('bannerText', e.target.value)}
              placeholder="e.g. Zero fee weekend! Instant UPI & IMPS settlements active 24/7."
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 flex flex-col justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
              Logo Preview
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Shown in header &amp; footer.</p>
          </div>
          <ImageUrlPreview url={form.logoImageUrl} alt={form.brandName} label="Logo image" />
        </div>
      </div>

      {/* Hero Section Copy & Image */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#0B1220]">
            Hero Section Text &amp; Banner Image
          </h3>

          <div>
            <label htmlFor="site-hero-eyebrow" className="block text-xs font-semibold text-[#0B1220]">
              Eyebrow Label
            </label>
            <input
              id="site-hero-eyebrow"
              type="text"
              maxLength={100}
              value={form.heroEyebrow}
              onChange={(e) => updateField('heroEyebrow', e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="site-hero-title" className="block text-xs font-semibold text-[#0B1220]">
                Main Heading
              </label>
              <input
                id="site-hero-title"
                type="text"
                maxLength={100}
                value={form.heroTitle}
                onChange={(e) => updateField('heroTitle', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
              {errors.heroTitle && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.heroTitle}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="site-hero-highlight" className="block text-xs font-semibold text-[#0B1220]">
                Highlighted Heading (Blue)
              </label>
              <input
                id="site-hero-highlight"
                type="text"
                maxLength={100}
                value={form.heroHighlight}
                onChange={(e) => updateField('heroHighlight', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="site-hero-subtitle" className="block text-xs font-semibold text-[#0B1220]">
              Subtitle Description
            </label>
            <textarea
              id="site-hero-subtitle"
              rows={2}
              maxLength={350}
              value={form.heroSubtitle}
              onChange={(e) => updateField('heroSubtitle', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="site-hero-img" className="block text-xs font-semibold text-[#0B1220]">
                Hero Banner Image URL (Optional, https://)
              </label>
              <input
                id="site-hero-img"
                type="url"
                maxLength={500}
                value={form.heroImageUrl}
                onChange={(e) => updateField('heroImageUrl', e.target.value)}
                placeholder="https://example.com/hero-banner.png"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
              {errors.heroImageUrl && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.heroImageUrl}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="site-hero-alt" className="block text-xs font-semibold text-[#0B1220]">
                Hero Image Alt Text
              </label>
              <input
                id="site-hero-alt"
                type="text"
                maxLength={120}
                value={form.heroImageAlt}
                onChange={(e) => updateField('heroImageAlt', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 flex flex-col justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
              Hero Image Preview
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Rendered neatly below the hero highlights.</p>
          </div>
          <ImageUrlPreview url={form.heroImageUrl} alt={form.heroImageAlt} label="Hero image" />
        </div>
      </div>

      {/* Promo Section Image & Copy */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#0B1220]">
            Optional Promo Banner Section
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="site-promo-heading" className="block text-xs font-semibold text-[#0B1220]">
                Promo Heading
              </label>
              <input
                id="site-promo-heading"
                type="text"
                maxLength={100}
                value={form.promoHeading}
                onChange={(e) => updateField('promoHeading', e.target.value)}
                placeholder="e.g. Fast OTC Bulk Rates"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="site-promo-img" className="block text-xs font-semibold text-[#0B1220]">
                Promo Image URL (https://)
              </label>
              <input
                id="site-promo-img"
                type="url"
                maxLength={500}
                value={form.promoImageUrl}
                onChange={(e) => updateField('promoImageUrl', e.target.value)}
                placeholder="https://example.com/promo-banner.jpg"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
              {errors.promoImageUrl && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.promoImageUrl}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="site-promo-desc" className="block text-xs font-semibold text-[#0B1220]">
              Promo Description
            </label>
            <textarea
              id="site-promo-desc"
              rows={2}
              maxLength={260}
              value={form.promoDescription}
              onChange={(e) => updateField('promoDescription', e.target.value)}
              placeholder="Optional description shown next to the promo image on the storefront."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 flex flex-col justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
              Promo Image Preview
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Shown when promo heading or image is set.</p>
          </div>
          <ImageUrlPreview url={form.promoImageUrl} alt={form.promoHeading} label="Promo image" />
        </div>
      </div>

      {/* Footer Copy */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-[#0B1220]">Footer Text</h3>
        <div>
          <label htmlFor="site-footer-tagline" className="block text-xs font-semibold text-[#0B1220]">
            Footer Brand Summary
          </label>
          <textarea
            id="site-footer-tagline"
            rows={2}
            maxLength={280}
            value={form.footerTagline}
            onChange={(e) => updateField('footerTagline', e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
          />
        </div>

        <div>
          <label htmlFor="site-footer-copy" className="block text-xs font-semibold text-[#0B1220]">
            Copyright / Disclaimer Note
          </label>
          <input
            id="site-footer-copy"
            type="text"
            maxLength={180}
            value={form.footerCopyright}
            onChange={(e) => updateField('footerCopyright', e.target.value)}
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
          />
        </div>
      </div>
    </form>
  );
}
