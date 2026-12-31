export function mapFirebaseAuthError(error: unknown, hostname?: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email address or password. Please check your details or use Forgot Password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Try signing in or reset your password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/missing-password':
      return 'Please enter your password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/operation-not-allowed':
      return 'Email & password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method → Email/Password).';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled. Please try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups and try again.';
    case 'auth/unauthorized-domain':
      return `This domain (${hostname || 'current domain'}) is not authorized in Firebase Authentication yet.`;
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    default:
      if (error instanceof Error && error.message.trim()) {
        return error.message;
      }
      return 'Authentication failed. Please try again.';
  }
}

export interface EmailSignUpValidation {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function validateEmailAddress(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateEmailSignUp(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): EmailSignUpValidation {
  const errors: EmailSignUpValidation = {};
  const trimmedName = input.fullName.trim();
  if (trimmedName.length < 2) {
    errors.fullName = 'Enter your full name (at least 2 characters).';
  } else if (trimmedName.length > 100) {
    errors.fullName = 'Name must be 100 characters or fewer.';
  }

  const emailErr = validateEmailAddress(input.email);
  if (emailErr) errors.email = emailErr;

  if (input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateEmailSignIn(input: {
  email: string;
  password: string;
}): { email?: string; password?: string } {
  const errors: { email?: string; password?: string } = {};
  const emailErr = validateEmailAddress(input.email);
  if (emailErr) errors.email = emailErr;
  if (!input.password) {
    errors.password = 'Please enter your password.';
  }
  return errors;
}
