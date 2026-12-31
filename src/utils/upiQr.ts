export interface ParsedUpiPayload {
  upiId: string;
  payeeName: string;
  amountInr: number | null;
  note: string;
}

export type ScanPaySource = 'wallet' | 'upi_app';

export interface ScanPayValidationErrors {
  upiId?: string;
  payeeName?: string;
  amountInr?: string;
}

export const SCAN_PAY_MIN_INR = 10;
export const SCAN_PAY_MAX_INR = 100000;

export function isValidUpiId(val: string): boolean {
  const trimmed = val.trim();
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(trimmed);
}

export function parseUpiQrPayload(raw: string): ParsedUpiPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Support direct plain UPI IDs (e.g. merchant@okaxis)
  if (isValidUpiId(trimmed) && !trimmed.includes('://')) {
    return {
      upiId: trimmed,
      payeeName: '',
      amountInr: null,
      note: '',
    };
  }

  // Support NPCI standard upi://pay?... URIs (case-insensitive scheme)
  if (!/^upi:\/\/pay\?/i.test(trimmed)) {
    return null;
  }

  const queryStart = trimmed.indexOf('?');
  const queryString = queryStart >= 0 ? trimmed.slice(queryStart + 1) : '';
  const params = new URLSearchParams(queryString);

  const pa = (params.get('pa') ?? '').trim();
  if (!isValidUpiId(pa)) {
    return null;
  }

  const pn = (params.get('pn') ?? '').trim().slice(0, 100);
  const tn = (params.get('tn') ?? '').trim().slice(0, 100);
  const rawAm = (params.get('am') ?? '').trim();
  let amountInr: number | null = null;
  if (rawAm) {
    const parsedAmount = Number(rawAm);
    if (Number.isFinite(parsedAmount) && parsedAmount > 0 && parsedAmount <= SCAN_PAY_MAX_INR) {
      amountInr = Math.round(parsedAmount * 100) / 100;
    }
  }

  return {
    upiId: pa,
    payeeName: pn,
    amountInr,
    note: tn,
  };
}

export function buildUpiPaymentLink(input: {
  upiId: string;
  payeeName?: string;
  amountInr?: number;
  note?: string;
}): string {
  const params = new URLSearchParams();
  params.set('pa', input.upiId.trim());
  if (input.payeeName?.trim()) {
    params.set('pn', input.payeeName.trim().slice(0, 100));
  }
  if (input.amountInr && Number.isFinite(input.amountInr) && input.amountInr > 0) {
    params.set('am', input.amountInr.toFixed(2));
  }
  params.set('cu', 'INR');
  if (input.note?.trim()) {
    params.set('tn', input.note.trim().slice(0, 100));
  }
  return `upi://pay?${params.toString()}`;
}

export function generateScanPayId(now: number = Date.now(), suffixSeed: number = 31): string {
  const shortTime = String(now).slice(-6);
  const code = String(Math.abs(Math.floor(suffixSeed)) % 1000).padStart(3, '0');
  return `SP-${shortTime}-${code}`;
}

export function validateScanPayForm(input: {
  upiId: string;
  payeeName: string;
  amountInr: number;
  paymentSource: ScanPaySource;
  availableBalance: number;
}): ScanPayValidationErrors {
  const errors: ScanPayValidationErrors = {};

  if (!isValidUpiId(input.upiId)) {
    errors.upiId = 'Enter a valid UPI ID (e.g. shop@okhdfcbank).';
  }

  if (input.paymentSource === 'wallet' && input.payeeName.trim().length < 2) {
    errors.payeeName = 'Enter the recipient or merchant name.';
  }

  if (!Number.isFinite(input.amountInr) || input.amountInr <= 0) {
    errors.amountInr = 'Enter a payment amount greater than ₹0.';
  } else if (input.paymentSource === 'wallet' && input.amountInr < SCAN_PAY_MIN_INR) {
    errors.amountInr = `Minimum wallet Scan & Pay amount is ₹${SCAN_PAY_MIN_INR}.00.`;
  } else if (input.amountInr > SCAN_PAY_MAX_INR) {
    errors.amountInr = `Maximum single UPI payment is ₹${SCAN_PAY_MAX_INR.toLocaleString('en-IN')}.`;
  } else if (
    input.paymentSource === 'wallet' &&
    input.amountInr > input.availableBalance + 0.001
  ) {
    errors.amountInr = `Insufficient wallet balance. Available: ₹${input.availableBalance.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}.`;
  }

  return errors;
}

export function getCameraErrorMessage(
  errorName: string | undefined,
  isSecureContext: boolean = true
): string {
  if (!isSecureContext) {
    return 'Live camera requires a secure HTTPS connection. Open this app over HTTPS, or upload a QR screenshot / enter the UPI ID manually.';
  }
  switch (errorName) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return 'Camera permission is blocked. Tap Allow in your browser address bar or site settings, then click Retry Camera.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera was detected on this device. Upload a UPI QR screenshot or enter the UPI ID manually.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Your camera is already in use by another app or tab. Close it and tap Retry Camera.';
    default:
      return 'Unable to start the live camera. Tap Retry Camera, upload a QR screenshot, or enter the UPI ID manually.';
  }
}

export function getScaledScanDimensions(
  width: number,
  height: number,
  maxDimension: number = 720
): { width: number; height: number } {
  const safeWidth = Math.max(1, Math.floor(width));
  const safeHeight = Math.max(1, Math.floor(height));
  const safeMax = Math.max(64, Math.floor(maxDimension));
  const longest = Math.max(safeWidth, safeHeight);
  if (longest <= safeMax) {
    return { width: safeWidth, height: safeHeight };
  }
  const scale = safeMax / longest;
  return {
    width: Math.max(1, Math.round(safeWidth * scale)),
    height: Math.max(1, Math.round(safeHeight * scale)),
  };
}

