import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { ensureUserProfile } from '../lib/firestoreRepo';
import type { UserAccount } from '../types/bitveda';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (account: UserAccount) => void;
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      let profile: UserAccount;
      try {
        profile = await ensureUserProfile(result.user);
      } catch (profileErr) {
        console.error('Profile sync fallback after sign-in:', profileErr);
        profile = {
          id: result.user.uid,
          fullName: result.user.displayName ?? result.user.email?.split('@')[0] ?? 'Bitveda Trader',
          mobile: '',
          email: result.user.email ?? '',
          referralCode: 'BITVEDA',
          createdAt: new Date().toISOString(),
        };
      }
      onAuthenticated(profile);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in was cancelled. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Your browser blocked the Google sign-in popup. Please allow popups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Authentication yet.`
        );
      } else {
        setError(
          err instanceof Error ? err.message : 'Unable to sign in with Google right now.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in modal"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1220]"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.06em] text-[#0B52F5] uppercase">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Bitveda Account</span>
        </p>
        <h2
          id="auth-modal-title"
          className="mt-2 font-display text-2xl font-extrabold text-[#0B1220]"
        >
          Sign in to Bitveda
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#526075]">
          Use your Google account to sync your USDT deposit orders, INR wallet balance, bank
          withdrawals, and referral link securely across devices.
        </p>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="mt-6 inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#0B1220] shadow-xs transition-colors hover:border-[#0B52F5] hover:bg-[#F4F8FF] disabled:opacity-60"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        {error && (
          <p className="mt-3 text-center text-xs font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}

        <p className="mt-5 text-center text-[11px] leading-relaxed text-[#526075]">
          By continuing, your Bitveda profile and wallet ledger are stored in Firebase Firestore
          protected by your Google identity.
        </p>
      </div>
    </div>
  );
}
