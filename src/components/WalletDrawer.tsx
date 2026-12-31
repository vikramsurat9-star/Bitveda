import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ScanLine,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  calculateWalletBalance,
  DEFAULT_SITE_SETTINGS,
  formatInr,
  generateWithdrawalId,
  isLightHexColor,
  normalizeHexColor,
  validateWithdrawalForm,
  type ValidationErrors,
} from '../utils/exchange';
import type { PaymentOption, PayoutMethod, UserAccount, WalletTransaction } from '../types/bitveda';

interface WalletDrawerProps {
  open: boolean;
  user: UserAccount | null;
  transactions: WalletTransaction[];
  paymentOptions: PaymentOption[];
  walletBgColor?: string;
  onClose: () => void;
  onWithdraw: (tx: WalletTransaction) => Promise<void> | void;
  onOpenSell: () => void;
  onOpenBuy: () => void;
  onOpenScanPay?: () => void;
  onOpenAuth: () => void;
}

function formatTxDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusTextStyle(status: WalletTransaction['status']): string {
  if (status === 'Credited' || status === 'Paid') return 'text-[#059669]';
  if (status === 'Processing') return 'text-amber-600';
  if (status === 'Rejected') return 'text-rose-600';
  return 'text-[#0B52F5]';
}

export function WalletDrawer({
  open,
  user,
  transactions,
  paymentOptions,
  walletBgColor,
  onClose,
  onWithdraw,
  onOpenSell,
  onOpenBuy,
  onOpenScanPay,
  onOpenAuth,
}: WalletDrawerProps) {
  const enabledOptions = paymentOptions.filter((o) => o.enabled);
  const availableOptions = enabledOptions.length > 0 ? enabledOptions : paymentOptions;

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState(availableOptions[0]?.id ?? '');
  const [amountInput, setAmountInput] = useState('');
  const [beneficiaryName, setBeneficiaryName] = useState(user?.fullName ?? '');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [errors, setErrors] = useState<
    ValidationErrors<{
      amountInr: number;
      availableBalance: number;
      payoutMethod: PayoutMethod;
      beneficiaryName: string;
      accountIdentifier: string;
      ifscCode: string;
    }>
  >({});
  const [recentWithdrawalId, setRecentWithdrawalId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const validId = availableOptions.some((o) => o.id === selectedOptionId)
        ? selectedOptionId
        : (availableOptions[0]?.id ?? '');
      setSelectedOptionId(validId);
      if (user?.fullName && !beneficiaryName) {
        setBeneficiaryName(user.fullName);
      }
      setErrors({});
      setRecentWithdrawalId(null);
    }
  }, [open, user]);

  if (!open) return null;

  const balance = calculateWalletBalance(transactions);
  const safeWalletBg = normalizeHexColor(
    walletBgColor ?? DEFAULT_SITE_SETTINGS.walletBgColor,
    DEFAULT_SITE_SETTINGS.walletBgColor
  );
  const isLightCard = isLightHexColor(safeWalletBg);
  const activeOption =
    availableOptions.find((o) => o.id === selectedOptionId) ?? availableOptions[0];
  const payoutMethod: PayoutMethod = activeOption?.railType ?? 'bank';

  const handleWithdrawSubmit = (event: FormEvent) => {
    event.preventDefault();
    const numericAmount = Number(amountInput);
    const validation = validateWithdrawalForm({
      amountInr: numericAmount,
      availableBalance: balance.availableInr,
      payoutMethod,
      beneficiaryName,
      accountIdentifier,
      ifscCode,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const withdrawalTx: WalletTransaction = {
      id: generateWithdrawalId(Date.now(), Math.round(numericAmount + transactions.length * 19 + 7)),
      type: 'withdrawal',
      amountInr: Math.round(numericAmount * 100) / 100,
      description: `Withdrawal to ${activeOption?.label ?? (payoutMethod === 'bank' ? 'Bank IMPS' : 'UPI')}`,
      payoutMethod,
      paymentOptionLabel: activeOption?.label ?? (payoutMethod === 'bank' ? 'Bank IMPS' : 'UPI'),
      beneficiaryName: beneficiaryName.trim(),
      accountIdentifier: accountIdentifier.trim(),
      ifscCode: payoutMethod === 'bank' ? ifscCode.trim().toUpperCase() : undefined,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    onWithdraw(withdrawalTx);
    setErrors({});
    setAmountInput('');
    setRecentWithdrawalId(withdrawalTx.id);
    setWithdrawOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#081024]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-drawer-title"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B52F5]">
              <Wallet className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="wallet-drawer-title" className="font-display text-lg font-extrabold text-[#0B1220]">
                INR Wallet
              </h2>
              <p className="text-xs text-[#526075]">Balance from completed USDT sales</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wallet drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1220]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {!user ? (
            <div className="rounded-2xl border border-slate-200 bg-[#F4F8FF] p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0B52F5] shadow-xs">
                <Wallet className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-base font-extrabold text-[#0B1220]">
                Sign in to access your INR Wallet
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526075]">
                Your wallet balance, credits from settled USDT orders, and bank withdrawals are
                stored securely in Firebase Firestore under your Google account.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                {onOpenScanPay && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenScanPay();
                    }}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#059669] text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <ScanLine className="h-4 w-4" aria-hidden="true" />
                    <span>Scan &amp; Pay (UPI)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#0B52F5] text-xs font-semibold text-white hover:bg-[#0842CC]"
                >
                  Sign in with Google
                </button>
              </div>
            </div>
          ) : (
            <>
          {/* Balance Summary Card */}
          <div
            style={{ backgroundColor: safeWalletBg }}
            className={`rounded-2xl p-5 ${
              isLightCard
                ? 'border border-slate-200/80 text-[#0B1220]'
                : 'text-white'
            }`}
          >
            <p
              className={`text-[11px] font-semibold tracking-[0.06em] uppercase ${
                isLightCard ? 'text-[#0B52F5]' : 'text-blue-300'
              }`}
            >
              Available Balance
            </p>
            <p
              data-testid="wallet-available-balance"
              className={`mt-1.5 font-mono text-3xl font-extrabold tracking-tight tabular-nums ${
                isLightCard ? 'text-[#0B1220]' : 'text-white'
              }`}
            >
              {formatInr(balance.availableInr)}
            </p>

            <div
              className={`mt-4 grid grid-cols-3 gap-2 border-t pt-3.5 text-xs ${
                isLightCard ? 'border-slate-900/10' : 'border-white/10'
              }`}
            >
              <div>
                <p className={`text-[10px] ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                  Pending
                </p>
                <p
                  className={`mt-0.5 font-mono font-semibold tabular-nums ${
                    isLightCard ? 'text-amber-700' : 'text-amber-300'
                  }`}
                >
                  {formatInr(balance.pendingWithdrawalInr)}
                </p>
              </div>
              <div>
                <p className={`text-[10px] ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                  Credited
                </p>
                <p
                  className={`mt-0.5 font-mono font-semibold tabular-nums ${
                    isLightCard ? 'text-emerald-700' : 'text-emerald-300'
                  }`}
                >
                  {formatInr(balance.totalCreditedInr)}
                </p>
              </div>
              <div>
                <p className={`text-[10px] ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                  Withdrawn
                </p>
                <p
                  className={`mt-0.5 font-mono font-semibold tabular-nums ${
                    isLightCard ? 'text-slate-900' : 'text-slate-200'
                  }`}
                >
                  {formatInr(balance.totalWithdrawnInr)}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {onOpenScanPay && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenScanPay();
                  }}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B52F5] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0842CC]"
                >
                  <ScanLine className="h-4 w-4" aria-hidden="true" />
                  <span>Scan &amp; Pay (UPI)</span>
                </button>
              )}
              {balance.availableInr > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBuy();
                  }}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  <span>Buy USDT with Wallet</span>
                </button>
              )}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawOpen((prev) => !prev);
                    setRecentWithdrawalId(null);
                    setErrors({});
                  }}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B52F5] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0842CC]"
                >
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  <span>{withdrawOpen ? 'Hide Form' : 'Withdraw to Bank'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSell();
                  }}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                    isLightCard
                      ? 'border-slate-900/15 bg-slate-900/5 text-[#0B1220] hover:bg-slate-900/10'
                      : 'border-white/20 bg-white/5 text-white hover:bg-white/10'
                  }`}
                >
                  <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Sell USDT</span>
                </button>
              </div>
            </div>
          </div>

          {recentWithdrawalId && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-900"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
              <p>
                Withdrawal request <strong className="font-mono">{recentWithdrawalId}</strong> is
                queued for payout. You can track its status below in your wallet history.
              </p>
            </div>
          )}

          {/* Withdraw to Bank / UPI Form */}
          {withdrawOpen && (
            <form
              onSubmit={handleWithdrawSubmit}
              noValidate
              className="space-y-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#0B1220]">
                  Withdraw INR
                </h3>
                <span className="text-[11px] font-medium text-[#526075]">Min ₹100.00</span>
              </div>

              <div>
                <label htmlFor="wd-option" className="block text-xs font-semibold text-[#0B1220]">
                  Payout Method
                </label>
                <select
                  id="wd-option"
                  value={activeOption?.id ?? ''}
                  onChange={(e) => {
                    setSelectedOptionId(e.target.value);
                    setAccountIdentifier('');
                    setIfscCode('');
                    setErrors({});
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0B1220] outline-none focus:border-[#0B52F5]"
                >
                  {availableOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label} ({opt.processingTime})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="wd-amount" className="block text-xs font-semibold text-[#0B1220]">
                    Amount (INR)
                  </label>
                  <button
                    type="button"
                    onClick={() => setAmountInput(String(balance.availableInr))}
                    disabled={balance.availableInr <= 0}
                    className="text-[11px] font-semibold text-[#0B52F5] hover:underline disabled:text-slate-400"
                  >
                    Use Max
                  </button>
                </div>
                <input
                  id="wd-amount"
                  type="number"
                  min={100}
                  step="any"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="Enter amount in ₹"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm font-semibold text-[#0B1220] outline-none focus:border-[#0B52F5]"
                />
                {errors.amountInr && (
                  <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                    {errors.amountInr}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="wd-name" className="block text-xs font-semibold text-[#0B1220]">
                  Account Holder Name
                </label>
                <input
                  id="wd-name"
                  type="text"
                  value={beneficiaryName}
                  onChange={(e) => setBeneficiaryName(e.target.value)}
                  placeholder="Name as registered with your bank"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5]"
                />
                {errors.beneficiaryName && (
                  <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                    {errors.beneficiaryName}
                  </p>
                )}
              </div>

              {payoutMethod === 'upi' ? (
                <div>
                  <label htmlFor="wd-upi" className="block text-xs font-semibold text-[#0B1220]">
                    UPI ID
                  </label>
                  <input
                    id="wd-upi"
                    type="text"
                    value={accountIdentifier}
                    onChange={(e) => setAccountIdentifier(e.target.value)}
                    placeholder="name@okhdfcbank"
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5]"
                  />
                  {errors.accountIdentifier && (
                    <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                      {errors.accountIdentifier}
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="wd-acc" className="block text-xs font-semibold text-[#0B1220]">
                      Bank Account Number
                    </label>
                    <input
                      id="wd-acc"
                      type="text"
                      inputMode="numeric"
                      value={accountIdentifier}
                      onChange={(e) => setAccountIdentifier(e.target.value)}
                      placeholder="50100456789123"
                      className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5]"
                    />
                    {errors.accountIdentifier && (
                      <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                        {errors.accountIdentifier}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="wd-ifsc" className="block text-xs font-semibold text-[#0B1220]">
                      IFSC Code
                    </label>
                    <input
                      id="wd-ifsc"
                      type="text"
                      maxLength={11}
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      placeholder="HDFC0001234"
                      className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs uppercase text-[#0B1220] outline-none focus:border-[#0B52F5]"
                    />
                    {errors.ifscCode && (
                      <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                        {errors.ifscCode}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B52F5] text-xs font-semibold text-white transition-colors hover:bg-[#0842CC]"
              >
                {payoutMethod === 'upi' ? (
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Submit Withdrawal Request</span>
              </button>
              <p className="text-[11px] leading-relaxed text-[#526075]">
                Balances and withdrawal requests sync in real time with Firebase Firestore.
                Rejected requests are automatically refunded to your available balance.
              </p>
            </form>
          )}

          {/* Transaction Ledger */}
          <div>
            <h3 className="font-display text-sm font-bold text-[#0B1220]">
              Wallet Activity ({transactions.length})
            </h3>

            {transactions.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
                <p className="text-sm font-semibold text-[#0B1220]">No wallet activity yet</p>
                <p className="mt-1 text-xs text-[#526075]">
                  Complete a USDT sell order to credit INR into your wallet.
                </p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {transactions.map((tx) => {
                  const isCredit = tx.type === 'credit';
                  return (
                    <li key={tx.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            isCredit
                              ? 'bg-emerald-50 text-[#059669]'
                              : tx.status === 'Rejected'
                                ? 'bg-rose-50 text-rose-600'
                                : 'bg-blue-50 text-[#0B52F5]'
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#0B1220]">
                            {tx.description}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#526075]">
                            {tx.id} · {formatTxDate(tx.createdAt)}
                          </p>
                          {!isCredit && tx.accountIdentifier && (
                            <p className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
                              {tx.beneficiaryName ? `${tx.beneficiaryName} · ` : ''}
                              {tx.accountIdentifier}
                              {tx.ifscCode ? ` (${tx.ifscCode})` : ''}
                            </p>
                          )}
                          {tx.adminNote && (
                            <p className="mt-0.5 text-[11px] text-slate-500">{tx.adminNote}</p>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={`font-mono text-xs font-bold tabular-nums ${
                            isCredit
                              ? 'text-[#059669]'
                              : tx.status === 'Rejected'
                                ? 'text-slate-400 line-through'
                                : 'text-[#0B1220]'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatInr(tx.amountInr)}
                        </p>
                        <p className={`mt-0.5 text-[11px] font-semibold ${statusTextStyle(tx.status)}`}>
                          {tx.status === 'Rejected' ? 'Refunded' : tx.status}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
