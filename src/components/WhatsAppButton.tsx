import { useEffect, useRef } from 'react';
import { Settings, X } from 'lucide-react';
import { buildWhatsappSupportUrl, formatWhatsappDisplay } from '../utils/whatsapp';

interface WhatsAppButtonProps {
  whatsappNumber?: string | null;
  whatsappMessage?: string | null;
  isAdmin?: boolean;
  infoOpen?: boolean;
  onToggleInfo?: (open: boolean) => void;
  onOpenAdmin?: () => void;
}

export function WhatsAppIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.86 9.86 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.78 14.01c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.83-.11-.42-.13-.96-.31-1.65-.61-2.91-1.26-4.8-4.18-4.95-4.38-.15-.2-1.18-1.57-1.18-3s.75-2.13 1.02-2.42c.27-.29.59-.36.79-.36h.56c.18 0 .42-.07.66.5.24.59.82 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.2.73-.85.93-1.14.2-.29.39-.24.66-.15.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.7-.17 1.38Z" />
    </svg>
  );
}

export function WhatsAppButton({
  whatsappNumber,
  whatsappMessage,
  isAdmin = false,
  infoOpen = false,
  onToggleInfo,
  onOpenAdmin,
}: WhatsAppButtonProps) {
  const url = buildWhatsappSupportUrl(whatsappNumber, whatsappMessage);
  const displayNumber = formatWhatsappDisplay(whatsappNumber);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!infoOpen || url) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onToggleInfo?.(false);
      }
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onToggleInfo?.(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [infoOpen, url, onToggleInfo]);

  if (url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          displayNumber
            ? `Chat with Bitveda on WhatsApp Support (${displayNumber})`
            : 'Chat with Bitveda on WhatsApp Support'
        }
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(37,211,102,0.55)] transition-transform hover:scale-105 hover:bg-[#1EBE5D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 sm:px-5"
      >
        <WhatsAppIcon className="h-5 w-5 shrink-0" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    );
  }

  return (
    <div ref={containerRef} className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {infoOpen && (
        <div
          role="dialog"
          aria-labelledby="whatsapp-support-dialog-title"
          className="w-[min(20rem,calc(100vw-2.5rem))] rounded-2xl border border-emerald-200 bg-white p-4 shadow-[0_20px_50px_-15px_rgba(11,18,32,0.22)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#25D366] text-white">
                <WhatsAppIcon className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2
                  id="whatsapp-support-dialog-title"
                  className="font-display text-sm font-bold text-[#0B1220]"
                >
                  WhatsApp Support
                </h2>
                <p className="text-[11px] font-medium text-[#059669]">Available for all users</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleInfo?.(false)}
              aria-label="Close WhatsApp Support dialog"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1220]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#526075]">
            {isAdmin
              ? 'Your WhatsApp Support button is visible to all users. Save your WhatsApp number under Customize to activate direct chat links.'
              : 'Our WhatsApp Support number is being updated right now. Please check back shortly to chat with us directly.'}
          </p>

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                onToggleInfo?.(false);
                onOpenAdmin();
              }}
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1EBE5D]"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Set WhatsApp Number</span>
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => onToggleInfo?.(!infoOpen)}
        aria-expanded={infoOpen}
        aria-haspopup="dialog"
        aria-label="WhatsApp Support"
        className="inline-flex h-12 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(37,211,102,0.55)] transition-transform hover:scale-105 hover:bg-[#1EBE5D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 sm:px-5"
      >
        <WhatsAppIcon className="h-5 w-5 shrink-0" />
        <span className="hidden sm:inline">WhatsApp</span>
      </button>
    </div>
  );
}
