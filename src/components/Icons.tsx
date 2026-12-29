import { useEffect, useState } from 'react';

interface LogoProps {
  className?: string;
  brandName?: string;
  logoImageUrl?: string;
}

export function BitvedaWordmark({
  className = '',
  brandName = 'Bitveda',
  logoImageUrl = '',
}: LogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const cleanLogo = logoImageUrl.trim();
  const useCustomLogo = /^https:\/\/.+/i.test(cleanLogo) && !imgFailed;
  const displayName = brandName.trim() || 'Bitveda';

  useEffect(() => {
    setImgFailed(false);
  }, [cleanLogo]);

  const isDefaultName = displayName.toLowerCase() === 'bitveda';

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${className}`}>
      {useCustomLogo ? (
        <img
          src={cleanLogo}
          alt={displayName}
          onError={() => setImgFailed(true)}
          className="h-7 w-7 shrink-0 rounded-lg object-contain"
        />
      ) : (
        <svg
          width="28"
          height="28"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="32" height="32" rx="9" fill="#0B52F5" />
          <path
            d="M9.5 10.5L16 22.5L22.5 10.5"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.2 10.5L16 17.4L19.8 10.5"
            stroke="#93C5FD"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span className="font-display text-[20px] font-extrabold tracking-[-0.03em] text-[#0B1220]">
        {isDefaultName ? (
          <>
            Bit<span className="text-[#0B52F5]">veda</span>
          </>
        ) : (
          displayName
        )}
      </span>
    </span>
  );
}

export function PipelineStepIllustration({ step }: { step: 1 | 2 | 3 | 4 | 5 }) {
  if (step === 1) {
    return (
      <div className="flex h-24 items-center justify-center" aria-hidden="true">
        <div className="flex h-20 w-16 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 shadow-xs">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#059669] text-lg font-bold text-white">
            ₮
          </div>
          <div className="mt-2.5 h-1.5 w-8 rounded-full bg-slate-200" />
          <div className="mt-1.5 h-1.5 w-5 rounded-full bg-slate-200" />
        </div>
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="flex h-24 items-center justify-center" aria-hidden="true">
        <div className="flex w-full max-w-[168px] flex-col items-center rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-3 text-center">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#059669] text-xs font-extrabold text-white">
            B
          </div>
          <span className="mt-1.5 text-[11px] font-semibold text-emerald-900">Bitveda Vault</span>
          <span className="mt-0.5 font-mono text-[10px] text-emerald-700">Unique TRC20</span>
        </div>
      </div>
    );
  }
  if (step === 3) {
    return (
      <div className="flex h-24 items-center justify-center" aria-hidden="true">
        <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
          <circle cx="36" cy="36" r="24" stroke="#E2E8F0" strokeWidth="5" />
          <circle
            cx="36"
            cy="36"
            r="24"
            stroke="#0B52F5"
            strokeWidth="5"
            strokeDasharray="48 110"
            strokeLinecap="round"
          />
          <circle cx="36" cy="36" r="14" fill="#EEF4FF" />
          <path
            d="M37.5 28L31.5 37H36L34.5 44L40.5 35H36L37.5 28Z"
            fill="#0B52F5"
          />
        </svg>
      </div>
    );
  }
  if (step === 4) {
    return (
      <div className="flex h-24 items-center justify-center" aria-hidden="true">
        <svg width="110" height="64" viewBox="0 0 110 64" fill="none">
          <path
            d="M22 44L48 34L62 40L88 18"
            stroke="#059669"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="44" r="12" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
          <text x="22" y="48.5" textAnchor="middle" fill="#059669" fontSize="13" fontWeight="700">
            ₹
          </text>
          <circle cx="88" cy="18" r="12" fill="#059669" />
          <text x="88" y="22.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
            ₹
          </text>
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-24 items-center justify-center" aria-hidden="true">
      <div className="flex flex-col items-center">
        <svg width="56" height="44" viewBox="0 0 56 44" fill="none">
          <path d="M28 5L8 16H48L28 5Z" fill="#0B52F5" />
          <rect x="12" y="19" width="6" height="15" rx="1.5" fill="#1D6BFF" />
          <rect x="25" y="19" width="6" height="15" rx="1.5" fill="#1D6BFF" />
          <rect x="38" y="19" width="6" height="15" rx="1.5" fill="#1D6BFF" />
          <rect x="7" y="36" width="42" height="4" rx="2" fill="#0B1220" />
        </svg>
        <span className="mt-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#0B52F5]">
          IMPS / UPI
        </span>
      </div>
    </div>
  );
}

export function FeatureIllustration({ kind }: { kind: 'rates' | 'fees' | 'process' | 'support' }) {
  if (kind === 'rates') {
    return (
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF]" aria-hidden="true">
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
          <path d="M8 29L16 21L22 25L32 13" stroke="#0B52F5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M25 13H32V20" stroke="#0B52F5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="29" cy="29" r="7" fill="#059669" />
          <text x="29" y="32.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">₹</text>
        </svg>
      </div>
    );
  }
  if (kind === 'fees') {
    return (
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF]" aria-hidden="true">
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
          <path d="M20 5L32 10V20C32 27.2 26.8 33 20 35C13.2 33 8 27.2 8 20V10L20 5Z" fill="#0B52F5" />
          <text x="20" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="800" fontFamily="monospace">
            0%
          </text>
        </svg>
      </div>
    );
  }
  if (kind === 'process') {
    return (
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#ECFDF5]" aria-hidden="true">
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
          <rect x="11" y="6" width="18" height="28" rx="4" fill="#FFFFFF" stroke="#0B1220" strokeWidth="2.2" />
          <path d="M16 20L19 23L24.5 17" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="17" y1="29.5" x2="23" y2="29.5" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF]" aria-hidden="true">
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
        <path d="M10 22V19C10 13.48 14.48 9 20 9C25.52 9 30 13.48 30 19V22" stroke="#0B52F5" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="7.5" y="19.5" width="5" height="9" rx="2.5" fill="#0B52F5" />
        <rect x="27.5" y="19.5" width="5" height="9" rx="2.5" fill="#0B52F5" />
        <path d="M29 28.5C29 31.2 26.2 33 22 33" stroke="#0B1220" strokeWidth="2" strokeLinecap="round" />
        <circle cx="20" cy="33" r="2" fill="#0B1220" />
      </svg>
    </div>
  );
}
