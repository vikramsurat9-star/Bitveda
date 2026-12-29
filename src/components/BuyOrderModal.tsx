import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  QrCode,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  buildUpiDeepLink,
  calculateUsdtFromInr,
  canPayBuyOrderWithWallet,
  formatInr,
  formatUsdt,
  generateBuyOrderId,
  generateWalletPaymentId,
  validateBuyOrderForm,
  type BuyOrderFormInput,
  type ValidationErrors,
} from '../utils/exchange';
import type {
  BuyOrder,
  BuyPaymentMethod,
  BuySettings,
  DepositSettings,
  UserAccount,
} from '../types/bitveda';

interface BuyOrderModalProps {
  open: boolean;
  initialInrAmount: string;
  buySettings: BuySettings;
  depositSettings: DepositSettings;
  user: UserAccount | null;
  walletBalance: number;
  onClose: () => void;
  onBuyOrderCreated: (order: BuyOrder) => Promise<void> | void;
  onBuyWithWallet: (order: BuyOrder, walletTxId: string) => Promise<void> | void;
  onOpenAccount: () => void;
  onOpenAuth: () => void;
}

export function BuyOrderModal({
  open,
  initialInrAmount,
  buySettings,
  depositSettings,
  user,
  walletBalance,
  onClose,
  onBuyOrderCreated,
  onBuyWithWallet,
  onOpenAccount,
  onOpenAuth,
}: BuyOrderModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [inrAmount, setInrAmount] = useState(initialInrAmount || '5000');
  const [buyerName, setBuyerName] = useState(user?.fullName ?? '');
  const [receivingWalletAddress, setReceivingWalletAddress] = useState('');
  const [confirmedNetwork, setConfirmedNetwork] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<BuyPaymentMethod>('upi');
  const [utrRef, setUtrRef] = useState('');
  const [errors, setErrors] = useState<ValidationErrors<BuyOrderFormInput>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [qrImageError, setQrImageError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<BuyOrder | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setInrAmount(initialInrAmount || '5000');
    setBuyerName(user?.fullName ?? '');
    setReceivingWalletAddress('');
    setConfirmedNetwork(false);
    setPaymentMethod('upi');
    setUtrRef('');
    setErrors({});
    setSubmitError(null);
    setCopiedUpi(false);
    setCopiedOrderId(false);
    setQrImageError(false);
    setSubmitting(false);
    setCreatedOrder(null);
  }, [open, initialInrAmount, user?.fullName]);

  useEffect(() => {
    setQrImageError(false);
  }, [buySettings.upiQrImageUrl]);

  if (!open) return null;

  const numericInr = Number(inrAmount);
  const roundedInr = Number.isFinite(numericInr) && numericInr > 0
    ? Math.round(numericInr * 100) / 100
    : 0;
  const usdtReceive = calculateUsdtFromInr(numericInr, buySettings.buyRate);
  const cleanUpiId = buySettings.upiId.trim();
  const cleanQrUrl = buySettings.upiQrImageUrl.trim();
  const showCustomQr = /^https:\/\/.+/i.test(cleanQrUrl) && !qrImageError;
  const hasWalletBalance = Boolean(user) && walletBalance > 0;
  const canPayWithWallet = Boolean(user) && canPayBuyOrderWithWallet(walletBalance, roundedInr);
  const walletShortfall = Math.max(0, Math.round((roundedInr - walletBalance) * 100) / 100);
  const remainingWalletAfter = Math.max(0, Math.round((walletBalance - roundedInr) * 100) / 100);
  const upiDeepLink = buildUpiDeepLink(
    cleanUpiId,
    buySettings.upiPayeeName,
    Number.isFinite(numericInr) && numericInr > 0 ? numericInr : undefined,
    `Bitveda Buy ${formatUsdt(usdtReceive)} USDT`
  );

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(cleanUpiId);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleCopyOrderId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
    setCopiedOrderId(true);
    window.setTimeout(() => setCopiedOrderId(false), 2000);
  };

  const handleStep1Submit = (event: FormEvent) => {
    event.preventDefault();
    const validation = validateBuyOrderForm({
      inrAmount: numericInr,
      minInr: buySettings.minBuyInr,
      maxInr: buySettings.maxBuyInr,
      buyerName,
      receivingWalletAddress,
      confirmedNetwork,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSubmitError(null);
    const eligible = Boolean(user) && canPayBuyOrderWithWallet(walletBalance, numericInr);
    setPaymentMethod(eligible ? 'wallet' : 'upi');
    setStep(2);
  };

  const handleSubmitBuyOrder = async () => {
    if (!user) {
      onClose();
      onOpenAuth();
      return;
    }
    setSubmitError(null);

    if (paymentMethod === 'wallet' && !canPayWithWallet) {
      setSubmitError(
        `Insufficient wallet balance. Add ${formatInr(walletShortfall)} more or pay via UPI.`
      );
      return;
    }

    setSubmitting(true);
    const now = Date.now();
    const seed = Math.round(roundedInr) % 997;

    if (paymentMethod === 'wallet') {
      const walletTxId = generateWalletPaymentId(now, seed + 17);
      const order: BuyOrder = {
        id: generateBuyOrderId(now, seed),
        userId: user.id,
        buyerName: buyerName.trim(),
        inrAmount: roundedInr,
        buyRate: buySettings.buyRate,
        usdtAmount: usdtReceive,
        network: depositSettings.networkLabel,
        receivingWalletAddress: receivingWalletAddress.trim(),
        upiId: 'WALLET',
        paymentMethod: 'wallet',
        walletTxId,
        utrRef: walletTxId,
        status: 'Awaiting Verification',
        createdAt: new Date(now).toISOString(),
      };
      try {
        await onBuyWithWallet(order, walletTxId);
        setCreatedOrder(order);
        setStep(3);
      } catch {
        setSubmitError('Unable to process wallet payment right now. Please try again.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const order: BuyOrder = {
      id: generateBuyOrderId(now, seed),
      userId: user.id,
      buyerName: buyerName.trim(),
      inrAmount: roundedInr,
      buyRate: buySettings.buyRate,
      usdtAmount: usdtReceive,
      network: depositSettings.networkLabel,
      receivingWalletAddress: receivingWalletAddress.trim(),
      upiId: cleanUpiId,
      paymentMethod: 'upi',
      utrRef: utrRef.trim() || undefined,
      status: 'Awaiting Verification',
      createdAt: new Date(now).toISOString(),
    };
    try {
      await onBuyOrderCreated(order);
      setCreatedOrder(order);
      setStep(3);
    } catch {
      setSubmitError('Unable to submit buy request right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="buy-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close buy USDT dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1220]"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {/* Header & Step Progress */}
        <p className="text-[11px] font-semibold tracking-[0.06em] text-[#059669] uppercase">
          Buy USDT · Step {step} of 3
        </p>
        <h2
          id="buy-modal-title"
          className="mt-1 pr-10 font-display text-2xl font-extrabold text-[#0B1220]"
        >
          {step === 1 && 'Enter Buy Order Details'}
          {step === 2 && 'Choose Payment Method'}
          {step === 3 && 'Buy Request Submitted'}
        </h2>

        <div className="mt-4 flex gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((dot) => (
            <span
              key={dot}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                step >= dot ? 'bg-[#059669]' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {/* STEP 1: Buyer Details & Receiving Wallet */}
        {step === 1 && (
          <form onSubmit={handleStep1Submit} noValidate className="mt-6 space-y-4">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
              <div className="flex items-center justify-between gap-2 text-xs text-[#526075]">
                <span>Live Buy Rate</span>
                <span className="font-mono font-bold text-[#059669] tabular-nums">
                  ₹{buySettings.buyRate.toFixed(2)} / USDT
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-xs text-[#526075]">You Receive</span>
                <span className="font-mono text-xl font-extrabold text-[#0B1220] tabular-nums">
                  {formatUsdt(usdtReceive)} USDT
                </span>
              </div>
              {hasWalletBalance && (
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-emerald-200/70 pt-2.5 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#0B52F5]">
                    <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Wallet Balance: {formatInr(walletBalance)}</span>
                  </span>
                  <span
                    className={`font-semibold ${
                      canPayWithWallet ? 'text-[#059669]' : 'text-[#526075]'
                    }`}
                  >
                    {canPayWithWallet ? 'Eligible to pay' : `Need ${formatInr(walletShortfall)} more`}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="buy-inr-amount" className="block text-xs font-semibold text-[#0B1220]">
                Amount to Pay (INR)
              </label>
              <input
                id="buy-inr-amount"
                type="number"
                min={buySettings.minBuyInr}
                max={buySettings.maxBuyInr}
                step="any"
                inputMode="decimal"
                value={inrAmount}
                onChange={(e) => setInrAmount(e.target.value)}
                placeholder="5000"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm font-bold text-[#0B1220] tabular-nums outline-none focus:border-[#059669] focus:bg-white focus:ring-3 focus:ring-[#059669]/10"
              />
              <p className="mt-1 text-[11px] text-[#526075]">
                Limits: {formatInr(buySettings.minBuyInr)} – {formatInr(buySettings.maxBuyInr)}
              </p>
              {errors.inrAmount && (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {errors.inrAmount}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="buy-buyer-name" className="block text-xs font-semibold text-[#0B1220]">
                Full Name (Payer Name)
              </label>
              <input
                id="buy-buyer-name"
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Enter name matching your UPI or Bitveda account"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-[#0B1220] outline-none focus:border-[#059669] focus:bg-white focus:ring-3 focus:ring-[#059669]/10"
              />
              {errors.buyerName && (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {errors.buyerName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="buy-wallet-addr" className="block text-xs font-semibold text-[#0B1220]">
                Receiving USDT Wallet Address ({depositSettings.networkLabel})
              </label>
              <input
                id="buy-wallet-addr"
                type="text"
                value={receivingWalletAddress}
                onChange={(e) => setReceivingWalletAddress(e.target.value)}
                placeholder={`Enter your ${depositSettings.networkLabel} USDT address`}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-xs text-[#0B1220] outline-none focus:border-[#059669] focus:bg-white focus:ring-3 focus:ring-[#059669]/10"
              />
              {errors.receivingWalletAddress && (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {errors.receivingWalletAddress}
                </p>
              )}
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#526075]">
                <input
                  type="checkbox"
                  checked={confirmedNetwork}
                  onChange={(e) => setConfirmedNetwork(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#059669]"
                />
                <span>
                  I confirm that my receiving wallet supports USDT on the{' '}
                  <strong className="text-[#0B1220]">{depositSettings.networkLabel}</strong> network.
                </span>
              </label>
              {errors.confirmedNetwork && (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {errors.confirmedNetwork}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <span>Continue to Payment</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}

        {/* STEP 2: Payment Method (Wallet Balance vs UPI / QR) */}
        {step === 2 && (
          <div className="mt-4 space-y-3.5">
            {/* Payment Method Selector */}
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Payment method">
              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === 'upi'}
                onClick={() => {
                  setPaymentMethod('upi');
                  setSubmitError(null);
                }}
                className={`rounded-2xl border p-3 text-left transition-colors ${
                  paymentMethod === 'upi'
                    ? 'border-[#059669] bg-emerald-50/60 ring-2 ring-[#059669]/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <QrCode
                    className={`h-4 w-4 shrink-0 ${
                      paymentMethod === 'upi' ? 'text-[#059669]' : 'text-[#526075]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-[#0B1220]">UPI / QR Code</span>
                </div>
                <p className="mt-1 text-[11px] text-[#526075]">Scan QR or copy UPI ID</p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === 'wallet'}
                data-testid="buy-method-wallet"
                onClick={() => {
                  setPaymentMethod('wallet');
                  setSubmitError(null);
                }}
                className={`rounded-2xl border p-3 text-left transition-colors ${
                  paymentMethod === 'wallet'
                    ? 'border-[#0B52F5] bg-[#EEF4FF] ring-2 ring-[#0B52F5]/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Wallet
                    className={`h-4 w-4 shrink-0 ${
                      paymentMethod === 'wallet' ? 'text-[#0B52F5]' : 'text-[#526075]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-[#0B1220]">Wallet Balance</span>
                </div>
                <p
                  className={`mt-1 text-[11px] font-semibold ${
                    user ? 'font-mono tabular-nums' : ''
                  } ${canPayWithWallet ? 'text-[#059669]' : 'text-[#526075]'}`}
                >
                  {user ? formatInr(walletBalance) : 'Sign in to check'}
                </p>
              </button>
            </div>

            {paymentMethod === 'wallet' ? (
              <div className="space-y-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B52F5]">
                        <Wallet className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#0B1220]">Pay with INR Wallet</p>
                        <p className="text-[11px] text-[#526075]">
                          No UPI transfer or UTR needed
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-[#0B1220] tabular-nums">
                      {formatInr(roundedInr)}
                    </span>
                  </div>

                  <dl className="mt-3.5 divide-y divide-slate-200/70 rounded-xl border border-slate-200 bg-white px-3.5 text-xs">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#526075]">Available Wallet Balance</dt>
                      <dd className="font-mono font-semibold text-[#0B1220] tabular-nums">
                        {formatInr(walletBalance)}
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#526075]">Order Amount (Debit)</dt>
                      <dd className="font-mono font-semibold text-rose-600 tabular-nums">
                        -{formatInr(roundedInr)}
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#526075]">Remaining Balance</dt>
                      <dd className="font-mono font-bold text-[#0B1220] tabular-nums">
                        {canPayWithWallet ? formatInr(remainingWalletAfter) : '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#526075]">You Receive</dt>
                      <dd className="font-mono font-bold text-[#059669] tabular-nums">
                        {formatUsdt(usdtReceive)} USDT ({depositSettings.networkLabel})
                      </dd>
                    </div>
                  </dl>
                </div>

                {!user ? (
                  <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-[11px] text-[#0B52F5]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Sign in with Google to check your INR Wallet balance and pay directly from
                      your wallet.
                    </span>
                  </div>
                ) : !canPayWithWallet ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                    <p className="font-semibold">
                      Insufficient wallet balance ({formatInr(walletBalance)} available).
                    </p>
                    <p className="mt-0.5">
                      You need {formatInr(walletShortfall)} more to cover this order. Switch to{' '}
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('upi')}
                        className="font-semibold text-[#0B52F5] underline"
                      >
                        UPI / QR Code
                      </button>{' '}
                      to complete this purchase.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 rounded-xl bg-blue-50/70 p-2.5 text-[11px] text-[#0B52F5]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      The amount is deducted from your INR Wallet immediately. If admin rejects the
                      order, it is automatically refunded to your wallet.
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 text-center">
                  <div className="mx-auto inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs">
                    {showCustomQr ? (
                      <img
                        src={cleanQrUrl}
                        alt={`UPI QR code for ${buySettings.upiPayeeName}`}
                        onError={() => setQrImageError(true)}
                        className="h-36 w-36 object-contain"
                      />
                    ) : (
                      <QRCodeSVG
                        value={upiDeepLink}
                        size={144}
                        level="M"
                        includeMargin={false}
                        aria-label={`UPI payment QR code for ${cleanUpiId}`}
                      />
                    )}
                  </div>

                  <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0B1220]">
                    <QrCode className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                    <span>Scan with PhonePe, GPay, Paytm, or BHIM</span>
                  </p>

                  <p className="mt-0.5 font-mono text-xl font-extrabold text-[#0B1220] tabular-nums">
                    {formatInr(roundedInr)}
                  </p>
                  <p className="text-xs text-[#526075]">
                    to receive{' '}
                    <strong className="font-mono text-[#059669] tabular-nums">
                      {formatUsdt(usdtReceive)} USDT
                    </strong>{' '}
                    ({depositSettings.networkLabel})
                  </p>
                </div>

                {/* UPI ID Copy Box */}
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
                        UPI ID · {buySettings.upiPayeeName}
                      </p>
                      <p
                        data-testid="buy-modal-upi-id"
                        className="mt-0.5 truncate font-mono text-sm font-bold text-[#0B1220]"
                      >
                        {cleanUpiId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-[#EEF4FF] px-3 text-xs font-semibold text-[#0B52F5] transition-colors hover:bg-blue-100"
                    >
                      {copiedUpi ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  {buySettings.upiNote && (
                    <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-relaxed text-[#526075]">
                      {buySettings.upiNote}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="buy-utr-ref" className="block text-xs font-semibold text-[#0B1220]">
                    UTR / UPI Reference Number (Optional now, faster verification)
                  </label>
                  <input
                    id="buy-utr-ref"
                    type="text"
                    value={utrRef}
                    onChange={(e) => setUtrRef(e.target.value)}
                    placeholder="e.g. 432198765432"
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm text-[#0B1220] outline-none focus:border-[#059669] focus:bg-white focus:ring-3 focus:ring-[#059669]/10"
                  />
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-blue-50/70 p-2.5 text-[11px] text-[#0B52F5]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {user
                      ? 'After paying via UPI, submit your request below. Admin verifies the payment and releases USDT to your wallet.'
                      : 'You will be prompted to sign in with Google when submitting so we can track your buy order.'}
                  </span>
                </div>
              </>
            )}

            {submitError && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700" role="alert">
                {submitError}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-[#526075] hover:bg-slate-50 hover:text-[#0B1220]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={submitting || (Boolean(user) && paymentMethod === 'wallet' && !canPayWithWallet)}
                onClick={handleSubmitBuyOrder}
                className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
                  paymentMethod === 'wallet'
                    ? 'bg-[#0B52F5] hover:bg-[#0842CC]'
                    : 'bg-[#059669] hover:bg-emerald-700'
                }`}
              >
                {paymentMethod === 'wallet' && user && <Wallet className="h-4 w-4" aria-hidden="true" />}
                <span>
                  {!user
                    ? 'Sign In & Continue'
                    : submitting
                      ? 'Processing...'
                      : paymentMethod === 'wallet'
                        ? `Pay ${formatInr(roundedInr)} from Wallet`
                        : 'Submit Buy Request'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Confirmation */}
        {step === 3 && createdOrder && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </div>
              <p className="mt-3 text-xs font-semibold text-[#059669]">
                Status: {createdOrder.status}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="font-mono text-lg font-extrabold text-[#0B1220]">
                  {createdOrder.id}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyOrderId(createdOrder.id)}
                  aria-label="Copy buy order ID"
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 px-2 text-[11px] font-semibold text-[#526075] hover:bg-slate-50"
                >
                  {copiedOrderId ? <Check className="h-3 w-3 text-[#059669]" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedOrderId ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#526075]">
                {createdOrder.paymentMethod === 'wallet'
                  ? 'Amount reserved from your INR Wallet. Once verified, USDT will be transferred to your wallet.'
                  : 'Once our desk confirms your UPI payment, USDT will be transferred to your wallet.'}
              </p>
            </div>

            <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4 text-xs">
              <div className="flex justify-between py-3">
                <dt className="text-[#526075]">Payment Method</dt>
                <dd className="font-semibold text-[#0B1220]">
                  {createdOrder.paymentMethod === 'wallet' ? 'Bitveda INR Wallet' : `UPI (${createdOrder.upiId})`}
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-[#526075]">INR Paid</dt>
                <dd className="font-mono font-bold text-[#0B1220] tabular-nums">
                  {formatInr(createdOrder.inrAmount)}
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-[#526075]">Quoted Buy Rate</dt>
                <dd className="font-mono font-semibold text-[#0B1220] tabular-nums">
                  ₹{createdOrder.buyRate.toFixed(2)} / USDT
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-[#526075]">USDT to Receive</dt>
                <dd className="font-mono font-bold text-[#059669] tabular-nums">
                  {formatUsdt(createdOrder.usdtAmount)} USDT ({createdOrder.network})
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="shrink-0 text-[#526075]">Receiving Wallet</dt>
                <dd className="break-all text-right font-mono font-semibold text-[#0B1220]">
                  {createdOrder.receivingWalletAddress}
                </dd>
              </div>
              {createdOrder.paymentMethod === 'wallet' && createdOrder.walletTxId ? (
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-[#526075]">Wallet Ref</dt>
                  <dd className="font-mono font-semibold text-[#0B1220]">{createdOrder.walletTxId}</dd>
                </div>
              ) : (
                createdOrder.utrRef && (
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-[#526075]">UTR Reference</dt>
                    <dd className="font-mono font-semibold text-[#0B1220]">{createdOrder.utrRef}</dd>
                  </div>
                )
              )}
            </dl>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 text-sm font-semibold text-[#0B1220] hover:bg-slate-50"
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccount();
                }}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#0B52F5] text-sm font-semibold text-white hover:bg-[#0842CC]"
              >
                View Order History
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
