import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'nav' | 'mobile';
  onAction?: () => void;
}

export function PWAInstallButton({ variant = 'nav', onAction }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    onAction?.();
    await install();
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={handleInstallClick}
        className={
          variant === 'mobile'
            ? 'flex h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-[#0B52F5] transition-colors hover:bg-[#EEF4FF]'
            : 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm text-sm font-semibold text-[#0B52F5] transition-colors hover:text-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5]'
        }
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setShowIOSGuide(true);
            onAction?.();
          }}
          className={
            variant === 'mobile'
              ? 'flex h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-[#0B52F5] transition-colors hover:bg-[#EEF4FF]'
              : 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm text-sm font-semibold text-[#0B52F5] transition-colors hover:text-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5]'
          }
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 id="ios-install-title" className="pr-8 font-display text-lg font-extrabold text-[#0B1220]">
                Install Bitveda on iPhone
              </h3>
              <ol className="mt-3 space-y-2.5 text-sm text-[#526075]">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#0B52F5]">1.</span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Tap the <Share className="inline h-3.5 w-3.5 text-[#0B52F5]" />{' '}
                    <strong className="text-[#0B1220]">Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#0B52F5]">2.</span>
                  <span>
                    Scroll down and tap <strong className="text-[#0B1220]">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#0B52F5]">3.</span>
                  <span>
                    Tap <strong className="text-[#0B1220]">Add</strong> to launch Bitveda full-screen.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#0B52F5] text-sm font-semibold text-white hover:bg-[#0842CC]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-full bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Offline mode — showing cached app</span>
    </div>
  );
}
