export type PayoutMethod = 'bank' | 'upi';

export type OrderStatus = 'Awaiting Deposit' | 'Confirming' | 'Settled' | 'Rejected';

export type WithdrawalStatus = 'Pending' | 'Processing' | 'Paid' | 'Rejected';

export interface RateQuote {
  bank: number;
  upi: number;
  updatedAt: string;
}

export interface PaymentOption {
  id: string;
  label: string;
  railType: PayoutMethod;
  rate: number;
  feePercent: number;
  processingTime: string;
  instructions: string;
  enabled: boolean;
  isDefault?: boolean;
  upiId?: string;
  upiQrImageUrl?: string;
}

export type BuyOrderStatus = 'Awaiting Verification' | 'Processing' | 'Completed' | 'Rejected';

export type BuyPaymentMethod = 'upi' | 'wallet';

export interface BuySettings {
  buyRate: number;
  minBuyInr: number;
  maxBuyInr: number;
  upiId: string;
  upiPayeeName: string;
  upiQrImageUrl: string;
  upiNote: string;
}

export interface BuyOrder {
  id: string;
  userId?: string;
  buyerName: string;
  inrAmount: number;
  buyRate: number;
  usdtAmount: number;
  network: string;
  receivingWalletAddress: string;
  upiId: string;
  paymentMethod?: BuyPaymentMethod;
  walletTxId?: string;
  utrRef?: string;
  adminNote?: string;
  status: BuyOrderStatus;
  createdAt: string;
}

export interface DepositSettings {
  networkLabel: string;
  walletAddress: string;
  minUsdt: number;
  maxUsdt: number;
  receivingAccountName: string;
  receivingNote: string;
}

export interface SiteSettings {
  brandName: string;
  logoImageUrl: string;
  bannerText: string;
  heroEyebrow: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroImageUrl: string;
  heroImageAlt: string;
  promoHeading: string;
  promoDescription: string;
  promoImageUrl: string;
  footerTagline: string;
  footerCopyright: string;
  primaryColor: string;
  primaryHoverColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  footerBgColor: string;
  walletBgColor: string;
  whatsappNumber: string;
  whatsappMessage: string;
}

export interface BannerSlide {
  id: string;
  imageUrl: string;
  title: string;
  linkUrl: string;
  order: number;
  enabled: boolean;
}

export interface UserAccount {
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  referralCode: string;
  createdAt: string;
}

export interface SellOrder {
  id: string;
  userId?: string;
  usdtAmount: number;
  rate: number;
  inrAmount: number;
  payoutMethod: PayoutMethod;
  paymentOptionId?: string;
  paymentOptionLabel?: string;
  feePercent?: number;
  beneficiaryName: string;
  accountIdentifier: string;
  ifscCode?: string;
  network: string;
  depositAddress: string;
  txHash?: string;
  adminNote?: string;
  creditedToWallet?: boolean;
  status: OrderStatus;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  userId?: string;
  type: 'credit' | 'withdrawal';
  amountInr: number;
  orderId?: string;
  description: string;
  payoutMethod?: PayoutMethod;
  paymentOptionLabel?: string;
  beneficiaryName?: string;
  accountIdentifier?: string;
  ifscCode?: string;
  status: WithdrawalStatus | 'Credited';
  adminNote?: string;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  number: string;
  question: string;
  answer: string;
  keywords: string[];
}

export interface CommissionTier {
  id: string;
  levelLabel: string;
  title: string;
  ratePercent: number;
  rateLabel: string;
  description: string;
  accentColor: string;
  badgeBg: string;
}

export type SupportThreadStatus = 'open' | 'resolved';

export interface SupportMessage {
  id: string;
  sender: 'user' | 'support' | 'admin';
  senderName?: string;
  text: string;
  timestamp: string;
  createdAt?: string;
}

export interface SupportThread {
  uid: string;
  userName: string;
  userEmail: string;
  lastMessage: string;
  lastSender: 'user' | 'admin';
  unreadForAdmin: number;
  unreadForUser: number;
  status: SupportThreadStatus;
  createdAt: string;
  updatedAt: string;
}

export type LegalDocType = 'terms' | 'privacy';
