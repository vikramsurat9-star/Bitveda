import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Inbox,
  LayoutDashboard,
  MessageCircle,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BitvedaWordmark } from './Icons';
import { CustomizeSiteTab } from './CustomizeSiteTab';
import { BannerSlidesManager } from './BannerSlidesManager';
import { SupportMessagesTab } from './SupportMessagesTab';
import {
  buildUpiDeepLink,
  calculateInrEstimate,
  computeOrderStats,
  DEFAULT_BUY_SETTINGS,
  DEFAULT_DEPOSIT_SETTINGS,
  filterOrders,
  formatInr,
  formatUsdt,
  generateOrderId,
  validateBuySettings,
  validateDepositSettings,
  validatePaymentOption,
  type ValidationErrors,
} from '../utils/exchange';
import type {
  BannerSlide,
  BuyOrder,
  BuyOrderStatus,
  BuySettings,
  DepositSettings,
  OrderStatus,
  PaymentOption,
  PayoutMethod,
  SellOrder,
  SiteSettings,
  SupportThread,
  SupportThreadStatus,
  WalletTransaction,
  WithdrawalStatus,
} from '../types/bitveda';

type AdminTab =
  | 'overview'
  | 'requests'
  | 'buyRequests'
  | 'withdrawals'
  | 'support'
  | 'payments'
  | 'customize';

interface AdminPanelProps {
  authReady: boolean;
  userEmail: string | null;
  isAdmin: boolean;
  orders: SellOrder[];
  buyOrders: BuyOrder[];
  withdrawals: WalletTransaction[];
  supportThreads: SupportThread[];
  paymentOptions: PaymentOption[];
  depositSettings: DepositSettings;
  buySettings: BuySettings;
  siteSettings: SiteSettings;
  bannerSlides: BannerSlide[];
  onExit: () => void;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void> | void;
  onSwitchAccount: () => Promise<void> | void;
  onSeedDefaults: () => void;
  onUpdateOrder: (orderId: string, patch: Partial<SellOrder>) => void;
  onCreateOrder: (order: SellOrder) => void;
  onDeleteOrder: (orderId: string) => void;
  onUpdateBuyOrder: (
    buyOrderId: string,
    patch: { status?: BuyOrderStatus; utrRef?: string; adminNote?: string }
  ) => void;
  onDeleteBuyOrder: (buyOrderId: string) => void;
  onUpdateWithdrawal: (id: string, patch: { status?: WithdrawalStatus; adminNote?: string }) => void;
  onDeleteWithdrawal: (id: string) => void;
  onSendSupportReply: (userId: string, text: string) => Promise<void>;
  onMarkSupportRead: (userId: string) => void;
  onUpdateSupportStatus: (userId: string, status: SupportThreadStatus) => Promise<void>;
  onDeleteSupportThread: (userId: string) => Promise<void>;
  onSaveDepositSettings: (settings: DepositSettings) => void;
  onSaveBuySettings: (settings: BuySettings) => void;
  onSaveSiteSettings: (settings: SiteSettings) => Promise<void> | void;
  onSaveBannerSlide: (slide: BannerSlide) => Promise<void> | void;
  onDeleteBannerSlide: (slideId: string) => Promise<void> | void;
  onSavePaymentOption: (option: PaymentOption) => void;
  onTogglePaymentOption: (optionId: string) => void;
  onDeletePaymentOption: (optionId: string) => void;
  onResetDefaults: () => void;
}

const STATUS_FILTERS: Array<OrderStatus | 'All'> = [
  'All',
  'Awaiting Deposit',
  'Confirming',
  'Settled',
  'Rejected',
];

const WITHDRAWAL_FILTERS: Array<WithdrawalStatus | 'All'> = [
  'All',
  'Pending',
  'Processing',
  'Paid',
  'Rejected',
];

const BUY_STATUS_FILTERS: Array<BuyOrderStatus | 'All'> = [
  'All',
  'Awaiting Verification',
  'Processing',
  'Completed',
  'Rejected',
];

function statusStyle(status: OrderStatus): string {
  if (status === 'Settled') return 'text-[#059669] bg-emerald-50 border-emerald-200';
  if (status === 'Confirming') return 'text-amber-700 bg-amber-50 border-amber-200';
  if (status === 'Rejected') return 'text-rose-700 bg-rose-50 border-rose-200';
  return 'text-[#0B52F5] bg-blue-50 border-blue-200';
}

function buyStatusStyle(status: BuyOrderStatus): string {
  if (status === 'Completed') return 'text-[#059669] bg-emerald-50 border-emerald-200';
  if (status === 'Processing') return 'text-amber-700 bg-amber-50 border-amber-200';
  if (status === 'Rejected') return 'text-rose-700 bg-rose-50 border-rose-200';
  return 'text-[#0B52F5] bg-blue-50 border-blue-200';
}

function withdrawalStatusStyle(status: WalletTransaction['status']): string {
  if (status === 'Paid' || status === 'Credited') return 'text-[#059669] bg-emerald-50 border-emerald-200';
  if (status === 'Processing') return 'text-amber-700 bg-amber-50 border-amber-200';
  if (status === 'Rejected') return 'text-rose-700 bg-rose-50 border-rose-200';
  return 'text-[#0B52F5] bg-blue-50 border-blue-200';
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminPanel({
  authReady,
  userEmail,
  isAdmin,
  orders,
  buyOrders,
  withdrawals,
  supportThreads,
  paymentOptions,
  depositSettings,
  buySettings,
  siteSettings,
  bannerSlides,
  onExit,
  onOpenAuth,
  onSignOut,
  onSwitchAccount,
  onSeedDefaults,
  onUpdateOrder,
  onCreateOrder,
  onDeleteOrder,
  onUpdateBuyOrder,
  onDeleteBuyOrder,
  onUpdateWithdrawal,
  onDeleteWithdrawal,
  onSendSupportReply,
  onMarkSupportRead,
  onUpdateSupportStatus,
  onDeleteSupportThread,
  onSaveDepositSettings,
  onSaveBuySettings,
  onSaveSiteSettings,
  onSaveBannerSlide,
  onDeleteBannerSlide,
  onSavePaymentOption,
  onTogglePaymentOption,
  onDeletePaymentOption,
  onResetDefaults,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Buy requests tab state
  const [buyFilter, setBuyFilter] = useState<BuyOrderStatus | 'All'>('All');
  const [buySearch, setBuySearch] = useState('');
  const [selectedBuyOrderId, setSelectedBuyOrderId] = useState<string | null>(null);
  const [buyUtrDraft, setBuyUtrDraft] = useState('');
  const [buyNoteDraft, setBuyNoteDraft] = useState('');

  // Withdrawal tab state
  const [withdrawalFilter, setWithdrawalFilter] = useState<WithdrawalStatus | 'All'>('All');
  const [withdrawalSearch, setWithdrawalSearch] = useState('');
  const [selectedWithdrawalId, setSelectedWithdrawalId] = useState<string | null>(null);
  const [wdNoteDraft, setWdNoteDraft] = useState('');

  // Order detail modal state
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [txHashDraft, setTxHashDraft] = useState('');

  // Manual deposit request modal state
  const [addRequestOpen, setAddRequestOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualUsdt, setManualUsdt] = useState('250');
  const [manualOptionId, setManualOptionId] = useState(paymentOptions[0]?.id ?? '');
  const [manualAccount, setManualAccount] = useState('');
  const [manualIfsc, setManualIfsc] = useState('');
  const [manualTxHash, setManualTxHash] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  // Deposit settings form state
  const [settingsForm, setSettingsForm] = useState<DepositSettings>(depositSettings);
  const [settingsErrors, setSettingsErrors] = useState<ValidationErrors<DepositSettings>>({});
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Buy rate & UPI QR settings form state
  const [buyForm, setBuyForm] = useState<BuySettings>(buySettings);
  const [buyErrors, setBuyErrors] = useState<ValidationErrors<BuySettings>>({});
  const [buySaved, setBuySaved] = useState(false);
  const [previewQrFailed, setPreviewQrFailed] = useState(false);

  useEffect(() => {
    setSettingsForm(depositSettings);
  }, [depositSettings]);

  useEffect(() => {
    setBuyForm(buySettings);
  }, [buySettings]);

  useEffect(() => {
    setPreviewQrFailed(false);
  }, [buyForm.upiQrImageUrl]);

  // Payment option add/edit modal state
  const [optionModalOpen, setOptionModalOpen] = useState(false);
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null);
  const [optLabel, setOptLabel] = useState('');
  const [optRail, setOptRail] = useState<PayoutMethod>('bank');
  const [optRate, setOptRate] = useState('119');
  const [optFee, setOptFee] = useState('0');
  const [optProcessing, setOptProcessing] = useState('Instant');
  const [optInstructions, setOptInstructions] = useState('');
  const [optUpiId, setOptUpiId] = useState('');
  const [optQrUrl, setOptQrUrl] = useState('');
  const [optEnabled, setOptEnabled] = useState(true);
  const [optErrors, setOptErrors] = useState<
    ValidationErrors<{
      label: string;
      rate: number;
      feePercent: number;
      processingTime: string;
      instructions: string;
      upiId: string;
      upiQrImageUrl: string;
    }>
  >({});

  const stats = computeOrderStats(orders);
  const filteredOrders = filterOrders(orders, statusFilter, searchQuery);
  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  const pendingBuyCount = buyOrders.filter(
    (b) => b.status === 'Awaiting Verification' || b.status === 'Processing'
  ).length;
  const filteredBuyOrders = buyOrders.filter((b) => {
    if (buyFilter !== 'All' && b.status !== buyFilter) return false;
    const q = buySearch.trim().toLowerCase();
    if (!q) return true;
    return [
      b.id,
      b.buyerName,
      b.receivingWalletAddress,
      b.upiId,
      b.utrRef ?? '',
      b.adminNote ?? '',
      b.status,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  const selectedBuyOrder = buyOrders.find((b) => b.id === selectedBuyOrderId) ?? null;

  const openBuyOrderDetail = (order: BuyOrder) => {
    setSelectedBuyOrderId(order.id);
    setBuyUtrDraft(order.utrRef ?? '');
    setBuyNoteDraft(order.adminNote ?? '');
  };

  const handleSaveBuyOrderDetails = (nextStatus?: BuyOrderStatus) => {
    if (!selectedBuyOrder) return;
    onUpdateBuyOrder(selectedBuyOrder.id, {
      utrRef: buyUtrDraft.trim(),
      adminNote: buyNoteDraft.trim(),
      ...(nextStatus ? { status: nextStatus } : {}),
    });
    if (nextStatus) {
      setSelectedBuyOrderId(null);
    }
  };

  const handleBuySettingsSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validation = validateBuySettings(buyForm);
    if (Object.keys(validation).length > 0) {
      setBuyErrors(validation);
      setBuySaved(false);
      return;
    }
    setBuyErrors({});
    onSaveBuySettings({
      buyRate: Math.round(Number(buyForm.buyRate) * 100) / 100,
      minBuyInr: Number(buyForm.minBuyInr),
      maxBuyInr: Number(buyForm.maxBuyInr),
      upiId: buyForm.upiId.trim(),
      upiPayeeName: buyForm.upiPayeeName.trim(),
      upiQrImageUrl: buyForm.upiQrImageUrl.trim(),
      upiNote: buyForm.upiNote.trim(),
    });
    setBuySaved(true);
    window.setTimeout(() => setBuySaved(false), 2500);
  };

  const pendingWithdrawalsCount = withdrawals.filter(
    (w) => w.status === 'Pending' || w.status === 'Processing'
  ).length;
  const pendingWithdrawalsTotal = withdrawals
    .filter((w) => w.status === 'Pending' || w.status === 'Processing')
    .reduce((sum, w) => sum + w.amountInr, 0);

  const filteredWithdrawals = withdrawals.filter((w) => {
    if (withdrawalFilter !== 'All' && w.status !== withdrawalFilter) return false;
    const q = withdrawalSearch.trim().toLowerCase();
    if (!q) return true;
    return [
      w.id,
      w.beneficiaryName ?? '',
      w.accountIdentifier ?? '',
      w.ifscCode ?? '',
      w.paymentOptionLabel ?? '',
      w.adminNote ?? '',
      w.status,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  const selectedWithdrawal = withdrawals.find((w) => w.id === selectedWithdrawalId) ?? null;

  const openWithdrawalDetail = (tx: WalletTransaction) => {
    setSelectedWithdrawalId(tx.id);
    setWdNoteDraft(tx.adminNote ?? '');
  };

  const handleSaveWithdrawalDetails = (nextStatus?: WithdrawalStatus) => {
    if (!selectedWithdrawal) return;
    onUpdateWithdrawal(selectedWithdrawal.id, {
      adminNote: wdNoteDraft.trim(),
      ...(nextStatus ? { status: nextStatus } : {}),
    });
    if (nextStatus) {
      setSelectedWithdrawalId(null);
    }
  };

  const openOrderDetail = (order: SellOrder) => {
    setSelectedOrderId(order.id);
    setNoteDraft(order.adminNote ?? '');
    setTxHashDraft(order.txHash ?? '');
  };

  const handleSaveOrderDetails = (nextStatus?: OrderStatus) => {
    if (!selectedOrder) return;
    onUpdateOrder(selectedOrder.id, {
      adminNote: noteDraft.trim(),
      txHash: txHashDraft.trim(),
      ...(nextStatus ? { status: nextStatus } : {}),
    });
    if (nextStatus) {
      setSelectedOrderId(null);
    }
  };

  const handleCreateManualRequest = (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(manualUsdt);
    if (manualName.trim().length < 2) {
      setManualError('Enter a beneficiary name.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setManualError('Enter a valid positive USDT amount.');
      return;
    }
    if (manualAccount.trim().length < 4) {
      setManualError('Enter a valid bank account number or UPI ID.');
      return;
    }
    const chosenOption =
      paymentOptions.find((o) => o.id === manualOptionId) ?? paymentOptions[0];
    if (!chosenOption) {
      setManualError('Create a payment option first.');
      return;
    }
    const order: SellOrder = {
      id: generateOrderId(Date.now(), Math.round(amount * 7 + orders.length + 11)),
      usdtAmount: amount,
      rate: chosenOption.rate,
      inrAmount: calculateInrEstimate(amount, chosenOption.rate, chosenOption.feePercent),
      payoutMethod: chosenOption.railType,
      paymentOptionId: chosenOption.id,
      paymentOptionLabel: chosenOption.label,
      feePercent: chosenOption.feePercent,
      beneficiaryName: manualName.trim(),
      accountIdentifier: manualAccount.trim(),
      ifscCode: chosenOption.railType === 'bank' ? manualIfsc.trim().toUpperCase() : undefined,
      network: depositSettings.networkLabel,
      depositAddress: depositSettings.walletAddress,
      txHash: manualTxHash.trim() || undefined,
      adminNote: 'Added manually by admin.',
      status: 'Awaiting Deposit',
      createdAt: new Date().toISOString(),
    };
    onCreateOrder(order);
    setManualName('');
    setManualUsdt('250');
    setManualAccount('');
    setManualIfsc('');
    setManualTxHash('');
    setManualError(null);
    setAddRequestOpen(false);
    setActiveTab('requests');
  };

  const handleSettingsSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validation = validateDepositSettings(settingsForm);
    if (Object.keys(validation).length > 0) {
      setSettingsErrors(validation);
      setSettingsSaved(false);
      return;
    }
    setSettingsErrors({});
    onSaveDepositSettings({
      ...settingsForm,
      networkLabel: settingsForm.networkLabel.trim().toUpperCase(),
      walletAddress: settingsForm.walletAddress.trim(),
      receivingAccountName: settingsForm.receivingAccountName.trim(),
      receivingNote: settingsForm.receivingNote.trim(),
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2500);
  };

  const openNewOptionModal = () => {
    setEditingOptionId(null);
    setOptLabel('');
    setOptRail('bank');
    setOptRate('119');
    setOptFee('0');
    setOptProcessing('Instant');
    setOptInstructions('');
    setOptUpiId('');
    setOptQrUrl('');
    setOptEnabled(true);
    setOptErrors({});
    setOptionModalOpen(true);
  };

  const openEditOptionModal = (option: PaymentOption) => {
    setEditingOptionId(option.id);
    setOptLabel(option.label);
    setOptRail(option.railType);
    setOptRate(String(option.rate));
    setOptFee(String(option.feePercent));
    setOptProcessing(option.processingTime);
    setOptInstructions(option.instructions);
    setOptUpiId(option.upiId ?? '');
    setOptQrUrl(option.upiQrImageUrl ?? '');
    setOptEnabled(option.enabled);
    setOptErrors({});
    setOptionModalOpen(true);
  };

  const handleOptionSubmit = (event: FormEvent) => {
    event.preventDefault();
    const rateNum = Number(optRate);
    const feeNum = Number(optFee);
    const validation: ValidationErrors<{
      label: string;
      rate: number;
      feePercent: number;
      processingTime: string;
      instructions: string;
      upiId: string;
      upiQrImageUrl: string;
    }> = validatePaymentOption({
      label: optLabel,
      rate: rateNum,
      feePercent: feeNum,
      processingTime: optProcessing,
      instructions: optInstructions,
    });
    if (optRail === 'upi') {
      const cleanUpi = optUpiId.trim();
      if (cleanUpi && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(cleanUpi)) {
        validation.upiId = 'Enter a valid UPI ID (e.g. bitveda@upi).';
      }
      const cleanQr = optQrUrl.trim();
      if (cleanQr && !/^https:\/\/.+/i.test(cleanQr)) {
        validation.upiQrImageUrl = 'Custom QR image must be a valid https:// URL.';
      }
    }
    if (Object.keys(validation).length > 0) {
      setOptErrors(validation);
      return;
    }

    const existing = editingOptionId
      ? paymentOptions.find((o) => o.id === editingOptionId)
      : undefined;

    const nextOption: PaymentOption = {
      id: existing?.id ?? `opt-${Date.now()}`,
      label: optLabel.trim(),
      railType: optRail,
      rate: Math.round(rateNum * 100) / 100,
      feePercent: Math.round(feeNum * 100) / 100,
      processingTime: optProcessing.trim(),
      instructions: optInstructions.trim(),
      enabled: optEnabled,
      isDefault: existing?.isDefault,
      ...(optRail === 'upi'
        ? {
            upiId: optUpiId.trim(),
            upiQrImageUrl: optQrUrl.trim(),
          }
        : {}),
    };
    onSavePaymentOption(nextOption);
    setOptionModalOpen(false);
  };

  const unreadSupportCount = supportThreads.reduce((sum, t) => sum + t.unreadForAdmin, 0);

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'requests',
      label: 'Deposit Requests',
      icon: Inbox,
      count: stats.awaitingCount + stats.confirmingCount,
    },
    {
      id: 'buyRequests',
      label: 'Buy Requests',
      icon: ShoppingBag,
      count: pendingBuyCount,
    },
    {
      id: 'withdrawals',
      label: 'Withdrawals',
      icon: Wallet,
      count: pendingWithdrawalsCount,
    },
    {
      id: 'support',
      label: 'Support Chat',
      icon: MessageCircle,
      count: unreadSupportCount,
    },
    { id: 'payments', label: 'Payment Options', icon: CreditCard },
    { id: 'customize', label: 'Customize', icon: Palette },
  ];

  const enabledOptionsCount = paymentOptions.filter((o) => o.enabled).length;

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FB] px-4 text-center">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto flex justify-center">
            <BitvedaWordmark />
          </div>
          <p className="mt-6 text-sm font-semibold text-[#0B1220]">
            Checking admin access...
          </p>
          <p className="mt-1 text-xs text-[#526075]">
            Verifying your Google session with Firebase.
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FB] px-4 text-center">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto flex justify-center">
            <BitvedaWordmark />
          </div>
          <h1 className="mt-6 font-display text-2xl font-extrabold text-[#0B1220]">
            Admin Console Access
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#526075]">
            {userEmail
              ? `Signed in as ${userEmail}. Admin access is restricted to verified Bitveda administrator accounts (vikramsurat9@gmail.com).`
              : 'Sign in with your verified administrator Google account (vikramsurat9@gmail.com) to manage deposit requests, wallet withdrawals, support replies, and site settings.'}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            {!userEmail ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0B52F5] text-sm font-semibold text-white hover:bg-[#0842CC]"
              >
                Sign in with Google
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void onSwitchAccount()}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0B52F5] text-sm font-semibold text-white hover:bg-[#0842CC]"
                >
                  Switch Google Account
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-[#0B1220] hover:bg-slate-100"
                >
                  Sign Out
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onExit}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-[#0B1220] hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Site</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FB] text-[#0B1220] lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#081024] text-white lg:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-6">
          <div className="rounded-lg bg-white px-2.5 py-1">
            <BitvedaWordmark />
          </div>
        </div>

        <div className="px-4 pt-5 pb-2">
          <p className="px-2 text-[11px] font-semibold tracking-[0.06em] text-slate-400 uppercase">
            Admin Console
          </p>
        </div>

        <nav aria-label="Admin sections" className="flex-1 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex h-11 w-full items-center justify-between rounded-xl px-3 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#0B52F5] text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      active ? 'text-blue-100' : 'text-blue-300'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={onExit}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Site</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#526075]">
                Bitveda Admin /{' '}
                <span className="text-[#0B1220]">
                  {activeTab === 'overview'
                    ? 'Overview'
                    : activeTab === 'requests'
                      ? 'Deposit Requests'
                      : activeTab === 'buyRequests'
                        ? 'Buy Requests'
                        : activeTab === 'withdrawals'
                          ? 'Withdrawals'
                          : activeTab === 'support'
                            ? 'Support Chat'
                            : activeTab === 'payments'
                              ? 'Payment Options'
                              : 'Customize'}
                </span>
              </p>
              <h1 className="truncate font-display text-lg font-extrabold text-[#0B1220]">
                {activeTab === 'overview' && 'Operations Overview'}
                {activeTab === 'requests' && 'Deposit Requests'}
                {activeTab === 'buyRequests' && 'Buy USDT Requests'}
                {activeTab === 'withdrawals' && 'Wallet Withdrawals'}
                {activeTab === 'support' && 'Support Chat & Replies'}
                {activeTab === 'payments' && 'Payment Options, Rates & UPI QR'}
                {activeTab === 'customize' && 'Customize Site Text & Images'}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {activeTab === 'requests' && (
                <button
                  type="button"
                  onClick={() => {
                    setManualOptionId(paymentOptions[0]?.id ?? '');
                    setManualError(null);
                    setAddRequestOpen(true);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Request</span>
                </button>
              )}
              {activeTab === 'payments' && (
                <button
                  type="button"
                  onClick={openNewOptionModal}
                  className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Payment Option</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#0B1220] hover:bg-slate-50 lg:hidden"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Site</span>
              </button>
            </div>
          </div>

          {/* Mobile Tab Bar */}
          <nav
            aria-label="Admin mobile sections"
            className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 lg:hidden"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'bg-[#0B52F5] text-white' : 'text-[#526075] hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {/* Firebase status strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526075]">
              <p>
                Synced with Firebase Firestore. Signed in as{' '}
                <strong className="font-semibold text-[#0B1220]">{userEmail}</strong>.
              </p>
              <button
                type="button"
                onClick={onSeedDefaults}
                className="text-xs font-semibold text-[#0B52F5] hover:underline"
              >
                Sync Default Settings to Firestore
              </button>
            </div>

            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-[#526075]">Total Requests</p>
                    <p className="mt-2 font-mono text-2xl font-bold text-[#0B1220] tabular-nums">
                      {stats.totalCount}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {stats.settledCount} settled · {stats.rejectedCount} rejected
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-[#526075]">Pending Review</p>
                    <p className="mt-2 font-mono text-2xl font-bold text-[#0B52F5] tabular-nums">
                      {stats.awaitingCount + stats.confirmingCount}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                      {formatInr(stats.pendingInrTotal)} queued
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-[#526075]">Active USDT Volume</p>
                    <p className="mt-2 font-mono text-2xl font-bold text-[#0B1220] tabular-nums">
                      {stats.totalUsdtVolume.toLocaleString('en-US')}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Network: {depositSettings.networkLabel}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#526075]">Pending Withdrawals</p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('withdrawals')}
                        className="text-[11px] font-semibold text-[#0B52F5] hover:underline"
                      >
                        Review
                      </button>
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold text-[#059669] tabular-nums">
                      {formatInr(pendingWithdrawalsTotal)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {pendingWithdrawalsCount} awaiting · {enabledOptionsCount} rails active
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Recent Requests */}
                  <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-8">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                      <h2 className="font-display text-sm font-bold text-[#0B1220]">
                        Recent Deposit Requests
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('requests')}
                        className="text-xs font-semibold text-[#0B52F5] hover:underline"
                      >
                        View all ({orders.length})
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-[#526075]">
                          <tr>
                            <th className="px-5 py-3">Order</th>
                            <th className="px-4 py-3">Beneficiary</th>
                            <th className="px-4 py-3 text-right">Amount</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-5 py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {orders.slice(0, 5).map((order) => (
                            <tr key={order.id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3 font-mono text-xs font-bold text-[#0B1220]">
                                {order.id}
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-xs font-semibold text-[#0B1220]">
                                  {order.beneficiaryName}
                                </p>
                                <p className="text-[11px] text-[#526075]">
                                  {order.paymentOptionLabel ??
                                    (order.payoutMethod === 'bank' ? 'Bank IMPS' : 'UPI')}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                                <p className="font-bold text-[#0B1220]">
                                  {order.usdtAmount.toLocaleString('en-US')} USDT
                                </p>
                                <p className="text-[#526075]">{formatInr(order.inrAmount)}</p>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusStyle(order.status)}`}
                                >
                                  {order.status}
                                </span>
                              </td>
                              <td className="px-5 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => openOrderDetail(order)}
                                  className="text-xs font-semibold text-[#0B52F5] hover:underline"
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          ))}
                          {orders.length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#526075]">
                                No deposit requests yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Active Payment Rails Snapshot */}
                  <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-4">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                      <h2 className="font-display text-sm font-bold text-[#0B1220]">
                        Active Payment Options
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('payments')}
                        className="text-xs font-semibold text-[#0B52F5] hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                    <ul className="divide-y divide-slate-100 px-5">
                      {paymentOptions.map((opt) => (
                        <li key={opt.id} className="flex items-center justify-between gap-3 py-3.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#0B1220]">
                              {opt.label}
                            </p>
                            <p className="font-mono text-xs text-[#526075] tabular-nums">
                              ₹{opt.rate.toFixed(2)} · {opt.feePercent}% fee
                            </p>
                          </div>
                          <span
                            className={`whitespace-nowrap text-xs font-semibold ${
                              opt.enabled ? 'text-[#059669]' : 'text-slate-400'
                            }`}
                          >
                            {opt.enabled ? 'Active' : 'Disabled'}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="border-t border-slate-100 px-5 py-4">
                      <p className="text-[11px] font-semibold tracking-wide text-[#526075] uppercase">
                        Deposit Address ({depositSettings.networkLabel})
                      </p>
                      <p className="mt-1 font-mono text-xs break-all text-[#0B1220]">
                        {depositSettings.walletAddress}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* DEPOSIT REQUESTS TAB */}
            {activeTab === 'requests' && (
              <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
                    {STATUS_FILTERS.map((status) => {
                      const active = statusFilter === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-white text-[#0B1220] shadow-xs'
                              : 'text-[#526075] hover:text-[#0B1220]'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search ID, name, UPI..."
                      aria-label="Search deposit requests"
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-[#526075]">
                      <tr>
                        <th className="px-5 py-3">Order ID</th>
                        <th className="px-4 py-3">Beneficiary &amp; Rail</th>
                        <th className="px-4 py-3 text-right">USDT</th>
                        <th className="px-4 py-3 text-right">INR Payout</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-12 text-center">
                            <p className="text-sm font-semibold text-[#0B1220]">
                              No matching deposit requests
                            </p>
                            <p className="mt-1 text-xs text-[#526075]">
                              Adjust your search query or status filter.
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setStatusFilter('All');
                                setSearchQuery('');
                              }}
                              className="mt-3 inline-flex h-8 items-center rounded-lg bg-[#0B52F5] px-3 text-xs font-semibold text-white hover:bg-[#0842CC]"
                            >
                              Reset Filters
                            </button>
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 align-top">
                              <p className="font-mono text-xs font-bold text-[#0B1220]">
                                {order.id}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#526075]">
                                {formatShortDate(order.createdAt)}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 align-top">
                              <p className="text-xs font-semibold text-[#0B1220]">
                                {order.beneficiaryName}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-[#526075]">
                                {order.paymentOptionLabel ??
                                  (order.payoutMethod === 'bank' ? 'Bank IMPS' : 'UPI')}{' '}
                                · {order.accountIdentifier}
                              </p>
                              {order.txHash && (
                                <p className="mt-0.5 font-mono text-[10px] text-slate-400 truncate max-w-[200px]">
                                  Tx: {order.txHash}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right align-top font-mono text-xs font-bold text-[#0B1220] tabular-nums">
                              {order.usdtAmount.toLocaleString('en-US')}
                              <span className="block text-[10px] font-medium text-[#526075]">
                                @ ₹{order.rate.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right align-top font-mono text-xs font-bold text-[#0B52F5] tabular-nums">
                              {formatInr(order.inrAmount)}
                              <span className="block text-[10px] font-medium text-[#526075]">
                                {order.feePercent ?? 0}% fee
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-top">
                              <span
                                className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusStyle(order.status)}`}
                              >
                                {order.status}
                              </span>
                              {order.creditedToWallet && (
                                <span className="mt-1 block text-[10px] font-semibold text-[#059669]">
                                  Wallet Credited
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right align-top">
                              <div className="inline-flex items-center gap-2">
                                {order.status !== 'Settled' && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateOrder(order.id, { status: 'Settled' })}
                                    className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#059669] hover:bg-emerald-100"
                                  >
                                    Approve &amp; Credit
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openOrderDetail(order)}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1220] hover:border-[#0B52F5] hover:text-[#0B52F5]"
                                >
                                  Manage
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteOrder(order.id)}
                                  aria-label={`Delete deposit request ${order.id}`}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* WITHDRAWALS TAB */}
            {activeTab === 'withdrawals' && (
              <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
                    {WITHDRAWAL_FILTERS.map((status) => {
                      const active = withdrawalFilter === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setWithdrawalFilter(status)}
                          className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-white text-[#0B1220] shadow-xs'
                              : 'text-[#526075] hover:text-[#0B1220]'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={withdrawalSearch}
                      onChange={(e) => setWithdrawalSearch(e.target.value)}
                      placeholder="Search WD ID, name, bank..."
                      aria-label="Search withdrawal requests"
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-[#526075]">
                      <tr>
                        <th className="px-5 py-3">Withdrawal ID</th>
                        <th className="px-4 py-3">Beneficiary &amp; Bank/UPI</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredWithdrawals.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-12 text-center">
                            <p className="text-sm font-semibold text-[#0B1220]">
                              No matching withdrawal requests
                            </p>
                            <p className="mt-1 text-xs text-[#526075]">
                              Users can submit bank or UPI withdrawals from their INR Wallet.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        filteredWithdrawals.map((wd) => (
                          <tr key={wd.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 align-top">
                              <p className="font-mono text-xs font-bold text-[#0B1220]">{wd.id}</p>
                              <p className="mt-0.5 text-[11px] text-[#526075]">
                                {formatShortDate(wd.createdAt)}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 align-top">
                              <p className="text-xs font-semibold text-[#0B1220]">
                                {wd.beneficiaryName ?? 'Bitveda User'}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-[#526075]">
                                {wd.paymentOptionLabel ?? (wd.payoutMethod === 'upi' ? 'UPI' : 'Bank IMPS')}
                                {wd.accountIdentifier ? ` · ${wd.accountIdentifier}` : ''}
                                {wd.ifscCode ? ` (${wd.ifscCode})` : ''}
                              </p>
                              {wd.adminNote && (
                                <p className="mt-0.5 text-[10px] text-slate-400 truncate max-w-[240px]">
                                  {wd.adminNote}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right align-top font-mono text-xs font-bold text-[#0B1220] tabular-nums">
                              {formatInr(wd.amountInr)}
                            </td>
                            <td className="px-4 py-3.5 align-top">
                              <span
                                className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${withdrawalStatusStyle(wd.status)}`}
                              >
                                {wd.status === 'Rejected' ? 'Rejected (Refunded)' : wd.status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right align-top">
                              <div className="inline-flex items-center gap-2">
                                {wd.status !== 'Paid' && wd.status !== 'Rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateWithdrawal(wd.id, { status: 'Paid' })}
                                    className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#059669] hover:bg-emerald-100"
                                  >
                                    Pay
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openWithdrawalDetail(wd)}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1220] hover:border-[#0B52F5] hover:text-[#0B52F5]"
                                >
                                  Manage
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteWithdrawal(wd.id)}
                                  aria-label={`Delete withdrawal ${wd.id}`}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* BUY USDT REQUESTS TAB */}
            {activeTab === 'buyRequests' && (
              <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
                    {BUY_STATUS_FILTERS.map((status) => {
                      const active = buyFilter === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setBuyFilter(status)}
                          className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-white text-[#0B1220] shadow-xs'
                              : 'text-[#526075] hover:text-[#0B1220]'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={buySearch}
                      onChange={(e) => setBuySearch(e.target.value)}
                      placeholder="Search BUY ID, wallet, UTR..."
                      aria-label="Search buy USDT requests"
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-[#526075]">
                      <tr>
                        <th className="px-5 py-3">Order ID</th>
                        <th className="px-4 py-3">Buyer &amp; Wallet</th>
                        <th className="px-4 py-3 text-right">INR Paid</th>
                        <th className="px-4 py-3 text-right">USDT Out</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBuyOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-12 text-center">
                            <p className="text-sm font-semibold text-[#0B1220]">
                              No matching Buy USDT requests
                            </p>
                            <p className="mt-1 text-xs text-[#526075]">
                              Users who pay via UPI QR from the storefront appear here for verification.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        filteredBuyOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 align-top">
                              <p className="font-mono text-xs font-bold text-[#0B1220]">{order.id}</p>
                              <p className="mt-0.5 text-[11px] text-[#526075]">
                                {formatShortDate(order.createdAt)}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 align-top">
                              <p className="text-xs font-semibold text-[#0B1220]">
                                {order.buyerName}
                              </p>
                              <p className="mt-0.5 max-w-[220px] truncate font-mono text-[11px] text-[#526075]">
                                {order.network}: {order.receivingWalletAddress}
                              </p>
                              {order.paymentMethod === 'wallet' ? (
                                <p className="mt-1 inline-flex items-center gap-1 rounded-md border border-blue-200 bg-[#EEF4FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#0B52F5]">
                                  <Wallet className="h-3 w-3" aria-hidden="true" />
                                  <span>Paid via Wallet{order.walletTxId ? ` · ${order.walletTxId}` : ''}</span>
                                </p>
                              ) : (
                                order.utrRef && (
                                  <p className="mt-0.5 font-mono text-[10px] text-[#0B52F5]">
                                    UTR: {order.utrRef}
                                  </p>
                                )
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right align-top font-mono text-xs font-bold text-[#0B1220] tabular-nums">
                              {formatInr(order.inrAmount)}
                              <span className="block text-[10px] font-medium text-[#526075]">
                                @ ₹{order.buyRate.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right align-top font-mono text-xs font-bold text-[#059669] tabular-nums">
                              {formatUsdt(order.usdtAmount)} USDT
                            </td>
                            <td className="px-4 py-3.5 align-top">
                              <span
                                className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${buyStatusStyle(order.status)}`}
                              >
                                {order.status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right align-top">
                              <div className="inline-flex items-center gap-2">
                                {order.status !== 'Completed' && order.status !== 'Rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateBuyOrder(order.id, { status: 'Completed' })}
                                    className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#059669] hover:bg-emerald-100"
                                  >
                                    Complete
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openBuyOrderDetail(order)}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1220] hover:border-[#0B52F5] hover:text-[#0B52F5]"
                                >
                                  Manage
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteBuyOrder(order.id)}
                                  aria-label={`Delete buy order ${order.id}`}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PAYMENT OPTIONS TAB */}
            {activeTab === 'payments' && (
              <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Deposit Wallet & Limits Form */}
                <form
                  onSubmit={handleSettingsSubmit}
                  noValidate
                  className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B1220]">
                        Deposit Wallet &amp; Limits
                      </h2>
                      <p className="mt-1 text-xs text-[#526075]">
                        Shown to traders during Step 2 of Sell USDT.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefaults();
                        setSettingsForm(DEFAULT_DEPOSIT_SETTINGS);
                      }}
                      title="Reset payment settings to defaults"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-[#526075] hover:bg-slate-50 hover:text-[#0B1220]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>

                  <div className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="admin-network" className="block text-xs font-semibold text-[#0B1220]">
                        Deposit Network Label
                      </label>
                      <input
                        id="admin-network"
                        type="text"
                        value={settingsForm.networkLabel}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, networkLabel: e.target.value }))
                        }
                        className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                      />
                      {settingsErrors.networkLabel && (
                        <p className="mt-1 text-xs text-rose-600" role="alert">
                          {settingsErrors.networkLabel}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="admin-wallet" className="block text-xs font-semibold text-[#0B1220]">
                        Receiving Wallet Address
                      </label>
                      <input
                        id="admin-wallet"
                        type="text"
                        value={settingsForm.walletAddress}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, walletAddress: e.target.value }))
                        }
                        className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                      />
                      {settingsErrors.walletAddress && (
                        <p className="mt-1 text-xs text-rose-600" role="alert">
                          {settingsErrors.walletAddress}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="admin-desk-name" className="block text-xs font-semibold text-[#0B1220]">
                        Treasury Account Label
                      </label>
                      <input
                        id="admin-desk-name"
                        type="text"
                        value={settingsForm.receivingAccountName}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            receivingAccountName: e.target.value,
                          }))
                        }
                        className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="admin-min" className="block text-xs font-semibold text-[#0B1220]">
                          Min USDT
                        </label>
                        <input
                          id="admin-min"
                          type="number"
                          min={1}
                          value={settingsForm.minUsdt}
                          onChange={(e) =>
                            setSettingsForm((prev) => ({
                              ...prev,
                              minUsdt: Number(e.target.value),
                            }))
                          }
                          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                        />
                        {settingsErrors.minUsdt && (
                          <p className="mt-1 text-xs text-rose-600" role="alert">
                            {settingsErrors.minUsdt}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="admin-max" className="block text-xs font-semibold text-[#0B1220]">
                          Max USDT
                        </label>
                        <input
                          id="admin-max"
                          type="number"
                          min={1}
                          value={settingsForm.maxUsdt}
                          onChange={(e) =>
                            setSettingsForm((prev) => ({
                              ...prev,
                              maxUsdt: Number(e.target.value),
                            }))
                          }
                          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                        />
                        {settingsErrors.maxUsdt && (
                          <p className="mt-1 text-xs text-rose-600" role="alert">
                            {settingsErrors.maxUsdt}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="admin-note" className="block text-xs font-semibold text-[#0B1220]">
                        Deposit Warning / Instructions
                      </label>
                      <textarea
                        id="admin-note"
                        rows={3}
                        value={settingsForm.receivingNote}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, receivingNote: e.target.value }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B52F5] text-sm font-semibold text-white hover:bg-[#0842CC]"
                    >
                      {settingsSaved ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Deposit Settings Saved</span>
                        </>
                      ) : (
                        <span>Save Deposit Settings</span>
                      )}
                    </button>
                  </div>
                </form>

                {/* Editable Payment Options List */}
                <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B1220]">
                        Payout Payment Options ({paymentOptions.length})
                      </h2>
                      <p className="mt-1 text-xs text-[#526075]">
                        Enable, disable, customize rates &amp; fees, or add new payout rails.
                      </p>
                    </div>
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {paymentOptions.map((option) => (
                      <li
                        key={option.id}
                        className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="font-display text-sm font-bold text-[#0B1220]">
                              {option.label}
                            </h3>
                            <span className="text-xs text-[#526075]">
                              {option.railType === 'bank' ? 'Bank Account' : 'UPI Handle'}
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                option.enabled ? 'text-[#059669]' : 'text-slate-400'
                              }`}
                            >
                              · {option.enabled ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>

                          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-[#0B1220] tabular-nums">
                            <span>
                              Rate: <strong className="text-[#0B52F5]">₹{option.rate.toFixed(2)}</strong>
                            </span>
                            <span>
                              Fee: <strong>{option.feePercent}%</strong>
                            </span>
                            <span className="font-sans text-[#526075]">
                              ETA: {option.processingTime}
                            </span>
                          </div>

                          {option.railType === 'upi' && option.upiId && (
                            <p className="mt-1.5 font-mono text-xs text-[#0B52F5]">
                              UPI ID: {option.upiId}
                              {option.upiQrImageUrl ? ' · Custom QR set' : ''}
                            </p>
                          )}

                          {option.instructions && (
                            <p className="mt-1.5 text-xs leading-relaxed text-[#526075]">
                              {option.instructions}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onTogglePaymentOption(option.id)}
                            aria-label={`${option.enabled ? 'Disable' : 'Enable'} ${option.label}`}
                            className={`h-8 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                              option.enabled
                                ? 'border-emerald-200 bg-emerald-50 text-[#059669] hover:bg-emerald-100'
                                : 'border-slate-200 bg-slate-50 text-[#526075] hover:bg-slate-100'
                            }`}
                          >
                            {option.enabled ? 'Active' : 'Enable'}
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditOptionModal(option)}
                            aria-label={`Edit ${option.label}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#0B1220] hover:border-[#0B52F5] hover:text-[#0B52F5]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          {paymentOptions.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeletePaymentOption(option.id)}
                              aria-label={`Delete ${option.label}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Buy USDT Rate & UPI QR Setup Card */}
              <form
                onSubmit={handleBuySettingsSubmit}
                noValidate
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0B1220]">
                      Buy USDT Rate &amp; UPI QR Payment Setup
                    </h2>
                    <p className="mt-1 text-xs text-[#526075]">
                      Control the live Buy USDT rate, INR limits, receiving UPI ID, and scannable QR code shown to buyers.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBuyForm(DEFAULT_BUY_SETTINGS)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-[#526075] hover:bg-slate-50 hover:text-[#0B1220]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset Buy Defaults</span>
                  </button>
                </div>

                <div className="mt-5 grid gap-6 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-8">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor="admin-buy-rate" className="block text-xs font-semibold text-[#0B1220]">
                          Buy Rate (₹ / USDT)
                        </label>
                        <input
                          id="admin-buy-rate"
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={buyForm.buyRate}
                          onChange={(e) =>
                            setBuyForm((prev) => ({ ...prev, buyRate: Number(e.target.value) }))
                          }
                          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm font-bold text-[#059669] outline-none focus:border-[#059669] focus:bg-white"
                        />
                        {buyErrors.buyRate && (
                          <p className="mt-1 text-xs text-rose-600" role="alert">
                            {buyErrors.buyRate}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="admin-buy-min" className="block text-xs font-semibold text-[#0B1220]">
                          Min Buy (INR)
                        </label>
                        <input
                          id="admin-buy-min"
                          type="number"
                          min={1}
                          value={buyForm.minBuyInr}
                          onChange={(e) =>
                            setBuyForm((prev) => ({ ...prev, minBuyInr: Number(e.target.value) }))
                          }
                          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm outline-none focus:border-[#059669] focus:bg-white"
                        />
                        {buyErrors.minBuyInr && (
                          <p className="mt-1 text-xs text-rose-600" role="alert">
                            {buyErrors.minBuyInr}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="admin-buy-max" className="block text-xs font-semibold text-[#0B1220]">
                          Max Buy (INR)
                        </label>
                        <input
                          id="admin-buy-max"
                          type="number"
                          min={1}
                          value={buyForm.maxBuyInr}
                          onChange={(e) =>
                            setBuyForm((prev) => ({ ...prev, maxBuyInr: Number(e.target.value) }))
                          }
                          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm outline-none focus:border-[#059669] focus:bg-white"
                        />
                        {buyErrors.maxBuyInr && (
                          <p className="mt-1 text-xs text-rose-600" role="alert">
                            {buyErrors.maxBuyInr}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="admin-buy-upi" className="block text-xs font-semibold text-[#0B1220]">
                          Receiving UPI ID
                        </label>
                        <input
                          id="admin-buy-upi"
                          type="text"
                          value={buyForm.upiId}
                          onChange={(e) => setBuyForm((prev) => ({ ...prev, upiId: e.target.value }))}
                          placeholder="bitveda@upi"
                          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm outline-none focus:border-[#059669] focus:bg-white"
                        />
                        {buyErrors.upiId && (
                          <p className="mt-1 text-xs text-rose-600" role="alert">
                            {buyErrors.upiId}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="admin-buy-payee" className="block text-xs font-semibold text-[#0B1220]">
                          UPI Payee Name
                        </label>
                        <input
                          id="admin-buy-payee"
                          type="text"
                          value={buyForm.upiPayeeName}
                          onChange={(e) =>
                            setBuyForm((prev) => ({ ...prev, upiPayeeName: e.target.value }))
                          }
                          placeholder="Bitveda Exchange Desk"
                          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#059669] focus:bg-white"
                        />
                        {buyErrors.upiPayeeName && (
                          <p className="mt-1 text-xs text-rose-600" role="alert">
                            {buyErrors.upiPayeeName}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="admin-buy-qr-url" className="block text-xs font-semibold text-[#0B1220]">
                        Custom QR Code Image URL (Optional, https://)
                      </label>
                      <input
                        id="admin-buy-qr-url"
                        type="url"
                        value={buyForm.upiQrImageUrl}
                        onChange={(e) =>
                          setBuyForm((prev) => ({ ...prev, upiQrImageUrl: e.target.value }))
                        }
                        placeholder="Leave blank to auto-generate a live scannable UPI QR code"
                        className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none focus:border-[#059669] focus:bg-white"
                      />
                      {buyErrors.upiQrImageUrl && (
                        <p className="mt-1 text-xs text-rose-600" role="alert">
                          {buyErrors.upiQrImageUrl}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="admin-buy-note" className="block text-xs font-semibold text-[#0B1220]">
                        UPI Payment Instructions
                      </label>
                      <textarea
                        id="admin-buy-note"
                        rows={2}
                        value={buyForm.upiNote}
                        onChange={(e) => setBuyForm((prev) => ({ ...prev, upiNote: e.target.value }))}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed outline-none focus:border-[#059669] focus:bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#059669] text-sm font-semibold text-white hover:bg-emerald-700 sm:w-auto sm:px-6"
                    >
                      {buySaved ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Buy Rate &amp; UPI Settings Saved</span>
                        </>
                      ) : (
                        <span>Save Buy Rate &amp; UPI QR Settings</span>
                      )}
                    </button>
                  </div>

                  {/* Live UPI QR Preview */}
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 p-5 text-center lg:col-span-4">
                    <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
                      Live UPI QR Preview
                    </p>
                    <div className="mt-3 inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                      {/^https:\/\/.+/i.test(buyForm.upiQrImageUrl.trim()) && !previewQrFailed ? (
                        <img
                          src={buyForm.upiQrImageUrl.trim()}
                          alt="Custom UPI QR preview"
                          onError={() => setPreviewQrFailed(true)}
                          className="h-40 w-40 object-contain"
                        />
                      ) : (
                        <QRCodeSVG
                          value={buildUpiDeepLink(
                            buyForm.upiId || 'bitveda@upi',
                            buyForm.upiPayeeName || 'Bitveda'
                          )}
                          size={160}
                          level="M"
                        />
                      )}
                    </div>
                    <p className="mt-3 font-mono text-xs font-bold text-[#0B1220]">
                      {buyForm.upiId.trim() || 'bitveda@upi'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#526075]">
                      {buyForm.upiPayeeName.trim() || 'Bitveda Exchange Desk'}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {/^https:\/\/.+/i.test(buyForm.upiQrImageUrl.trim()) && !previewQrFailed
                        ? 'Showing custom HTTPS QR image'
                        : 'Auto-generated scannable UPI QR'}
                    </p>
                  </div>
                </div>
              </form>
              </div>
            )}

            {/* SUPPORT CHAT TAB */}
            {activeTab === 'support' && (
              <SupportMessagesTab
                threads={supportThreads}
                onSendReply={onSendSupportReply}
                onMarkRead={onMarkSupportRead}
                onUpdateStatus={onUpdateSupportStatus}
                onDeleteThread={onDeleteSupportThread}
              />
            )}

            {/* CUSTOMIZE SITE TAB */}
            {activeTab === 'customize' && (
              <div className="space-y-6">
                <BannerSlidesManager
                  slides={bannerSlides}
                  onSaveSlide={onSaveBannerSlide}
                  onDeleteSlide={onDeleteBannerSlide}
                />
                <CustomizeSiteTab
                  siteSettings={siteSettings}
                  onSaveSiteSettings={onSaveSiteSettings}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ORDER DETAIL & STATUS MODAL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
        >
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedOrderId(null)}
              aria-label="Close deposit request details"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <p className="font-mono text-xs font-bold text-[#0B52F5]">{selectedOrder.id}</p>
            <h2
              id="order-detail-title"
              className="mt-1 font-display text-xl font-extrabold text-[#0B1220]"
            >
              {selectedOrder.beneficiaryName}
            </h2>
            <p className="mt-1 text-xs text-[#526075]">
              {formatShortDate(selectedOrder.createdAt)} ·{' '}
              <span className="font-semibold text-[#0B1220]">{selectedOrder.status}</span>
            </p>

            <dl className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">Deposit Amount</dt>
                <dd className="font-mono font-bold text-[#0B1220] tabular-nums">
                  {selectedOrder.usdtAmount.toLocaleString('en-US')} USDT ({selectedOrder.network})
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">Quoted Rate / Fee</dt>
                <dd className="font-mono font-semibold text-[#0B1220] tabular-nums">
                  ₹{selectedOrder.rate.toFixed(2)} · {selectedOrder.feePercent ?? 0}%
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">INR Payout</dt>
                <dd className="font-mono font-bold text-[#0B52F5] tabular-nums">
                  {formatInr(selectedOrder.inrAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#526075]">Payout Destination</dt>
                <dd className="text-right font-mono font-semibold text-[#0B1220]">
                  {selectedOrder.paymentOptionLabel ??
                    (selectedOrder.payoutMethod === 'bank' ? 'Bank IMPS' : 'UPI')}{' '}
                  · {selectedOrder.accountIdentifier}
                  {selectedOrder.ifscCode ? ` (${selectedOrder.ifscCode})` : ''}
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="detail-txhash" className="block text-xs font-semibold text-[#0B1220]">
                  TRC20 Transaction Hash
                </label>
                <input
                  id="detail-txhash"
                  type="text"
                  value={txHashDraft}
                  onChange={(e) => setTxHashDraft(e.target.value)}
                  placeholder="Enter or verify blockchain hash"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="detail-note" className="block text-xs font-semibold text-[#0B1220]">
                  Admin Note / UTR Reference
                </label>
                <textarea
                  id="detail-note"
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="e.g. IMPS UTR settled or reason for rejection"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => handleSaveOrderDetails('Awaiting Deposit')}
                className="h-9 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-[#0B52F5] hover:bg-blue-100"
              >
                Awaiting
              </button>
              <button
                type="button"
                onClick={() => handleSaveOrderDetails('Confirming')}
                className="h-9 rounded-xl border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700 hover:bg-amber-100"
              >
                Confirming
              </button>
              <button
                type="button"
                onClick={() => handleSaveOrderDetails('Settled')}
                className="h-9 rounded-xl bg-[#059669] text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Settle
              </button>
              <button
                type="button"
                onClick={() => handleSaveOrderDetails('Rejected')}
                className="h-9 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Reject
              </button>
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSaveOrderDetails();
                  setSelectedOrderId(null);
                }}
                className="h-9 rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC]"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WITHDRAWAL DETAIL & PAYOUT MODAL */}
      {selectedWithdrawal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wd-detail-title"
        >
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedWithdrawalId(null)}
              aria-label="Close withdrawal details"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <p className="font-mono text-xs font-bold text-[#0B52F5]">{selectedWithdrawal.id}</p>
            <h2
              id="wd-detail-title"
              className="mt-1 font-display text-xl font-extrabold text-[#0B1220]"
            >
              {selectedWithdrawal.beneficiaryName ?? 'Bitveda User'}
            </h2>
            <p className="mt-1 text-xs text-[#526075]">
              {formatShortDate(selectedWithdrawal.createdAt)} ·{' '}
              <span className="font-semibold text-[#0B1220]">
                {selectedWithdrawal.status === 'Rejected'
                  ? 'Rejected (Refunded)'
                  : selectedWithdrawal.status}
              </span>
            </p>

            <dl className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">Withdrawal Amount</dt>
                <dd className="font-mono font-bold text-[#0B52F5] tabular-nums">
                  {formatInr(selectedWithdrawal.amountInr)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#526075]">Destination</dt>
                <dd className="text-right font-mono font-semibold text-[#0B1220]">
                  {selectedWithdrawal.paymentOptionLabel ??
                    (selectedWithdrawal.payoutMethod === 'upi' ? 'UPI' : 'Bank IMPS')}
                  {selectedWithdrawal.accountIdentifier
                    ? ` · ${selectedWithdrawal.accountIdentifier}`
                    : ''}
                  {selectedWithdrawal.ifscCode ? ` (${selectedWithdrawal.ifscCode})` : ''}
                </dd>
              </div>
            </dl>

            <div className="mt-4">
              <label htmlFor="wd-detail-note" className="block text-xs font-semibold text-[#0B1220]">
                UTR Reference / Admin Note
              </label>
              <textarea
                id="wd-detail-note"
                rows={2}
                value={wdNoteDraft}
                onChange={(e) => setWdNoteDraft(e.target.value)}
                placeholder="e.g. IMPS UTR 432109876543 or rejection reason"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => handleSaveWithdrawalDetails('Pending')}
                className="h-9 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-[#0B52F5] hover:bg-blue-100"
              >
                Pending
              </button>
              <button
                type="button"
                onClick={() => handleSaveWithdrawalDetails('Processing')}
                className="h-9 rounded-xl border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700 hover:bg-amber-100"
              >
                Processing
              </button>
              <button
                type="button"
                onClick={() => handleSaveWithdrawalDetails('Paid')}
                className="h-9 rounded-xl bg-[#059669] text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Mark Paid
              </button>
              <button
                type="button"
                onClick={() => handleSaveWithdrawalDetails('Rejected')}
                className="h-9 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Reject &amp; Refund
              </button>
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSaveWithdrawalDetails();
                  setSelectedWithdrawalId(null);
                }}
                className="h-9 rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC]"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BUY ORDER DETAIL & STATUS MODAL */}
      {selectedBuyOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="buy-detail-title"
        >
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedBuyOrderId(null)}
              aria-label="Close buy order details"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <p className="font-mono text-xs font-bold text-[#059669]">{selectedBuyOrder.id}</p>
            <h2
              id="buy-detail-title"
              className="mt-1 font-display text-xl font-extrabold text-[#0B1220]"
            >
              {selectedBuyOrder.buyerName}
            </h2>
            <p className="mt-1 text-xs text-[#526075]">
              {formatShortDate(selectedBuyOrder.createdAt)} ·{' '}
              <span className="font-semibold text-[#0B1220]">{selectedBuyOrder.status}</span>
            </p>

            <dl className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">INR Paid</dt>
                <dd className="font-mono font-bold text-[#0B1220] tabular-nums">
                  {formatInr(selectedBuyOrder.inrAmount)}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">Quoted Buy Rate</dt>
                <dd className="font-mono font-semibold text-[#0B1220] tabular-nums">
                  ₹{selectedBuyOrder.buyRate.toFixed(2)} / USDT
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">USDT to Release</dt>
                <dd className="font-mono font-bold text-[#059669] tabular-nums">
                  {formatUsdt(selectedBuyOrder.usdtAmount)} USDT ({selectedBuyOrder.network})
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="shrink-0 text-[#526075]">Receiving Wallet</dt>
                <dd className="break-all text-right font-mono font-semibold text-[#0B1220]">
                  {selectedBuyOrder.receivingWalletAddress}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#526075]">Payment Source</dt>
                <dd className="font-mono font-semibold text-[#0B1220]">
                  {selectedBuyOrder.paymentMethod === 'wallet' ? (
                    <span className="inline-flex items-center gap-1 text-[#0B52F5]">
                      <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Bitveda Wallet</span>
                    </span>
                  ) : (
                    selectedBuyOrder.upiId
                  )}
                </dd>
              </div>
              {selectedBuyOrder.paymentMethod === 'wallet' && selectedBuyOrder.walletTxId && (
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-[#526075]">Wallet Debit Ref</dt>
                  <dd className="font-mono font-semibold text-[#0B1220]">
                    {selectedBuyOrder.walletTxId}
                  </dd>
                </div>
              )}
            </dl>

            {selectedBuyOrder.paymentMethod === 'wallet' && (
              <p className="mt-3 rounded-xl border border-blue-200 bg-[#EEF4FF] px-3 py-2 text-[11px] text-[#0B52F5]">
                Paid directly from user&apos;s INR Wallet. Marking <strong>Complete</strong> settles
                the debit; marking <strong>Reject</strong> automatically refunds{' '}
                {formatInr(selectedBuyOrder.inrAmount)} back to their wallet.
              </p>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="buy-detail-utr" className="block text-xs font-semibold text-[#0B1220]">
                  {selectedBuyOrder.paymentMethod === 'wallet'
                    ? 'Wallet Reference ID'
                    : 'UPI UTR Reference'}
                </label>
                <input
                  id="buy-detail-utr"
                  type="text"
                  value={buyUtrDraft}
                  onChange={(e) => setBuyUtrDraft(e.target.value)}
                  placeholder={
                    selectedBuyOrder.paymentMethod === 'wallet'
                      ? 'WP-XXXXXX-XXX'
                      : '12-digit UTR number'
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="buy-detail-note" className="block text-xs font-semibold text-[#0B1220]">
                  Admin Note / USDT Tx Hash
                </label>
                <textarea
                  id="buy-detail-note"
                  rows={2}
                  value={buyNoteDraft}
                  onChange={(e) => setBuyNoteDraft(e.target.value)}
                  placeholder="e.g. TRC20 release hash or rejection reason"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => handleSaveBuyOrderDetails('Awaiting Verification')}
                className="h-9 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-[#0B52F5] hover:bg-blue-100"
              >
                Awaiting
              </button>
              <button
                type="button"
                onClick={() => handleSaveBuyOrderDetails('Processing')}
                className="h-9 rounded-xl border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700 hover:bg-amber-100"
              >
                Processing
              </button>
              <button
                type="button"
                onClick={() => handleSaveBuyOrderDetails('Completed')}
                className="h-9 rounded-xl bg-[#059669] text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Complete
              </button>
              <button
                type="button"
                onClick={() => handleSaveBuyOrderDetails('Rejected')}
                className="h-9 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Reject
              </button>
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSaveBuyOrderDetails();
                  setSelectedBuyOrderId(null);
                }}
                className="h-9 rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC]"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD MANUAL DEPOSIT REQUEST MODAL */}
      {addRequestOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-req-title"
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setAddRequestOpen(false)}
              aria-label="Close add request modal"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            <h2 id="add-req-title" className="font-display text-xl font-extrabold text-[#0B1220]">
              Add Deposit Request
            </h2>
            <form onSubmit={handleCreateManualRequest} noValidate className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="m-name" className="block text-xs font-semibold text-[#0B1220]">
                  Beneficiary Name
                </label>
                <input
                  id="m-name"
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. Siddharth Rao"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#0B52F5] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="m-usdt" className="block text-xs font-semibold text-[#0B1220]">
                    USDT Amount
                  </label>
                  <input
                    id="m-usdt"
                    type="number"
                    min={1}
                    step="any"
                    value={manualUsdt}
                    onChange={(e) => setManualUsdt(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm outline-none focus:border-[#0B52F5] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="m-opt" className="block text-xs font-semibold text-[#0B1220]">
                    Payment Option
                  </label>
                  <select
                    id="m-opt"
                    value={manualOptionId}
                    onChange={(e) => setManualOptionId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium outline-none focus:border-[#0B52F5] focus:bg-white"
                  >
                    {paymentOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label} (₹{o.rate.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="m-acc" className="block text-xs font-semibold text-[#0B1220]">
                  Bank Account / UPI ID
                </label>
                <input
                  id="m-acc"
                  type="text"
                  value={manualAccount}
                  onChange={(e) => setManualAccount(e.target.value)}
                  placeholder="Account number or name@upi"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none focus:border-[#0B52F5] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="m-ifsc" className="block text-xs font-semibold text-[#0B1220]">
                    IFSC (optional)
                  </label>
                  <input
                    id="m-ifsc"
                    type="text"
                    value={manualIfsc}
                    onChange={(e) => setManualIfsc(e.target.value)}
                    placeholder="HDFC0001234"
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs uppercase outline-none focus:border-[#0B52F5] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="m-tx" className="block text-xs font-semibold text-[#0B1220]">
                    Tx Hash (optional)
                  </label>
                  <input
                    id="m-tx"
                    type="text"
                    value={manualTxHash}
                    onChange={(e) => setManualTxHash(e.target.value)}
                    placeholder="TRC20 hash"
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none focus:border-[#0B52F5] focus:bg-white"
                  />
                </div>
              </div>
              {manualError && (
                <p className="text-xs font-medium text-rose-600" role="alert">
                  {manualError}
                </p>
              )}
              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-[#0B52F5] text-sm font-semibold text-white hover:bg-[#0842CC]"
              >
                Create Deposit Request
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT PAYMENT OPTION MODAL */}
      {optionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="opt-modal-title"
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setOptionModalOpen(false)}
              aria-label="Close payment option modal"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            <h2 id="opt-modal-title" className="font-display text-xl font-extrabold text-[#0B1220]">
              {editingOptionId ? 'Edit Payment Option' : 'Add Payment Option'}
            </h2>
            <form onSubmit={handleOptionSubmit} noValidate className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="opt-label" className="block text-xs font-semibold text-[#0B1220]">
                  Display Name
                </label>
                <input
                  id="opt-label"
                  type="text"
                  value={optLabel}
                  onChange={(e) => setOptLabel(e.target.value)}
                  placeholder="e.g. IMPS Express"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#0B52F5] focus:bg-white"
                />
                {optErrors.label && (
                  <p className="mt-1 text-xs text-rose-600" role="alert">
                    {optErrors.label}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="opt-rail" className="block text-xs font-semibold text-[#0B1220]">
                    Rail Type
                  </label>
                  <select
                    id="opt-rail"
                    value={optRail}
                    onChange={(e) => setOptRail(e.target.value as PayoutMethod)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#0B52F5] focus:bg-white"
                  >
                    <option value="bank">Bank Account (IFSC)</option>
                    <option value="upi">UPI Handle</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="opt-eta" className="block text-xs font-semibold text-[#0B1220]">
                    Processing Time
                  </label>
                  <input
                    id="opt-eta"
                    type="text"
                    value={optProcessing}
                    onChange={(e) => setOptProcessing(e.target.value)}
                    placeholder="Instant"
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#0B52F5] focus:bg-white"
                  />
                  {optErrors.processingTime && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {optErrors.processingTime}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="opt-rate" className="block text-xs font-semibold text-[#0B1220]">
                    Rate (₹ / USDT)
                  </label>
                  <input
                    id="opt-rate"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={optRate}
                    onChange={(e) => setOptRate(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm outline-none focus:border-[#0B52F5] focus:bg-white"
                  />
                  {optErrors.rate && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {optErrors.rate}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="opt-fee" className="block text-xs font-semibold text-[#0B1220]">
                    Platform Fee (%)
                  </label>
                  <input
                    id="opt-fee"
                    type="number"
                    step="0.1"
                    min="0"
                    max="25"
                    value={optFee}
                    onChange={(e) => setOptFee(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm outline-none focus:border-[#0B52F5] focus:bg-white"
                  />
                  {optErrors.feePercent && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {optErrors.feePercent}
                    </p>
                  )}
                </div>
              </div>

              {optRail === 'upi' && (
                <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-3">
                  <div>
                    <label htmlFor="opt-upi-id" className="block text-xs font-semibold text-[#0B1220]">
                      UPI ID (Optional override)
                    </label>
                    <input
                      id="opt-upi-id"
                      type="text"
                      value={optUpiId}
                      onChange={(e) => setOptUpiId(e.target.value)}
                      placeholder="bitveda@upi"
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs outline-none focus:border-[#0B52F5]"
                    />
                    {optErrors.upiId && (
                      <p className="mt-1 text-xs text-rose-600" role="alert">
                        {optErrors.upiId}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="opt-qr-url" className="block text-xs font-semibold text-[#0B1220]">
                      Custom QR Image URL (Optional, https://)
                    </label>
                    <input
                      id="opt-qr-url"
                      type="url"
                      value={optQrUrl}
                      onChange={(e) => setOptQrUrl(e.target.value)}
                      placeholder="https://example.com/upi-qr.png"
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs outline-none focus:border-[#0B52F5]"
                    />
                    {optErrors.upiQrImageUrl && (
                      <p className="mt-1 text-xs text-rose-600" role="alert">
                        {optErrors.upiQrImageUrl}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="opt-instructions" className="block text-xs font-semibold text-[#0B1220]">
                  Instructions / Note
                </label>
                <textarea
                  id="opt-instructions"
                  rows={2}
                  value={optInstructions}
                  onChange={(e) => setOptInstructions(e.target.value)}
                  placeholder="Optional details shown to users"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0B52F5] focus:bg-white"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#0B1220]">
                <input
                  type="checkbox"
                  checked={optEnabled}
                  onChange={(e) => setOptEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#0B52F5]"
                />
                <span>Enable this payment option on the public exchange site</span>
              </label>

              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-[#0B52F5] text-sm font-semibold text-white hover:bg-[#0842CC]"
              >
                {editingOptionId ? 'Save Changes' : 'Create Payment Option'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
