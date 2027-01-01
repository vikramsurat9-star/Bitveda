import type {
  BuySettings,
  DepositSettings,
  FaqItem,
  OrderStatus,
  PaymentOption,
  PayoutMethod,
  SellOrder,
  SiteSettings,
  WalletTransaction,
} from '../types/bitveda';
import { DEFAULT_WHATSAPP_MESSAGE, isValidWhatsappNumber } from './whatsapp';

export const BASE_RATES: Record<PayoutMethod, number> = {
  bank: 119.0,
  upi: 119.0,
};

export const MIN_USDT_AMOUNT = 10;
export const MAX_USDT_AMOUNT = 50000;

export const DEMO_TRC20_ADDRESS = 'TVbV7eDa20k9Lm8pQr4sTu6vWx3yZa5BcN';

export const DEFAULT_DEPOSIT_SETTINGS: DepositSettings = {
  networkLabel: 'TRC20',
  walletAddress: DEMO_TRC20_ADDRESS,
  minUsdt: MIN_USDT_AMOUNT,
  maxUsdt: MAX_USDT_AMOUNT,
  receivingAccountName: 'Bitveda Treasury Desk',
  receivingNote: 'Always send USDT on the TRON (TRC20) network only. Transfers on unsupported networks cannot be recovered.',
};

export const DEFAULT_BUY_SETTINGS: BuySettings = {
  buyRate: 121.0,
  minBuyInr: 500,
  maxBuyInr: 500000,
  upiId: 'bitveda@upi',
  upiPayeeName: 'Bitveda Exchange Desk',
  upiQrImageUrl: '',
  upiNote: 'Pay the exact INR amount via UPI and enter your 12-digit UTR reference number below for fast USDT release.',
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: 'Bitveda',
  logoImageUrl: '',
  bannerText: '',
  heroEyebrow: 'USDT (TRC20) ↔ INR Exchange Desk · India',
  heroTitle: 'Buy & Sell USDT.',
  heroHighlight: 'Instant UPI & Bank Settlements.',
  heroSubtitle:
    'Convert Tether (USDT) to INR or buy USDT directly via UPI QR at live admin-managed rates with transparent platform fees.',
  heroImageUrl: '',
  heroImageAlt: 'USDT to INR exchange showcase',
  promoHeading: '',
  promoDescription: '',
  promoImageUrl: '',
  footerTagline:
    'Bitveda is a high-speed USDT (TRC20) to INR conversion desk built for traders who value zero platform fees, clear rates, and fast bank or UPI payouts.',
  footerCopyright: 'All rights reserved. Data is synced with Firebase Firestore.',
  primaryColor: '#0B52F5',
  primaryHoverColor: '#0842CC',
  accentColor: '#059669',
  backgroundColor: '#FFFFFF',
  surfaceColor: '#F8FBFF',
  textColor: '#0B1220',
  footerBgColor: '#081024',
  walletBgColor: '#081024',
  whatsappNumber: '',
  whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
};

export interface ThemePreset {
  id: string;
  name: string;
  colors: Pick<
    SiteSettings,
    | 'primaryColor'
    | 'primaryHoverColor'
    | 'accentColor'
    | 'backgroundColor'
    | 'surfaceColor'
    | 'textColor'
    | 'footerBgColor'
    | 'walletBgColor'
  >;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'bitveda-blue',
    name: 'Bitveda Blue',
    colors: {
      primaryColor: '#0B52F5',
      primaryHoverColor: '#0842CC',
      accentColor: '#059669',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F8FBFF',
      textColor: '#0B1220',
      footerBgColor: '#081024',
      walletBgColor: '#081024',
    },
  },
  {
    id: 'emerald-desk',
    name: 'Emerald Desk',
    colors: {
      primaryColor: '#059669',
      primaryHoverColor: '#047857',
      accentColor: '#0B52F5',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F2FBF7',
      textColor: '#0B1F19',
      footerBgColor: '#062018',
      walletBgColor: '#062018',
    },
  },
  {
    id: 'royal-indigo',
    name: 'Royal Indigo',
    colors: {
      primaryColor: '#4F46E5',
      primaryHoverColor: '#4338CA',
      accentColor: '#0D9488',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F6F7FF',
      textColor: '#11132E',
      footerBgColor: '#10122A',
      walletBgColor: '#10122A',
    },
  },
  {
    id: 'ocean-teal',
    name: 'Ocean Teal',
    colors: {
      primaryColor: '#0284C7',
      primaryHoverColor: '#0369A1',
      accentColor: '#10B981',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F2FAFE',
      textColor: '#0B1924',
      footerBgColor: '#061B29',
      walletBgColor: '#061B29',
    },
  },
  {
    id: 'amber-gold',
    name: 'Amber Gold',
    colors: {
      primaryColor: '#D97706',
      primaryHoverColor: '#B45309',
      accentColor: '#059669',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#FFFBF2',
      textColor: '#1F1608',
      footerBgColor: '#181209',
      walletBgColor: '#181209',
    },
  },
  {
    id: 'crimson-slate',
    name: 'Crimson Slate',
    colors: {
      primaryColor: '#DC2626',
      primaryHoverColor: '#B91C1C',
      accentColor: '#059669',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#FFF7F7',
      textColor: '#1A1010',
      footerBgColor: '#170E10',
      walletBgColor: '#170E10',
    },
  },
];

export function isValidHexColor(val: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

export function normalizeHexColor(val: string, fallback: string): string {
  const trimmed = val.trim();
  return isValidHexColor(trimmed) ? trimmed.toUpperCase() : fallback.toUpperCase();
}

export function isLightHexColor(val: string): boolean {
  if (!isValidHexColor(val)) return false;
  const [r, g, b] = hexToRgb(val.trim());
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.35;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

export function mixHexColors(hexA: string, hexB: string, weightA: number): string {
  if (!isValidHexColor(hexA) || !isValidHexColor(hexB)) return hexA;
  const w = Math.max(0, Math.min(1, weightA));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 * w + r2 * (1 - w), g1 * w + g2 * (1 - w), b1 * w + b2 * (1 - w));
}

export function deriveHoverHex(hex: string): string {
  if (!isValidHexColor(hex)) return '#0842CC';
  return mixHexColors(hex, '#000000', 0.82);
}

export function hexToRgba(hex: string, alpha: number): string {
  if (!isValidHexColor(hex)) return `rgba(11, 82, 245, ${alpha})`;
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export const DEFAULT_PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: 'opt-bank-imps',
    label: 'Bank IMPS',
    railType: 'bank',
    rate: 119.0,
    feePercent: 0,
    processingTime: 'Instant (under 5 min)',
    instructions: 'Direct INR payout via IMPS/NEFT to any verified Indian bank account.',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'opt-upi',
    label: 'UPI',
    railType: 'upi',
    rate: 119.0,
    feePercent: 0,
    processingTime: 'Instant',
    instructions: 'Fast INR settlement straight to your PhonePe, GPay, Paytm, or BHIM UPI ID.',
    enabled: true,
    isDefault: true,
    upiId: 'bitveda@upi',
    upiQrImageUrl: '',
  },
  {
    id: 'opt-bank-rtgs',
    label: 'RTGS High-Value',
    railType: 'bank',
    rate: 119.5,
    feePercent: 0,
    processingTime: '15–30 minutes',
    instructions: 'Preferred bank rail for larger institutional or OTC settlements above ₹2,00,000.',
    enabled: false,
  },
];

export function calculateInrEstimate(
  usdtAmount: number,
  rate: number,
  feePercent: number = 0
): number {
  if (!Number.isFinite(usdtAmount) || usdtAmount <= 0) return 0;
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  const safeFee = Number.isFinite(feePercent) && feePercent > 0 ? Math.min(feePercent, 50) : 0;
  const gross = usdtAmount * rate;
  const net = gross * (1 - safeFee / 100);
  return Math.round(net * 100) / 100;
}

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatUsdt(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatRateDigits(rate: number): string[] {
  const safe = Number.isFinite(rate) && rate >= 0 ? rate : 0;
  return safe.toFixed(2).split('');
}

export function calculateReferralCommission(volumeInr: number, ratePercent: number): number {
  if (!Number.isFinite(volumeInr) || volumeInr <= 0) return 0;
  if (!Number.isFinite(ratePercent) || ratePercent <= 0) return 0;
  return Math.round(volumeInr * (ratePercent / 100) * 100) / 100;
}

export function filterFaqs(faqs: FaqItem[], rawQuery: string): FaqItem[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return faqs;
  const tokens = query.split(/\s+/).filter(Boolean);
  return faqs.filter((item) => {
    const haystack = [item.number, item.question, item.answer, ...item.keywords].join(' ').toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!pattern.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export interface RegistrationInput {
  fullName: string;
  mobile: string;
  email: string;
  password: string;
}

export type ValidationErrors<T> = Partial<Record<keyof T, string>>;

export function validateRegistration(input: RegistrationInput): ValidationErrors<RegistrationInput> {
  const errors: ValidationErrors<RegistrationInput> = {};

  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name (at least 2 characters).';
  }

  const digits = input.mobile.replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(digits)) {
    errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
  }

  const emailError = validateEmail(input.email);
  if (emailError) {
    errors.email = emailError;
  }

  if (input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

export interface OrderFormInput {
  usdtAmount: number;
  payoutMethod: PayoutMethod;
  beneficiaryName: string;
  accountIdentifier: string;
  ifscCode: string;
  confirmedNetwork: boolean;
  minAmount?: number;
  maxAmount?: number;
}

export function validateOrderForm(input: OrderFormInput): ValidationErrors<OrderFormInput> {
  const errors: ValidationErrors<OrderFormInput> = {};
  const min = input.minAmount ?? MIN_USDT_AMOUNT;
  const max = input.maxAmount ?? MAX_USDT_AMOUNT;

  if (!Number.isFinite(input.usdtAmount) || input.usdtAmount < min) {
    errors.usdtAmount = `Minimum conversion amount is ${min} USDT.`;
  } else if (input.usdtAmount > max) {
    errors.usdtAmount = `Maximum single order amount is ${max.toLocaleString('en-US')} USDT.`;
  }

  if (input.beneficiaryName.trim().length < 2) {
    errors.beneficiaryName = 'Enter the account holder name.';
  }

  const id = input.accountIdentifier.trim();
  if (input.payoutMethod === 'upi') {
    if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(id)) {
      errors.accountIdentifier = 'Enter a valid UPI ID (e.g. name@okaxis).';
    }
  } else {
    const cleanAcc = id.replace(/\s+/g, '');
    if (!/^\d{9,18}$/.test(cleanAcc)) {
      errors.accountIdentifier = 'Enter a valid bank account number (9 to 18 digits).';
    }
    const cleanIfsc = input.ifscCode.trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      errors.ifscCode = 'Enter a valid 11-character IFSC code (e.g. HDFC0001234).';
    }
  }

  if (!input.confirmedNetwork) {
    errors.confirmedNetwork = 'Please confirm that you will send USDT on the TRC20 network only.';
  }

  return errors;
}

export function filterOrders(
  orders: SellOrder[],
  statusFilter: OrderStatus | 'All',
  rawQuery: string
): SellOrder[] {
  const query = rawQuery.trim().toLowerCase();
  return orders.filter((order) => {
    if (statusFilter !== 'All' && order.status !== statusFilter) return false;
    if (!query) return true;
    const haystack = [
      order.id,
      order.beneficiaryName,
      order.accountIdentifier,
      order.ifscCode ?? '',
      order.paymentOptionLabel ?? order.payoutMethod,
      order.txHash ?? '',
      order.status,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}

export interface OrderStats {
  totalCount: number;
  awaitingCount: number;
  confirmingCount: number;
  settledCount: number;
  rejectedCount: number;
  totalUsdtVolume: number;
  settledInrTotal: number;
  pendingInrTotal: number;
}

export function computeOrderStats(orders: SellOrder[]): OrderStats {
  return orders.reduce<OrderStats>(
    (acc, order) => {
      acc.totalCount += 1;
      if (order.status === 'Awaiting Deposit') {
        acc.awaitingCount += 1;
        acc.pendingInrTotal += order.inrAmount;
      } else if (order.status === 'Confirming') {
        acc.confirmingCount += 1;
        acc.pendingInrTotal += order.inrAmount;
      } else if (order.status === 'Settled') {
        acc.settledCount += 1;
        acc.settledInrTotal += order.inrAmount;
      } else if (order.status === 'Rejected') {
        acc.rejectedCount += 1;
      }
      if (order.status !== 'Rejected') {
        acc.totalUsdtVolume += order.usdtAmount;
      }
      return acc;
    },
    {
      totalCount: 0,
      awaitingCount: 0,
      confirmingCount: 0,
      settledCount: 0,
      rejectedCount: 0,
      totalUsdtVolume: 0,
      settledInrTotal: 0,
      pendingInrTotal: 0,
    }
  );
}

export function validateDepositSettings(
  settings: DepositSettings
): ValidationErrors<DepositSettings> {
  const errors: ValidationErrors<DepositSettings> = {};
  if (settings.networkLabel.trim().length < 2) {
    errors.networkLabel = 'Enter a valid network label (e.g. TRC20).';
  }
  if (settings.walletAddress.trim().length < 16) {
    errors.walletAddress = 'Enter a valid deposit wallet address (at least 16 characters).';
  }
  if (!Number.isFinite(settings.minUsdt) || settings.minUsdt <= 0) {
    errors.minUsdt = 'Minimum amount must be greater than 0.';
  }
  if (!Number.isFinite(settings.maxUsdt) || settings.maxUsdt <= settings.minUsdt) {
    errors.maxUsdt = 'Maximum amount must exceed the minimum amount.';
  }
  return errors;
}

export interface PaymentOptionInput {
  label: string;
  rate: number;
  feePercent: number;
  processingTime: string;
  instructions: string;
}

export function validatePaymentOption(
  input: PaymentOptionInput
): ValidationErrors<PaymentOptionInput> {
  const errors: ValidationErrors<PaymentOptionInput> = {};
  if (input.label.trim().length < 2) {
    errors.label = 'Enter a payment option name (at least 2 characters).';
  }
  if (!Number.isFinite(input.rate) || input.rate <= 0) {
    errors.rate = 'Exchange rate must be greater than 0.';
  }
  if (!Number.isFinite(input.feePercent) || input.feePercent < 0 || input.feePercent > 25) {
    errors.feePercent = 'Fee must be between 0% and 25%.';
  }
  if (input.processingTime.trim().length < 2) {
    errors.processingTime = 'Enter an estimated processing time.';
  }
  return errors;
}

export function generateReferralCode(fullName: string, email: string): string {
  const cleanName = fullName
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'V');
  let hash = 0;
  const seed = `${fullName.trim().toLowerCase()}:${email.trim().toLowerCase()}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
  }
  return `BV${cleanName}${String(1000 + hash).slice(0, 4)}`;
}

export function generateOrderId(now: number = Date.now(), suffixSeed: number = 42): string {
  const shortTime = String(now).slice(-6);
  const code = String(Math.abs(Math.floor(suffixSeed)) % 1000).padStart(3, '0');
  return `BV-${shortTime}-${code}`;
}

export function generateWithdrawalId(now: number = Date.now(), suffixSeed: number = 17): string {
  const shortTime = String(now).slice(-6);
  const code = String(Math.abs(Math.floor(suffixSeed)) % 1000).padStart(3, '0');
  return `WD-${shortTime}-${code}`;
}

export interface WalletBalanceSummary {
  availableInr: number;
  pendingWithdrawalInr: number;
  totalCreditedInr: number;
  totalWithdrawnInr: number;
}

export function calculateWalletBalance(transactions: WalletTransaction[]): WalletBalanceSummary {
  const summary = transactions.reduce<WalletBalanceSummary>(
    (acc, tx) => {
      const amount = Number.isFinite(tx.amountInr) && tx.amountInr > 0 ? tx.amountInr : 0;
      if (tx.type === 'credit') {
        acc.totalCreditedInr += amount;
        acc.availableInr += amount;
      } else if (tx.type === 'withdrawal') {
        if (tx.status === 'Pending' || tx.status === 'Processing') {
          acc.pendingWithdrawalInr += amount;
          acc.availableInr -= amount;
        } else if (tx.status === 'Paid') {
          acc.totalWithdrawnInr += amount;
          acc.availableInr -= amount;
        }
        // Rejected withdrawals are refunded back to available balance automatically.
      }
      return acc;
    },
    {
      availableInr: 0,
      pendingWithdrawalInr: 0,
      totalCreditedInr: 0,
      totalWithdrawnInr: 0,
    }
  );

  return {
    availableInr: Math.max(0, Math.round(summary.availableInr * 100) / 100),
    pendingWithdrawalInr: Math.round(summary.pendingWithdrawalInr * 100) / 100,
    totalCreditedInr: Math.round(summary.totalCreditedInr * 100) / 100,
    totalWithdrawnInr: Math.round(summary.totalWithdrawnInr * 100) / 100,
  };
}

export interface WithdrawalFormInput {
  amountInr: number;
  availableBalance: number;
  payoutMethod: PayoutMethod;
  beneficiaryName: string;
  accountIdentifier: string;
  ifscCode: string;
}

export function validateWithdrawalForm(
  input: WithdrawalFormInput
): ValidationErrors<WithdrawalFormInput> {
  const errors: ValidationErrors<WithdrawalFormInput> = {};

  if (!Number.isFinite(input.amountInr) || input.amountInr <= 0) {
    errors.amountInr = 'Enter a withdrawal amount greater than ₹0.';
  } else if (input.amountInr < 100) {
    errors.amountInr = 'Minimum withdrawal amount is ₹100.00.';
  } else if (input.amountInr > input.availableBalance + 0.001) {
    errors.amountInr = `Insufficient wallet balance. Available: ${formatInr(input.availableBalance)}.`;
  }

  if (input.beneficiaryName.trim().length < 2) {
    errors.beneficiaryName = 'Enter the account holder name.';
  }

  const id = input.accountIdentifier.trim();
  if (input.payoutMethod === 'upi') {
    if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(id)) {
      errors.accountIdentifier = 'Enter a valid UPI ID (e.g. name@okaxis).';
    }
  } else {
    const cleanAcc = id.replace(/\s+/g, '');
    if (!/^\d{9,18}$/.test(cleanAcc)) {
      errors.accountIdentifier = 'Enter a valid bank account number (9 to 18 digits).';
    }
    const cleanIfsc = input.ifscCode.trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      errors.ifscCode = 'Enter a valid 11-character IFSC code (e.g. HDFC0001234).';
    }
  }

  return errors;
}

export function calculateUsdtFromInr(inrAmount: number, buyRate: number): number {
  if (!Number.isFinite(inrAmount) || inrAmount <= 0) return 0;
  if (!Number.isFinite(buyRate) || buyRate <= 0) return 0;
  return Math.round((inrAmount / buyRate) * 100) / 100;
}

export function generateBuyOrderId(now: number = Date.now(), suffixSeed: number = 29): string {
  const shortTime = String(now).slice(-6);
  const code = String(Math.abs(Math.floor(suffixSeed)) % 1000).padStart(3, '0');
  return `BUY-${shortTime}-${code}`;
}

export function generateWalletPaymentId(now: number = Date.now(), suffixSeed: number = 53): string {
  const shortTime = String(now).slice(-6);
  const code = String(Math.abs(Math.floor(suffixSeed)) % 1000).padStart(3, '0');
  return `WP-${shortTime}-${code}`;
}

export function canPayBuyOrderWithWallet(walletBalance: number, inrAmount: number): boolean {
  if (!Number.isFinite(walletBalance) || !Number.isFinite(inrAmount)) return false;
  return inrAmount > 0 && walletBalance + 0.0001 >= inrAmount;
}

export function buildUpiDeepLink(
  upiId: string,
  payeeName: string,
  amountInr?: number,
  note?: string
): string {
  const params = new URLSearchParams();
  params.set('pa', upiId.trim());
  params.set('pn', payeeName.trim() || 'Bitveda');
  if (typeof amountInr === 'number' && Number.isFinite(amountInr) && amountInr > 0) {
    params.set('am', amountInr.toFixed(2));
  }
  params.set('cu', 'INR');
  if (note && note.trim()) {
    params.set('tn', note.trim().slice(0, 60));
  }
  return `upi://pay?${params.toString()}`;
}

export function validateBuySettings(settings: BuySettings): ValidationErrors<BuySettings> {
  const errors: ValidationErrors<BuySettings> = {};
  if (!Number.isFinite(settings.buyRate) || settings.buyRate <= 0) {
    errors.buyRate = 'Buy rate must be greater than ₹0.';
  }
  if (!Number.isFinite(settings.minBuyInr) || settings.minBuyInr <= 0) {
    errors.minBuyInr = 'Minimum INR amount must be greater than 0.';
  }
  if (!Number.isFinite(settings.maxBuyInr) || settings.maxBuyInr <= settings.minBuyInr) {
    errors.maxBuyInr = 'Maximum INR amount must exceed the minimum.';
  }
  if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(settings.upiId.trim())) {
    errors.upiId = 'Enter a valid UPI ID (e.g. bitveda@upi).';
  }
  if (settings.upiPayeeName.trim().length < 2) {
    errors.upiPayeeName = 'Enter the UPI payee name (at least 2 characters).';
  }
  const qr = settings.upiQrImageUrl.trim();
  if (qr && !/^https:\/\/.+/i.test(qr)) {
    errors.upiQrImageUrl = 'Custom QR image must be a valid https:// URL.';
  }
  return errors;
}

export interface BuyOrderFormInput {
  inrAmount: number;
  minInr: number;
  maxInr: number;
  buyerName: string;
  receivingWalletAddress: string;
  confirmedNetwork: boolean;
}

export function validateBuyOrderForm(
  input: BuyOrderFormInput
): ValidationErrors<BuyOrderFormInput> {
  const errors: ValidationErrors<BuyOrderFormInput> = {};
  if (!Number.isFinite(input.inrAmount) || input.inrAmount < input.minInr) {
    errors.inrAmount = `Minimum buy amount is ${formatInr(input.minInr)}.`;
  } else if (input.inrAmount > input.maxInr) {
    errors.inrAmount = `Maximum single buy order is ${formatInr(input.maxInr)}.`;
  }
  if (input.buyerName.trim().length < 2) {
    errors.buyerName = 'Enter your full name.';
  }
  if (input.receivingWalletAddress.trim().length < 20) {
    errors.receivingWalletAddress = 'Enter a valid receiving USDT wallet address (at least 20 characters).';
  }
  if (!input.confirmedNetwork) {
    errors.confirmedNetwork = 'Please confirm your receiving wallet supports this network.';
  }
  return errors;
}

export function validateSiteSettings(settings: SiteSettings): ValidationErrors<SiteSettings> {
  const errors: ValidationErrors<SiteSettings> = {};
  if (settings.brandName.trim().length < 2 || settings.brandName.trim().length > 40) {
    errors.brandName = 'Brand name must be between 2 and 40 characters.';
  }
  if (settings.heroTitle.trim().length < 2 || settings.heroTitle.trim().length > 100) {
    errors.heroTitle = 'Hero heading must be between 2 and 100 characters.';
  }
  const checkHttpsUrl = (val: string, field: keyof SiteSettings, label: string) => {
    const trimmed = val.trim();
    if (trimmed && (!/^https:\/\/.+/i.test(trimmed) || trimmed.length > 500)) {
      errors[field] = `${label} must be a valid https:// URL (under 500 characters).`;
    }
  };
  checkHttpsUrl(settings.logoImageUrl, 'logoImageUrl', 'Logo image URL');
  checkHttpsUrl(settings.heroImageUrl, 'heroImageUrl', 'Hero image URL');
  checkHttpsUrl(settings.promoImageUrl, 'promoImageUrl', 'Promo image URL');

  const checkColor = (val: string, field: keyof SiteSettings, label: string) => {
    if (!isValidHexColor(val)) {
      errors[field] = `${label} must be a valid 6-digit hex color (e.g. #0B52F5).`;
    }
  };
  checkColor(settings.primaryColor, 'primaryColor', 'Primary color');
  checkColor(settings.primaryHoverColor, 'primaryHoverColor', 'Primary hover color');
  checkColor(settings.accentColor, 'accentColor', 'Accent color');
  checkColor(settings.backgroundColor, 'backgroundColor', 'Background color');
  checkColor(settings.surfaceColor, 'surfaceColor', 'Surface color');
  checkColor(settings.textColor, 'textColor', 'Text color');
  checkColor(settings.footerBgColor, 'footerBgColor', 'Footer background color');
  checkColor(settings.walletBgColor, 'walletBgColor', 'Wallet background color');
  if (!isValidWhatsappNumber(settings.whatsappNumber)) {
    errors.whatsappNumber =
      'Enter a valid WhatsApp number with country code (8 to 15 digits, e.g. 919876543210).';
  }
  if ((settings.whatsappMessage ?? '').trim().length > 300) {
    errors.whatsappMessage = 'Pre-filled message must be 300 characters or fewer.';
  }
  return errors;
}

export function buildSupportReply(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('kyc') || lower.includes('verification') || lower.includes('document')) {
    return 'Bitveda offers a streamlined onboarding process. You can review live estimates and explore order creation right from your account dashboard.';
  }
  if (lower.includes('fee') || lower.includes('charge') || lower.includes('cost')) {
    return 'Bitveda charges 0% platform fees on USDT-to-INR conversions by default. Only standard TRON (TRC20) blockchain network fees apply when transferring from your wallet.';
  }
  if (lower.includes('trc20') || lower.includes('network') || lower.includes('address') || lower.includes('erc20')) {
    return 'Bitveda currently supports USDT deposits on the TRON (TRC20) network only. Always verify the network before initiating a transfer—sending via unsupported networks may result in loss of funds.';
  }
  if (lower.includes('time') || lower.includes('long') || lower.includes('delay') || lower.includes('withdraw')) {
    return 'Once the TRC20 transfer receives blockchain confirmation, INR payouts are routed via IMPS or UPI. Timing depends on network confirmations and banking rail availability.';
  }
  if (lower.includes('rate') || lower.includes('price')) {
    return 'Check the live Bank and UPI reference rates in the calculator at the top of the page. Admins can adjust desk rates anytime inside the Admin Panel.';
  }
  if (lower.includes('refer') || lower.includes('commission') || lower.includes('earn')) {
    return 'Our 5-level referral program rewards 0.10% on Level 1, 0.03% on Level 2, 0.02% on Level 3, and 0.01% on Levels 4 & 5. Sign in to copy your unique Bitveda referral link.';
  }
  return 'Thanks for reaching out to Bitveda Support. Share your order reference ID (e.g. BV-XXXXXX-XXX) or ask about rates, TRC20 deposits, fees, referrals, or INR payout timing.';
}
