import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { ensureUserProfile } from '../lib/firestoreRepo';
import { generateReferralCode } from '../utils/exchange';
import {
  mapFirebaseAuthError,
  validateEmailAddress,
  validateEmailSignIn,
  validateEmailSignUp,
} from '../utils/authErrors';
import type { UserAccount } from '../types/bitveda';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'verify';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (account: UserAccount) => void;
}

function buildFallbackAccount(input: {
  uid: string;
  fullName?: string | null;
  email?: string | null;
}): UserAccount {
  const email = (input.email ?? '').trim().toLowerCase();
  const rawName = (input.fullName ?? email.split('@')[0] ?? 'Bitveda Trader').trim();
  const fullName = rawName.length >= 2 ? rawName : 'Bitveda Trader';
  return {
    id: input.uid,
    fullName,
    mobile: '',
    email,
    referralCode: generateReferralCode(fullName, email),
    createdAt: new Date().toISOString(),
  };
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string>('');
  const [pendingVerifyName, setPendingVerifyName] = useState<string>('');

  // Reset transient feedback whenever modal opens
  useEffect(() => {
    if (!open) return;
    setError(null);
    setNotice(null);
    setResetSentTo(null);
    setShowPassword(false);
  }, [open]);

  // Countdown timer for verification email resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  // Escape key closes modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setResetSentTo(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      let profile: UserAccount;
      try {
        profile = await ensureUserProfile(result.user);
      } catch {
        profile = buildFallbackAccount({
          uid: result.user.uid,
          fullName: result.user.displayName,
          email: result.user.email,
        });
      }
      onAuthenticated(profile);
    } catch (err) {
      setError(mapFirebaseAuthError(err, window.location.hostname));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const validation = validateEmailSignIn({ email, password });
    const firstError = validation.email || validation.password;
    if (firstError) {
      setError(firstError);
      return;
    }

    setLoading(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!result.user.emailVerified) {
        setPendingVerifyEmail(result.user.email ?? email.trim());
        setPendingVerifyName(result.user.displayName ?? '');
        setMode('verify');
        setNotice('Please verify your email address to unlock orders and wallet payouts.');
        return;
      }

      let profile: UserAccount;
      try {
        profile = await ensureUserProfile(result.user);
      } catch {
        profile = buildFallbackAccount({
          uid: result.user.uid,
          fullName: result.user.displayName,
          email: result.user.email,
        });
      }
      onAuthenticated(profile);
    } catch (err) {
      setError(mapFirebaseAuthError(err, window.location.hostname));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignUp = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const validation = validateEmailSignUp({ fullName, email, password, confirmPassword });
    const firstError =
      validation.fullName || validation.email || validation.password || validation.confirmPassword;
    if (firstError) {
      setError(firstError);
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    setLoading(true);
    try {
      const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(result.user, { displayName: cleanName });
      try {
        await sendEmailVerification(result.user);
        setResendCooldown(30);
      } catch {
        // User can tap Resend from the verify view
      }
      setPendingVerifyEmail(cleanEmail);
      setPendingVerifyName(cleanName);
      setPassword('');
      setConfirmPassword('');
      setMode('verify');
      setNotice('Verification link sent! Open your inbox and click the link to activate your account.');
    } catch (err) {
      setError(mapFirebaseAuthError(err, window.location.hostname));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const emailErr = validateEmailAddress(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    const cleanEmail = email.trim();
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResetSentTo(cleanEmail);
    } catch (err) {
      setError(mapFirebaseAuthError(err, window.location.hostname));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const current = auth.currentUser;
    if (!current || resendCooldown > 0) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await sendEmailVerification(current);
      setResendCooldown(30);
      setNotice(`Verification link resent to ${current.email ?? pendingVerifyEmail}.`);
    } catch (err) {
      setError(mapFirebaseAuthError(err, window.location.hostname));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerified = async () => {
    const current = auth.currentUser;
    if (!current) {
      switchMode('signin');
      return;
    }
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await reload(current);
      if (!current.emailVerified) {
        setError('Your email is not verified yet. Click the link in your inbox (check spam), then try again.');
        return;
      }
      // Refresh ID token so Firestore rules see email_verified == true immediately
      await current.getIdToken(true);
      let profile: UserAccount;
      try {
        profile = await ensureUserProfile(current);
      } catch {
        profile = buildFallbackAccount({
          uid: current.uid,
          fullName: current.displayName ?? pendingVerifyName,
          email: current.email ?? pendingVerifyEmail,
        });
      }
      onAuthenticated(profile);
    } catch (err) {
      setError(mapFirebaseAuthError(err, window.location.hostname));
    } finally {
      setLoading(false);
    }
  };

  const handleContinueUnverified = () => {
    const current = auth.currentUser;
    if (!current) {
      onClose();
      return;
    }
    onAuthenticated(
      buildFallbackAccount({
        uid: current.uid,
        fullName: current.displayName ?? pendingVerifyName,
        email: current.email ?? pendingVerifyEmail,
      })
    );
  };

  const modalTitle =
    mode === 'signup'
      ? 'Create your Bitveda account'
      : mode === 'forgot'
        ? 'Reset your password'
        : mode === 'verify'
          ? 'Verify your email'
          : 'Sign in to Bitveda';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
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
          className="mt-2 pr-8 font-display text-2xl font-extrabold text-[#0B1220]"
        >
          {modalTitle}
        </h2>

        {/* Sign In / Sign Up Mode Switcher */}
        {(mode === 'signin' || mode === 'signup') && (
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => switchMode('signin')}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-white text-[#0B1220] shadow-xs'
                  : 'text-[#526075] hover:text-[#0B1220]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-[#0B1220] shadow-xs'
                  : 'text-[#526075] hover:text-[#0B1220]'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Verify Email View */}
        {mode === 'verify' && (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-blue-100 bg-[#F4F8FF] p-4 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0B52F5] shadow-xs">
                <MailCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#0B1220]">
                Check your inbox
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#526075]">
                We sent a verification link to{' '}
                <strong className="font-semibold text-[#0B1220]">
                  {pendingVerifyEmail || auth.currentUser?.email}
                </strong>
                . Click the link, then tap the button below to activate orders and wallet payouts.
              </p>
            </div>

            {notice && (
              <p className="text-center text-xs font-medium text-[#059669]" role="status">
                {notice}
              </p>
            )}
            {error && (
              <p className="text-center text-xs font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleCheckVerified()}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B52F5] text-xs font-semibold text-white transition-colors hover:bg-[#0842CC] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Checking...' : "I've Verified My Email"}</span>
            </button>

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={loading || resendCooldown > 0}
                onClick={() => void handleResendVerification()}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0B1220] transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend Link'}</span>
              </button>
              <button
                type="button"
                onClick={handleContinueUnverified}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-slate-200 text-xs font-semibold text-[#526075] transition-colors hover:bg-slate-50 hover:text-[#0B1220]"
              >
                Continue for Now
              </button>
            </div>
          </div>
        )}

        {/* Forgot Password View */}
        {mode === 'forgot' && (
          <div className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-[#526075]">
              Enter the email address registered with your Bitveda account and we will send you a
              Firebase password reset link.
            </p>

            {resetSentTo ? (
              <div className="space-y-4">
                <div
                  role="status"
                  className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center"
                >
                  <CheckCircle2
                    className="mx-auto h-8 w-8 text-[#059669]"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-bold text-[#0B1220]">Reset Link Sent</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#526075]">
                    If an account exists for <strong className="text-[#0B1220]">{resetSentTo}</strong>,
                    check your inbox and spam folder to choose a new password.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B52F5] text-xs font-semibold text-white hover:bg-[#0842CC]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Sign In</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} noValidate className="space-y-3.5">
                <div>
                  <label
                    htmlFor="auth-reset-email"
                    className="block text-xs font-semibold text-[#0B1220]"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-reset-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="you@example.com"
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-rose-600" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0B52F5] text-xs font-semibold text-white transition-colors hover:bg-[#0842CC] disabled:opacity-60"
                >
                  {loading ? 'Sending Reset Link...' : 'Send Password Reset Link'}
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 text-xs font-semibold text-[#526075] hover:text-[#0B1220]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Sign In</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Email + Password Sign In Form */}
        {mode === 'signin' && (
          <form onSubmit={handleEmailSignIn} noValidate className="mt-4 space-y-3">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#0B1220]">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@example.com"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-[#0B1220]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-xs font-semibold text-[#0B52F5] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative mt-1">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your password"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-10 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-[#0B1220]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0B52F5] text-sm font-semibold text-white transition-colors hover:bg-[#0842CC] disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {/* Email + Password Sign Up Form */}
        {mode === 'signup' && (
          <form onSubmit={handleEmailSignUp} noValidate className="mt-4 space-y-3">
            <div>
              <label htmlFor="auth-fullname" className="block text-xs font-semibold text-[#0B1220]">
                Full Name
              </label>
              <input
                id="auth-fullname"
                type="text"
                autoComplete="name"
                maxLength={100}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Your full name"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="auth-signup-email"
                className="block text-xs font-semibold text-[#0B1220]"
              >
                Email Address
              </label>
              <input
                id="auth-signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@example.com"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="auth-signup-password"
                  className="block text-xs font-semibold text-[#0B1220]"
                >
                  Password
                </label>
                <div className="relative mt-1">
                  <input
                    id="auth-signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Min 6 chars"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-9 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-[#0B1220]"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-semibold text-[#0B1220]"
                >
                  Confirm Password
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Re-enter password"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0B52F5] text-sm font-semibold text-white transition-colors hover:bg-[#0842CC] disabled:opacity-60"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {/* Google Divider + Button on Sign In / Sign Up views */}
        {(mode === 'signin' || mode === 'signup') && (
          <>
            <div className="my-4 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-medium text-[#526075]">or</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGoogleSignIn()}
              className="inline-flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#0B1220] shadow-xs transition-colors hover:border-[#0B52F5] hover:bg-[#F4F8FF] disabled:opacity-60"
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
              <span>{loading ? 'Please wait...' : 'Continue with Google'}</span>
            </button>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-[#526075]">
              Your account, orders, and INR wallet are secured by Firebase Authentication &amp;
              Firestore.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
