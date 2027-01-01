import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Mail } from 'lucide-react';
import { BitvedaWordmark } from './Icons';
import { validateEmail } from '../utils/exchange';
import { buildWhatsappSupportUrl } from '../utils/whatsapp';
import type { LegalDocType, SiteSettings } from '../types/bitveda';

interface FooterProps {
  subscribedEmail: string | null;
  isAdmin: boolean;
  siteSettings?: SiteSettings;
  onSubscribe: (email: string) => void;
  onOpenLegal: (doc: LegalDocType) => void;
  onOpenAdmin: () => void;
  onOpenWhatsappInfo?: () => void;
}

export function Footer({
  subscribedEmail,
  isAdmin,
  siteSettings,
  onSubscribe,
  onOpenLegal,
  onOpenAdmin,
  onOpenWhatsappInfo,
}: FooterProps) {
  const [emailInput, setEmailInput] = useState(subscribedEmail ?? '');
  const [error, setError] = useState<string | null>(null);
  const whatsappUrl = buildWhatsappSupportUrl(
    siteSettings?.whatsappNumber,
    siteSettings?.whatsappMessage
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateEmail(emailInput);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    onSubscribe(emailInput.trim().toLowerCase());
  };

  return (
    <footer className="border-t border-slate-200 bg-[#FAFCFF]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-4">
            <a href="#home" className="inline-block">
              <BitvedaWordmark
                brandName={siteSettings?.brandName}
                logoImageUrl={siteSettings?.logoImageUrl}
              />
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#526075]">
              {siteSettings?.footerTagline ||
                'Bitveda is a high-speed USDT (TRC20) to INR conversion desk built for traders who value zero platform fees, clear rates, and fast bank or UPI payouts.'}
            </p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-bold tracking-[0.06em] text-[#0B1220] uppercase">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#526075]">
              <li>
                <a href="#home" className="transition-colors hover:text-[#0B52F5]">
                  Home
                </a>
              </li>
              <li>
                <a href="#guide" className="transition-colors hover:text-[#0B52F5]">
                  USDT Guide
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition-colors hover:text-[#0B52F5]">
                  How It Works
                </a>
              </li>
              <li>
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#25D366]"
                  >
                    WhatsApp Support
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenWhatsappInfo}
                    className="text-left transition-colors hover:text-[#25D366]"
                  >
                    WhatsApp Support
                  </button>
                )}
              </li>
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="transition-colors hover:text-[#0B52F5]"
                  >
                    Admin Panel
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Legal */}
          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-bold tracking-[0.06em] text-[#0B1220] uppercase">
              Terms &amp; Privacy
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#526075]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="text-left transition-colors hover:text-[#0B52F5]"
                >
                  Terms and Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="text-left transition-colors hover:text-[#0B52F5]"
                >
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Rate Alerts */}
          <div className="md:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-bold text-[#0B1220]">
                Rate Alerts &amp; Updates
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526075]">
                Receive daily USDT-to-INR rate alerts and referral commission updates.
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-4">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Enter your email"
                      aria-label="Email address for rate alerts"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0B1220] placeholder:text-slate-400 outline-none transition-colors focus:border-[#0B52F5]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0B52F5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5]"
                  >
                    <span>Subscribe</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {error && (
                  <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
                    {error}
                  </p>
                )}

                {subscribedEmail && !error && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#059669]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Subscribed for alerts: {subscribedEmail}</span>
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200/80 pt-6 text-xs text-[#526075]">
          <p>
            © 2026{' '}
            <strong className="font-semibold text-[#0B1220]">
              {siteSettings?.brandName || 'Bitveda'}
            </strong>
            . {siteSettings?.footerCopyright || 'All rights reserved. Data is synced with Firebase Firestore.'}
          </p>
        </div>
      </div>
    </footer>
  );
}
