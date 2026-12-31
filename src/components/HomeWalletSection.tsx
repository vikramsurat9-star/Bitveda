import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Eye,
  EyeOff,
  Wallet,
} from 'lucide-react';
import { calculateWalletBalance, formatInr } from '../utils/exchange';
import type { UserAccount, WalletTransaction } from '../types/bitveda';

interface HomeWalletSectionProps {
  user: UserAccount;
  transactions: WalletTransaction[];
  onOpenWallet: () => void;
  onOpenBuy: () => void;
  onOpenSell: () => void;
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

function txStatusColor(status: WalletTransaction['status']): string {
  if (status === 'Credited' || status === 'Paid') return 'text-emerald-300';
  if (status === 'Processing') return 'text-amber-300';
  if (status === 'Rejected') return 'text-rose-300';
  return 'text-blue-300';
}

export function HomeWalletSection({
  user,
  transactions,
  onOpenWallet,
  onOpenBuy,
  onOpenSell,
}: HomeWalletSectionProps) {
  const [hidden, setHidden] = useState(false);
  const balance = calculateWalletBalance(transactions);
  const recentTxs = transactions.slice(0, 3);

  const mask = (value: number) => (hidden ? '₹•••••' : formatInr(value));

  return (
    <section
      aria-label="Your INR Wallet"
      className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8"
    >
      <div className="rounded-2xl bg-[#081024] px-5 py-5 text-white shadow-card-soft sm:px-7 sm:py-6">
        {/* Top Row: Balance + Quick Actions */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-200">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <span>INR Wallet</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{user.fullName}</span>
                <button
                  type="button"
                  onClick={() => setHidden((prev) => !prev)}
                  aria-label={hidden ? 'Show wallet balance' : 'Hide wallet balance'}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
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
                className="mt-1 font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl"
              >
                {mask(balance.availableInr)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span>Sell USDT</span>
            </button>
            <button
              type="button"
              onClick={onOpenWallet}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/20 bg-white/5 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <span>Withdraw & History</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="mt-5 grid grid-cols-3 gap-4 border-t border-white/10 pt-4 sm:gap-6">
          <div>
            <p className="text-xs text-slate-300">Pending Withdrawals</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-amber-300 tabular-nums sm:text-base">
              {mask(balance.pendingWithdrawalInr)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Total Credited</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-300 tabular-nums sm:text-base">
              {mask(balance.totalCreditedInr)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Total Withdrawn</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-100 tabular-nums sm:text-base">
              {mask(balance.totalWithdrawnInr)}
            </p>
          </div>
        </div>

        {/* Recent Wallet Activity */}
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-slate-200">
              Recent Activity ({transactions.length})
            </h2>
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={onOpenWallet}
                className="text-xs font-semibold text-blue-300 transition-colors hover:text-white whitespace-nowrap"
              >
                View all
              </button>
            )}
          </div>

          {recentTxs.length === 0 ? (
            <p className="mt-2 text-xs text-slate-300">
              No wallet transactions yet. Complete a USDT sell order to credit INR to your wallet.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-white/10">
              {recentTxs.map((tx) => {
                const isCredit = tx.type === 'credit';
                return (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{tx.description}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-300">
                        {tx.id} · {formatShortDate(tx.createdAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`font-mono font-semibold tabular-nums ${
                          isCredit
                            ? 'text-emerald-300'
                            : tx.status === 'Rejected'
                              ? 'text-slate-400 line-through'
                              : 'text-white'
                        }`}
                      >
                        {hidden ? '₹••••' : `${isCredit ? '+' : '-'}${formatInr(tx.amountInr)}`}
                      </p>
                      <p className={`mt-0.5 text-[11px] font-medium ${txStatusColor(tx.status)}`}>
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
    </section>
  );
}
