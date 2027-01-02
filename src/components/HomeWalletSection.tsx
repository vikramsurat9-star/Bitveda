import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Eye,
  EyeOff,
  LogIn,
  ScanLine,
  Wallet,
} from 'lucide-react';
import {
  calculateWalletBalance,
  DEFAULT_SITE_SETTINGS,
  formatInr,
  isLightHexColor,
  normalizeHexColor,
} from '../utils/exchange';
import { TiltCard3D } from './TiltCard3D';
import type { UserAccount, WalletTransaction } from '../types/bitveda';

interface HomeWalletSectionProps {
  user: UserAccount | null;
  transactions: WalletTransaction[];
  walletBgColor?: string;
  onOpenWallet: () => void;
  onOpenScanPay: () => void;
  onOpenBuy: () => void;
  onOpenSell: () => void;
  onOpenAuth: () => void;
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

function txStatusLabel(status: WalletTransaction['status']): string {
  return status === 'Rejected' ? 'Refunded' : status;
}

function txStatusColor(status: WalletTransaction['status'], isLight: boolean): string {
  if (status === 'Credited' || status === 'Paid') {
    return isLight ? 'text-emerald-700' : 'text-emerald-300';
  }
  if (status === 'Processing') {
    return isLight ? 'text-amber-700' : 'text-amber-300';
  }
  if (status === 'Rejected') {
    return isLight ? 'text-rose-700' : 'text-rose-300';
  }
  return isLight ? 'text-blue-700' : 'text-blue-300';
}

export function HomeWalletSection({
  user,
  transactions,
  walletBgColor,
  onOpenWallet,
  onOpenScanPay,
  onOpenBuy,
  onOpenSell,
  onOpenAuth,
}: HomeWalletSectionProps) {
  const [hidden, setHidden] = useState(false);
  const balance = calculateWalletBalance(transactions);
  const recentTxs = transactions.slice(0, 3);

  const safeBg = normalizeHexColor(
    walletBgColor ?? DEFAULT_SITE_SETTINGS.walletBgColor,
    DEFAULT_SITE_SETTINGS.walletBgColor
  );
  const isLight = isLightHexColor(safeBg);

  const mask = (value: number) => (hidden ? '₹•••••' : formatInr(value));

  const headingText = isLight ? 'text-[#0B1220]' : 'text-white';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-300';
  const dividerBorder = isLight ? 'border-slate-900/10' : 'border-white/10';
  const divideList = isLight ? 'divide-slate-900/10' : 'divide-white/10';
  const iconBox = isLight
    ? 'bg-slate-900/8 text-[#0B52F5]'
    : 'bg-white/10 text-blue-200';
  const secondaryBtn = isLight
    ? 'border-slate-900/15 bg-slate-900/5 text-[#0B1220] hover:bg-slate-900/10 focus-visible:ring-slate-400'
    : 'border-white/20 bg-white/5 text-white hover:bg-white/10 focus-visible:ring-white/60';
  const eyeBtn = isLight
    ? 'text-slate-600 hover:bg-slate-900/10 hover:text-[#0B1220] focus-visible:ring-slate-400'
    : 'text-slate-300 hover:bg-white/10 hover:text-white focus-visible:ring-white/60';
  const viewAllLink = isLight
    ? 'text-[#0B52F5] hover:underline'
    : 'text-blue-300 hover:text-white';
  const pendingValue = isLight ? 'text-amber-700' : 'text-amber-300';
  const creditedValue = isLight ? 'text-emerald-700' : 'text-emerald-300';
  const withdrawnValue = isLight ? 'text-slate-900' : 'text-slate-100';

  if (!user) {
    return (
      <section
        aria-label="INR Wallet"
        className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6 sm:py-4 lg:px-8"
      >
        <TiltCard3D maxTilt={2.2} glareOpacity={isLight ? 0.18 : 0.12} className="rounded-2xl">
          <div
            data-testid="home-wallet-card"
            style={{ backgroundColor: safeBg }}
            className={`rounded-2xl px-5 py-4 sm:px-7 sm:py-4.5 ${
              isLight
                ? 'bv-3d-wallet-sheen-light border border-slate-200/80'
                : 'bv-3d-wallet-sheen border border-white/10'
            } ${headingText}`}
          >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBox}`}
              >
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className={`text-xs font-medium ${mutedText}`}>
                  INR Wallet · Bank &amp; UPI Payouts
                </p>
                <p className={`mt-0.5 font-display text-lg font-bold tracking-tight sm:text-xl ${headingText}`}>
                  Sign in to access your live wallet balance
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2.5">
              <button
                type="button"
                onClick={onOpenScanPay}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
              >
                <ScanLine className="h-4 w-4" aria-hidden="true" />
                <span>Scan &amp; Pay</span>
              </button>
              <button
                type="button"
                onClick={onOpenBuy}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#059669] px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                <span>Buy USDT</span>
              </button>
              <button
                type="button"
                onClick={onOpenSell}
                className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 ${secondaryBtn}`}
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                <span>Sell USDT</span>
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 ${secondaryBtn}`}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            </div>
          </div>
          </div>
        </TiltCard3D>
      </section>
    );
  }

  return (
      <section
        aria-label="Your INR Wallet"
        className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6 sm:py-4 lg:px-8"
      >
        <TiltCard3D maxTilt={2.2} glareOpacity={isLight ? 0.18 : 0.12} className="rounded-2xl">
          <div
            data-testid="home-wallet-card"
            style={{ backgroundColor: safeBg }}
            className={`rounded-2xl px-5 py-5 sm:px-7 sm:py-6 ${
              isLight
                ? 'bv-3d-wallet-sheen-light border border-slate-200/80'
                : 'bv-3d-wallet-sheen border border-white/10'
            } ${headingText}`}
          >
        {/* Top Row: Balance + Quick Actions */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBox}`}
            >
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className={`flex items-center gap-2 text-xs font-medium ${mutedText}`}>
                <span>INR Wallet</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{user.fullName}</span>
                <button
                  type="button"
                  onClick={() => setHidden((prev) => !prev)}
                  aria-label={hidden ? 'Show wallet balance' : 'Hide wallet balance'}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 ${eyeBtn}`}
                >
                  {hidden ? (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
              <p
                data-testid="home-wallet-balance"
                className={`mt-1 font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${headingText}`}
              >
                {mask(balance.availableInr)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            <button
              type="button"
              onClick={onOpenScanPay}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
            >
              <ScanLine className="h-4 w-4" aria-hidden="true" />
              <span>Scan &amp; Pay</span>
            </button>
            <button
              type="button"
              onClick={onOpenBuy}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#059669] px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              <span>Buy USDT</span>
            </button>
            <button
              type="button"
              onClick={onOpenSell}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 ${secondaryBtn}`}
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span>Sell USDT</span>
            </button>
            <button
              type="button"
              onClick={onOpenWallet}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 ${secondaryBtn}`}
            >
              <span>History</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className={`mt-5 grid grid-cols-3 gap-4 border-t pt-4 sm:gap-6 ${dividerBorder}`}>
          <div>
            <p className={`text-xs ${mutedText}`}>Pending Withdrawals</p>
            <p className={`mt-0.5 font-mono text-sm font-semibold tabular-nums sm:text-base ${pendingValue}`}>
              {mask(balance.pendingWithdrawalInr)}
            </p>
          </div>
          <div>
            <p className={`text-xs ${mutedText}`}>Total Credited</p>
            <p className={`mt-0.5 font-mono text-sm font-semibold tabular-nums sm:text-base ${creditedValue}`}>
              {mask(balance.totalCreditedInr)}
            </p>
          </div>
          <div>
            <p className={`text-xs ${mutedText}`}>Total Withdrawn</p>
            <p className={`mt-0.5 font-mono text-sm font-semibold tabular-nums sm:text-base ${withdrawnValue}`}>
              {mask(balance.totalWithdrawnInr)}
            </p>
          </div>
        </div>

        {/* Recent Wallet Activity */}
        <div className={`mt-4 border-t pt-4 ${dividerBorder}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className={`text-xs font-semibold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
              Recent Activity ({transactions.length})
            </h2>
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={onOpenWallet}
                className={`whitespace-nowrap text-xs font-semibold transition-colors ${viewAllLink}`}
              >
                View all
              </button>
            )}
          </div>

          {recentTxs.length === 0 ? (
            <p className={`mt-2 text-xs ${mutedText}`}>
              No wallet transactions yet. Complete a USDT sell order to credit INR to your wallet.
            </p>
          ) : (
            <ul className={`mt-2 divide-y ${divideList}`}>
              {recentTxs.map((tx) => {
                const isCredit = tx.type === 'credit';
                return (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className={`truncate font-semibold ${headingText}`}>{tx.description}</p>
                      <p className={`mt-0.5 font-mono text-[11px] ${mutedText}`}>
                        {tx.id} · {formatShortDate(tx.createdAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`font-mono font-semibold tabular-nums ${
                          isCredit
                            ? creditedValue
                            : tx.status === 'Rejected'
                              ? isLight
                                ? 'text-slate-500 line-through'
                                : 'text-slate-400 line-through'
                              : headingText
                        }`}
                      >
                        {hidden ? '₹••••' : `${isCredit ? '+' : '-'}${formatInr(tx.amountInr)}`}
                      </p>
                      <p className={`mt-0.5 text-[11px] font-medium ${txStatusColor(tx.status, isLight)}`}>
                        {txStatusLabel(tx.status)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        </div>
        </TiltCard3D>
      </section>
    );
}
