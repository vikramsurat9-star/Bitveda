import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Wallet,
  X,
} from 'lucide-react';
import {
  calculateInrEstimate,
  formatInr,
  generateOrderId,
  MIN_USDT_AMOUNT,
  MAX_USDT_AMOUNT,
  type ValidationErrors,
} from '../utils/exchange';
import type {
  DepositSettings,
  PaymentOption,
  PayoutMethod,
  SellOrder,
  UserAccount,
} from '../types/bitveda';

interface SellOrderModalProps {
  open: boolean;
  initialAmount: string;
  initialOptionId: string;
  paymentOptions: PaymentOption[];
  depositSettings: DepositSettings;
  user: UserAccount | null;
  isAdmin: boolean;
  onClose: () => void;
  onOrderCreated: (order: SellOrder) => Promise<void> | void;
  onCompleteSaleAndCreditWallet: (order: SellOrder) => Promise<void> | void;
  onOpenWallet: () => void;
  onOpenAccount: () => void;
  onOpenAuth: () => void;
}

function DeterministicQrPattern() {
  const cells: Array<{ x: number; y: number }> = [];
  for (let row = 0; row < 11; row += 1) {
    for (let col = 0; col < 11; col += 1) {
      const inCorner =
        (row < 3 && col < 3) || (row < 3 && col > 7) || (row > 7 && col < 3);
      if (inCorner || (row * 7 + col * 13 + row * col) % 3 === 0) {
        cells.push({ x: col * 8 + 6, y: row * 8 + 6 });
      }
    }
  }
  return (
    <svg
      width="100"
      height="100"
      viewBox="0 0 100 100"
      className="shrink-0 rounded-xl border border-slate-200 bg-white p-1"
      aria-label="Demo deposit QR code pattern"
      role="img"
    >
      {cells.map((cell, idx) => (
        <rect key={idx} x={cell.x} y={cell.y} width="6" height="6" rx="1" fill="#0B1220" />
      ))}
    </svg>
  );
}

export function SellOrderModal({
  open,
  initialAmount,
  initialOptionId,
  paymentOptions,
  depositSettings,
  user,
  isAdmin,
  onClose,
  onOrderCreated,
  onCompleteSaleAndCreditWallet,
  onOpenWallet,
  onOpenAccount,
  onOpenAuth,
}: SellOrderModalProps) {
  const enabledOptions = paymentOptions.filter((o) => o.enabled);
  const availableOptions = enabledOptions.length > 0 ? enabledOptions : paymentOptions;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [usdtAmount, setUsdtAmount] = useState(initialAmount || '100');
  const [selectedOptionId, setSelectedOptionId] = useState(
    initialOptionId || availableOptions[0]?.id || ''
  );
  const [beneficiaryName, setBeneficiaryName] = useState(user?.fullName ?? '');
  const [txHash, setTxHash] = useState('');
  const [confirmedNetwork, setConfirmedNetwork] = useState(false);
  const [errors, setErrors] = useState<
    ValidationErrors<{
      usdtAmount: number;
      beneficiaryName: string;
      confirmedNetwork: boolean;
    }>
  >({});
  const [copied, setCopied] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<SellOrder | null>(null);
  const [creditedInModal, setCreditedInModal] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setUsdtAmount(initialAmount || '100');
      const fallbackId = availableOptions[0]?.id ?? '';
      const validInit = availableOptions.some((o) => o.id === initialOptionId)
        ? initialOptionId
        : fallbackId;
      setSelectedOptionId(validInit);
      setBeneficiaryName(user?.fullName ?? '');
      setTxHash('');
      setErrors({});
      setCopied(false);
      setCreatedOrder(null);
      setCreditedInModal(false);
    }
  }, [open, initialAmount, initialOptionId, user]);

  if (!open) return null;

  const activeOption =
    availableOptions.find((o) => o.id === selectedOptionId) ?? availableOptions[0];
  const payoutMethod: PayoutMethod = activeOption?.railType ?? 'bank';
  const rate = activeOption?.rate ?? 119;
  const feePercent = activeOption?.feePercent ?? 0;
  const numericAmount = Number(usdtAmount);
  const estimatedInr = calculateInrEstimate(numericAmount, rate, feePercent);

  const handleNextStep = (event: FormEvent) => {
    event.preventDefault();
    const min = depositSettings.minUsdt || MIN_USDT_AMOUNT;
    const max = depositSettings.maxUsdt || MAX_USDT_AMOUNT;
    const nextErrors: ValidationErrors<{
      usdtAmount: number;
      beneficiaryName: string;
      confirmedNetwork: boolean;
    }> = {};

    if (!Number.isFinite(numericAmount) || numericAmount < min) {
      nextErrors.usdtAmount = `Minimum conversion amount is ${min} USDT.`;
    } else if (numericAmount > max) {
      nextErrors.usdtAmount = `Maximum single order amount is ${max.toLocaleString('en-US')} USDT.`;
    }

    if (beneficiaryName.trim().length < 2) {
      nextErrors.beneficiaryName = 'Enter your name or trader reference.';
    }

    if (!confirmedNetwork) {
      nextErrors.confirmedNetwork = 'Please confirm that you will send USDT on the TRC20 network only.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setStep(2);
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(depositSettings.walletAddress);
    } catch {
      // Clipboard fallback ignored for sandboxed iframes
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmOrder = async () => {
    if (!user) {
      onClose();
      onOpenAuth();
      return;
    }
    const order: SellOrder = {
      id: generateOrderId(Date.now(), Math.round(numericAmount * 13 + 7)),
      userId: user.id,
      usdtAmount: numericAmount,
      rate,
      inrAmount: estimatedInr,
      payoutMethod,
      paymentOptionId: activeOption?.id,
      paymentOptionLabel: activeOption?.label,
      feePercent,
      beneficiaryName: beneficiaryName.trim(),
      accountIdentifier: 'Bitveda INR Wallet',
      network: depositSettings.networkLabel,
      depositAddress: depositSettings.walletAddress,
      txHash: txHash.trim() || undefined,
      creditedToWallet: false,
      status: 'Awaiting Deposit',
      createdAt: new Date().toISOString(),
    };
    await onOrderCreated(order);
    setCreatedOrder(order);
    setStep(3);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sell-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sell USDT modal"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1220]"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 text-xs font-semibold text-[#526075]">
          <span className={step === 1 ? 'text-[#0B52F5]' : 'text-[#059669]'}>
            1. Order Details
          </span>
          <span aria-hidden="true">/</span>
          <span
            className={
              step === 2 ? 'text-[#0B52F5]' : step > 2 ? 'text-[#059669]' : 'text-slate-400'
            }
          >
            2. {depositSettings.networkLabel} Deposit
          </span>
          <span aria-hidden="true">/</span>
          <span className={step === 3 ? 'text-[#0B52F5]' : 'text-slate-400'}>3. Wallet Credit</span>
        </div>

        <h2
          id="sell-modal-title"
          className="mt-2 font-display text-2xl font-extrabold text-[#0B1220]"
        >
          {step === 1 && 'Sell USDT to INR Wallet'}
          {step === 2 && `Deposit USDT (${depositSettings.networkLabel})`}
          {step === 3 && (creditedInModal ? 'Credited to INR Wallet' : 'Order Created')}
        </h2>

        {step === 1 && (
          <form onSubmit={handleNextStep} noValidate className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F4F8FF] p-4">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-[#526075] uppercase">
                  Rate ({activeOption?.label ?? 'INR'})
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0B52F5] tabular-nums">
                  ₹{rate.toFixed(2)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold tracking-wide text-[#526075] uppercase">
                  Est. Payout ({feePercent}% fee)
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0B1220] tabular-nums">
                  {formatInr(estimatedInr)}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="order-usdt" className="block text-xs font-semibold text-[#0B1220]">
                  USDT Amount
                </label>
                <input
                  id="order-usdt"
                  type="number"
                  min={depositSettings.minUsdt}
                  max={depositSettings.maxUsdt}
                  step="any"
                  value={usdtAmount}
                  onChange={(e) => setUsdtAmount(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 font-mono text-sm font-semibold text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                />
                {errors.usdtAmount && (
                  <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                    {errors.usdtAmount}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="order-rail" className="block text-xs font-semibold text-[#0B1220]">
                  Payment Option
                </label>
                <select
                  id="order-rail"
                  value={activeOption?.id ?? ''}
                  onChange={(e) => setSelectedOptionId(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-semibold text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                >
                  {availableOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label} — ₹{opt.rate.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeOption?.instructions && (
              <p className="text-xs leading-relaxed text-[#526075]">{activeOption.instructions}</p>
            )}

            <div>
              <label htmlFor="order-name" className="block text-xs font-semibold text-[#0B1220]">
                Account Holder / Trader Name
              </label>
              <input
                id="order-name"
                type="text"
                value={beneficiaryName}
                onChange={(e) => setBeneficiaryName(e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
              {errors.beneficiaryName && (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {errors.beneficiaryName}
                </p>
              )}
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-[#F4F8FF] p-3.5 text-xs leading-relaxed text-[#0B1220]">
              <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-[#0B52F5]" aria-hidden="true" />
              <p>
                Once your USDT sale completes, <strong>{formatInr(estimatedInr)}</strong> is
                credited directly to your <strong>Bitveda INR Wallet</strong>. From there, you can
                withdraw to any bank account or UPI ID anytime.
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs leading-relaxed text-[#526075]">
              <input
                type="checkbox"
                checked={confirmedNetwork}
                onChange={(e) => setConfirmedNetwork(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0B52F5]"
              />
              <span>
                I understand this preview uses the <strong>{depositSettings.networkLabel}</strong>{' '}
                network only and credits settled funds to my local INR Wallet.
              </span>
            </label>
            {errors.confirmedNetwork && (
              <p className="text-xs font-medium text-rose-600" role="alert">
                {errors.confirmedNetwork}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B52F5] text-sm font-semibold text-white shadow-cta transition-colors hover:bg-[#0842CC]"
            >
              <span>Continue to {depositSettings.networkLabel} Deposit</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}

        {step === 2 && (
          <div className="mt-5 space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <p>{depositSettings.receivingNote}</p>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row">
              <DeterministicQrPattern />
              <div className="w-full min-w-0">
                <p className="text-[11px] font-semibold tracking-wide text-[#059669] uppercase">
                  {depositSettings.receivingAccountName} · {depositSettings.networkLabel}
                </p>
                <p className="mt-1 font-mono text-xs break-all font-semibold text-[#0B1220]">
                  {depositSettings.walletAddress}
                </p>
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0B1220] transition-colors hover:border-[#0B52F5] hover:text-[#0B52F5]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#059669]" />
                      <span>Address Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="order-txhash" className="block text-xs font-semibold text-[#0B1220]">
                Transaction Hash (optional)
              </label>
              <input
                id="order-txhash"
                type="text"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                placeholder="Paste your transfer hash for faster admin review"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
              />
            </div>

            <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 px-4 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">Deposit Amount</dt>
                <dd className="font-mono font-bold text-[#0B1220] tabular-nums">
                  {numericAmount} USDT
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">Platform Fee</dt>
                <dd className="font-mono font-bold text-[#059669]">
                  {feePercent}% {feePercent === 0 ? '(Free)' : ''}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">Estimated INR Credit</dt>
                <dd className="font-mono font-bold text-[#0B52F5] tabular-nums">
                  {formatInr(estimatedInr)}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#526075]">Destination</dt>
                <dd className="font-mono text-xs font-semibold text-[#0B1220]">
                  Bitveda INR Wallet ({activeOption?.label})
                </dd>
              </div>
            </dl>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-[#0B1220] hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmOrder}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B52F5] text-sm font-semibold text-white shadow-cta hover:bg-[#0842CC]"
              >
                <span>Submit Deposit Request</span>
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && createdOrder && (
          <div className="mt-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-3 text-sm text-[#526075]">
              {creditedInModal
                ? `${formatInr(createdOrder.inrAmount)} has been credited to your Bitveda INR Wallet and is ready to withdraw to your bank or UPI.`
                : 'Your deposit request is queued for admin approval. Once settled, the INR amount is credited directly to your Bitveda INR Wallet.'}
            </p>
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left text-sm">
              <div className="flex justify-between py-1">
                <span className="text-[#526075]">Order Reference</span>
                <span className="font-mono font-bold text-[#0B1220]">{createdOrder.id}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#526075]">Status</span>
                <span
                  className={`font-semibold ${creditedInModal ? 'text-[#059669]' : 'text-[#0B52F5]'}`}
                >
                  {creditedInModal ? 'Settled · Credited to Wallet' : createdOrder.status}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#526075]">Conversion</span>
                <span className="font-mono font-semibold text-[#0B1220] tabular-nums">
                  {createdOrder.usdtAmount} USDT → {formatInr(createdOrder.inrAmount)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#526075]">Destination</span>
                <span className="font-semibold text-[#0B1220]">Bitveda INR Wallet</span>
              </div>
            </div>

            {!creditedInModal && isAdmin && (
              <button
                type="button"
                onClick={async () => {
                  await onCompleteSaleAndCreditWallet(createdOrder);
                  setCreditedInModal(true);
                }}
                className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#059669] text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <Wallet className="h-4 w-4" aria-hidden="true" />
                <span>Complete Sale &amp; Credit Wallet</span>
              </button>
            )}

            <div className="mt-3 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="h-11 flex-1 rounded-xl border border-slate-200 text-sm font-semibold text-[#0B1220] hover:bg-slate-50"
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (creditedInModal) {
                    onOpenWallet();
                  } else {
                    onOpenAccount();
                  }
                }}
                className="h-11 flex-1 rounded-xl bg-[#0B52F5] text-sm font-semibold text-white shadow-cta hover:bg-[#0842CC]"
              >
                {creditedInModal ? 'Open Wallet & Withdraw' : 'View Order History'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
