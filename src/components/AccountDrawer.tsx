import { useState } from 'react';
import { Check, Copy, LogOut, MailWarning, Trash2, Wallet, X } from 'lucide-react';
import { formatInr, formatUsdt } from '../utils/exchange';
import type { BuyOrder, SellOrder, UserAccount } from '../types/bitveda';

interface AccountDrawerProps {
  open: boolean;
  user: UserAccount | null;
  emailVerified?: boolean;
  isAdmin: boolean;
  orders: SellOrder[];
  buyOrders: BuyOrder[];
  walletBalance: number;
  onClose: () => void;
  onOpenWallet: () => void;
  onSignOut: () => void;
  onResendVerification?: () => void;
  onRefreshVerification?: () => void;
  onAdvanceOrderStatus: (orderId: string) => void;
  onDeleteOrder: (orderId: string) => void;
  onStartOrder: () => void;
  onStartBuyOrder: () => void;
}

export function AccountDrawer({
  open,
  user,
  emailVerified = true,
  isAdmin,
  orders,
  buyOrders,
  walletBalance,
  onClose,
  onOpenWallet,
  onSignOut,
  onResendVerification,
  onRefreshVerification,
  onAdvanceOrderStatus,
  onDeleteOrder,
  onStartOrder,
  onStartBuyOrder,
}: AccountDrawerProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [orderTab, setOrderTab] = useState<'sell' | 'buy'>('sell');

  if (!open || !user) return null;

  const referralLink = `https://bitveda.app/ref/${user.referralCode}`;

  const handleCopyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#081024]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-drawer-title"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="account-drawer-title" className="font-display text-lg font-extrabold text-[#0B1220]">
              {user.fullName}
            </h2>
            <p className="text-xs text-[#526075]">
              {user.mobile ? `+91 ${user.mobile} · ` : ''}
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#0B1220]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {!emailVerified && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <div className="flex items-start gap-2.5">
                <MailWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-bold">Verify your email address</p>
                  <p className="mt-1 leading-relaxed text-amber-900/80">
                    Click the verification link sent to <strong>{user.email}</strong> to unlock
                    orders, wallet withdrawals, and support chat.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {onRefreshVerification && (
                      <button
                        type="button"
                        onClick={onRefreshVerification}
                        className="inline-flex h-8 items-center rounded-lg bg-amber-600 px-3 text-[11px] font-semibold text-white hover:bg-amber-700"
                      >
                        I&apos;ve Verified
                      </button>
                    )}
                    {onResendVerification && (
                      <button
                        type="button"
                        onClick={onResendVerification}
                        className="inline-flex h-8 items-center rounded-lg border border-amber-300 bg-white px-3 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        Resend Link
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* INR Wallet Summary */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F4F8FF] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0B52F5] shadow-xs">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-[#526075] uppercase">
                  INR Wallet Balance
                </p>
                <p className="font-mono text-lg font-extrabold text-[#0B1220] tabular-nums">
                  {formatInr(walletBalance)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWallet();
              }}
              className="inline-flex h-9 shrink-0 items-center rounded-xl bg-[#0B52F5] px-3.5 text-xs font-semibold text-white hover:bg-[#0842CC]"
            >
              Open Wallet
            </button>
          </div>

          {/* Referral Link Card */}
          <div className="rounded-2xl bg-[#081024] p-5 text-white">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-blue-300 uppercase">
              Your Referral Link
            </p>
            <p className="mt-1.5 font-mono text-xs break-all text-slate-200">{referralLink}</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-slate-400">
                Code: <strong className="text-white">{user.referralCode}</strong>
              </span>
              <button
                type="button"
                onClick={handleCopyReferral}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0B52F5] px-3 text-xs font-semibold text-white hover:bg-[#0842CC]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Orders Switcher */}
          <div>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setOrderTab('sell')}
                className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                  orderTab === 'sell'
                    ? 'bg-white text-[#0B1220] shadow-xs'
                    : 'text-[#526075] hover:text-[#0B1220]'
                }`}
              >
                Sell Orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setOrderTab('buy')}
                className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                  orderTab === 'buy'
                    ? 'bg-white text-[#059669] shadow-xs'
                    : 'text-[#526075] hover:text-[#0B1220]'
                }`}
              >
                Buy Orders ({buyOrders.length})
              </button>
            </div>

            {orderTab === 'sell' ? (
              <>
                <div className="mt-4 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#0B1220]">
                    USDT-to-INR Sell Orders
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartOrder();
                    }}
                    className="text-xs font-semibold text-[#0B52F5] hover:underline"
                  >
                    New Sell
                  </button>
                </div>

                {orders.length === 0 ? (
                  <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
                    <p className="text-sm font-semibold text-[#0B1220]">No sell orders yet</p>
                    <p className="mt-1 text-xs text-[#526075]">
                      Place a USDT-to-INR conversion estimate to track it here.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartOrder();
                      }}
                      className="mt-4 inline-flex h-9 items-center rounded-full bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC]"
                    >
                      Sell USDT
                    </button>
                  </div>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {orders.map((order) => (
                      <li
                        key={order.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#0B1220]">{order.id}</span>
                          <span
                            className={`text-xs font-semibold ${
                              order.status === 'Settled'
                                ? 'text-[#059669]'
                                : order.status === 'Confirming'
                                  ? 'text-amber-600'
                                  : order.status === 'Rejected'
                                    ? 'text-rose-600'
                                    : 'text-[#0B52F5]'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-sm font-bold text-[#0B1220] tabular-nums">
                          {order.usdtAmount} USDT → {formatInr(order.inrAmount)}
                        </p>
                        <p className="mt-1 text-xs text-[#526075]">
                          {order.paymentOptionLabel ??
                            (order.payoutMethod === 'bank' ? 'Bank IMPS' : 'UPI')}{' '}
                          · {order.accountIdentifier}
                        </p>
                        {order.adminNote && (
                          <p className="mt-1.5 text-[11px] text-slate-500">Note: {order.adminNote}</p>
                        )}
                        <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5">
                          {isAdmin && order.status !== 'Settled' && order.status !== 'Rejected' ? (
                            <button
                              type="button"
                              onClick={() => onAdvanceOrderStatus(order.id)}
                              className="text-xs font-semibold text-[#0B52F5] hover:underline"
                            >
                              Advance Status
                            </button>
                          ) : (
                            <span
                              className={`text-xs font-medium ${
                                order.status === 'Rejected'
                                  ? 'text-rose-600'
                                  : order.status === 'Settled'
                                    ? 'text-[#059669]'
                                    : 'text-[#526075]'
                              }`}
                            >
                              {order.status === 'Rejected'
                                ? 'Closed'
                                : order.creditedToWallet
                                  ? 'Credited to Wallet'
                                  : order.status === 'Settled'
                                    ? 'Completed'
                                    : 'Awaiting Admin Approval'}
                            </span>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onDeleteOrder(order.id)}
                              aria-label={`Remove order ${order.id}`}
                              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                <div className="mt-4 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#0B1220]">
                    Buy USDT Orders
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartBuyOrder();
                    }}
                    className="text-xs font-semibold text-[#059669] hover:underline"
                  >
                    New Buy
                  </button>
                </div>

                {buyOrders.length === 0 ? (
                  <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
                    <p className="text-sm font-semibold text-[#0B1220]">No buy orders yet</p>
                    <p className="mt-1 text-xs text-[#526075]">
                      Buy USDT using UPI QR and track verification status here.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartBuyOrder();
                      }}
                      className="mt-4 inline-flex h-9 items-center rounded-full bg-[#059669] px-4 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Buy USDT
                    </button>
                  </div>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {buyOrders.map((order) => (
                      <li
                        key={order.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#0B1220]">{order.id}</span>
                          <span
                            className={`text-xs font-semibold ${
                              order.status === 'Completed'
                                ? 'text-[#059669]'
                                : order.status === 'Processing'
                                  ? 'text-amber-600'
                                  : order.status === 'Rejected'
                                    ? 'text-rose-600'
                                    : 'text-[#0B52F5]'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-sm font-bold text-[#0B1220] tabular-nums">
                          {formatInr(order.inrAmount)} → {formatUsdt(order.usdtAmount)} USDT
                        </p>
                        <p className="mt-1 break-all font-mono text-[11px] text-[#526075]">
                          {order.network}: {order.receivingWalletAddress}
                        </p>
                        <p className="mt-1 text-[11px] text-[#526075]">
                          Rate ₹{order.buyRate.toFixed(2)} ·{' '}
                          {order.paymentMethod === 'wallet' ? (
                            <span className="font-semibold text-[#0B52F5]">Paid via Wallet</span>
                          ) : (
                            <span>UPI {order.upiId}</span>
                          )}
                        </p>
                        {order.paymentMethod === 'wallet' && order.walletTxId ? (
                          <p className="mt-1 font-mono text-[11px] text-[#0B1220]">
                            Wallet Ref: {order.walletTxId}
                          </p>
                        ) : (
                          order.utrRef && (
                            <p className="mt-1 font-mono text-[11px] text-[#0B1220]">
                              UTR: {order.utrRef}
                            </p>
                          )
                        )}
                        {order.adminNote && (
                          <p className="mt-1 text-[11px] text-slate-500">Note: {order.adminNote}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold text-[#526075] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
