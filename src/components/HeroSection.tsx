import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, Headphones, Percent, Zap } from 'lucide-react';
import {
  calculateInrEstimate,
  calculateUsdtFromInr,
  formatInr,
  formatRateDigits,
  formatUsdt,
} from '../utils/exchange';
import type { BuySettings, DepositSettings, PaymentOption, SiteSettings } from '../types/bitveda';

export type TradeMode = 'sell' | 'buy';

interface HeroSectionProps {
  paymentOptions: PaymentOption[];
  depositSettings: DepositSettings;
  buySettings: BuySettings;
  siteSettings?: SiteSettings;
  tradeMode: TradeMode;
  selectedOptionId: string;
  amountInput: string;
  buyAmountInput: string;
  onTradeModeChange: (mode: TradeMode) => void;
  onAmountChange: (value: string) => void;
  onBuyAmountChange: (value: string) => void;
  onSelectOption: (optionId: string) => void;
  onProceedToSell: () => void;
  onProceedToBuy: () => void;
}

const SELL_PRESETS = [100, 500, 1000, 2500];
const BUY_PRESETS = [1000, 5000, 10000, 25000];

function RateDigitRow({
  label,
  rate,
  accent = 'blue',
}: {
  label: string;
  rate: number;
  accent?: 'blue' | 'emerald';
}) {
  const digits = formatRateDigits(rate);
  const textColor = accent === 'emerald' ? 'text-[#059669]' : 'text-[#0B52F5]';
  const borderColor = accent === 'emerald' ? 'border-emerald-200' : 'border-blue-200';
  const shadowColor =
    accent === 'emerald'
      ? 'shadow-[0_2px_6px_-2px_rgba(5,150,105,0.14)]'
      : 'shadow-[0_2px_6px_-2px_rgba(11,82,245,0.12)]';

  return (
    <div>
      <p className={`text-[11px] font-semibold tracking-[0.06em] uppercase ${textColor}`}>
        {label}
      </p>
      <div className="mt-2 flex items-center gap-1" aria-label={`${label}: ₹${rate.toFixed(2)}`}>
        <span className={`mr-0.5 font-mono text-2xl font-bold ${textColor}`} aria-hidden="true">
          ₹
        </span>
        {digits.map((char, idx) =>
          char === '.' ? (
            <span
              key={`dot-${idx}`}
              className={`px-0.5 font-mono text-2xl font-bold ${textColor}`}
              aria-hidden="true"
            >
              .
            </span>
          ) : (
            <span
              key={`${char}-${idx}`}
              className={`rate-digit-cell inline-flex h-11 w-8 items-center justify-center rounded-lg border bg-white text-xl font-bold sm:w-9 ${borderColor} ${textColor} ${shadowColor}`}
              aria-hidden="true"
            >
              {char}
            </span>
          )
        )}
      </div>
    </div>
  );
}

export function HeroSection({
  paymentOptions,
  depositSettings,
  buySettings,
  siteSettings,
  tradeMode,
  selectedOptionId,
  amountInput,
  buyAmountInput,
  onTradeModeChange,
  onAmountChange,
  onBuyAmountChange,
  onSelectOption,
  onProceedToSell,
  onProceedToBuy,
}: HeroSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const customHeroUrl = (siteSettings?.heroImageUrl ?? '').trim();
  const showHeroImage = /^https:\/\/.+/i.test(customHeroUrl) && !heroImgFailed;

  useEffect(() => {
    setHeroImgFailed(false);
  }, [customHeroUrl]);

  const enabledOptions = paymentOptions.filter((opt) => opt.enabled);
  const activeOptions = enabledOptions.length > 0 ? enabledOptions : paymentOptions;
  const activeOption =
    activeOptions.find((opt) => opt.id === selectedOptionId) ?? activeOptions[0];

  const numericSellAmount = Number(amountInput);
  const activeRate = activeOption?.rate ?? 119;
  const activeFee = activeOption?.feePercent ?? 0;
  const estimatedInr = calculateInrEstimate(numericSellAmount, activeRate, activeFee);

  const isSellOutOfRange =
    amountInput.trim() !== '' &&
    (!Number.isFinite(numericSellAmount) ||
      numericSellAmount < depositSettings.minUsdt ||
      numericSellAmount > depositSettings.maxUsdt);

  const numericBuyInr = Number(buyAmountInput);
  const estimatedUsdt = calculateUsdtFromInr(numericBuyInr, buySettings.buyRate);
  const isBuyOutOfRange =
    buyAmountInput.trim() !== '' &&
    (!Number.isFinite(numericBuyInr) ||
      numericBuyInr < buySettings.minBuyInr ||
      numericBuyInr > buySettings.maxBuyInr);

  const cycleNextOption = () => {
    if (tradeMode === 'buy') {
      onTradeModeChange('sell');
      return;
    }
    if (activeOptions.length <= 1 || !activeOption) return;
    const currentIndex = activeOptions.findIndex((o) => o.id === activeOption.id);
    const next = activeOptions[(currentIndex + 1) % activeOptions.length];
    if (next) onSelectOption(next.id);
  };

  return (
    <section id="home" className="hero-atmosphere border-b border-slate-100">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Value proposition + live rates */}
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-[#0B52F5]">
              {siteSettings?.heroEyebrow || `USDT (${depositSettings.networkLabel}) ↔ INR Exchange Desk · India`}
            </p>

            <h1 className="mt-4 max-w-xl text-balance font-display text-[clamp(2.35rem,4.4vw,3.75rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-[#0B1220]">
              {siteSettings?.heroTitle || 'Buy & Sell USDT.'}{' '}
              {siteSettings?.heroHighlight !== '' && (
                <span className="text-[#0B52F5]">
                  {siteSettings?.heroHighlight || 'Instant UPI & Bank Settlements.'}
                </span>
              )}
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-[#526075] sm:text-[17px]">
              {siteSettings?.heroSubtitle ||
                'Convert Tether (USDT) to INR or buy USDT directly via UPI QR at live admin-managed rates with transparent platform fees.'}
            </p>

            {/* Live Sell + Buy Rate Displays */}
            <div className="mt-8 flex flex-wrap gap-7 sm:gap-9">
              {activeOptions.slice(0, 2).map((opt) => (
                <RateDigitRow key={opt.id} label={`Sell ${opt.label}`} rate={opt.rate} />
              ))}
              <RateDigitRow label="Buy USDT (UPI)" rate={buySettings.buyRate} accent="emerald" />
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Live desk rates · Sell {depositSettings.minUsdt}–
              {depositSettings.maxUsdt.toLocaleString('en-US')} USDT · Buy{' '}
              {formatInr(buySettings.minBuyInr)}–{formatInr(buySettings.maxBuyInr)} ·{' '}
              {depositSettings.networkLabel}
            </p>

            {/* 3 Highlight Items */}
            <div className="mt-9 grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B52F5]">
                  <Zap className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0B1220]">Instant UPI / IMPS</p>
                  <p className="text-xs text-[#526075]">QR &amp; bank routing</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B52F5]">
                  <Percent className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0B1220]">
                    {activeFee === 0 ? 'Zero Platform Fees' : `${activeFee}% Platform Fee`}
                  </p>
                  <p className="text-xs text-[#526075]">Transparent quote</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B52F5]">
                  <Headphones className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0B1220]">24/7 Support Desk</p>
                  <p className="text-xs text-[#526075]">Guided settlement</p>
                </div>
              </div>
            </div>

            {showHeroImage && (
              <div className="mt-8 max-w-xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <img
                  src={customHeroUrl}
                  alt={siteSettings?.heroImageAlt || 'Featured exchange banner'}
                  onError={() => setHeroImgFailed(true)}
                  className="max-h-56 w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Right column: Interactive Conversion Calculator */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card-soft sm:p-7">
              {/* Primary Trade Mode Toggle: Sell USDT / Buy USDT */}
              <div
                role="tablist"
                aria-label="Trade mode"
                className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tradeMode === 'sell'}
                  onClick={() => onTradeModeChange('sell')}
                  className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                    tradeMode === 'sell'
                      ? 'bg-[#0B52F5] text-white shadow-xs'
                      : 'text-[#526075] hover:text-[#0B1220]'
                  }`}
                >
                  Sell USDT
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tradeMode === 'buy'}
                  onClick={() => onTradeModeChange('buy')}
                  className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                    tradeMode === 'buy'
                      ? 'bg-[#059669] text-white shadow-xs'
                      : 'text-[#526075] hover:text-[#0B1220]'
                  }`}
                >
                  Buy USDT
                </button>
              </div>

              {tradeMode === 'sell' ? (
                <>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-[#0B1220]">
                      Estimate Payout
                    </h2>
                    <div
                      role="tablist"
                      aria-label="Payout method"
                      className="inline-flex max-w-full flex-wrap gap-0.5 rounded-lg bg-slate-100 p-1"
                    >
                      {activeOptions.slice(0, 3).map((opt) => {
                        const selected = activeOption?.id === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => onSelectOption(opt.id)}
                            className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                              selected
                                ? 'bg-white text-[#0B1220] shadow-xs'
                                : 'text-[#526075] hover:text-[#0B1220]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Deposit Input Box */}
                  <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 pb-6 transition-colors focus-within:border-[#0B52F5] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#0B52F5]/10">
                    <label
                      htmlFor="usdt-deposit-input"
                      className="block text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase"
                    >
                      You Deposit
                    </label>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <input
                        id="usdt-deposit-input"
                        type="number"
                        min={depositSettings.minUsdt}
                        max={depositSettings.maxUsdt}
                        step="any"
                        inputMode="decimal"
                        value={amountInput}
                        onChange={(e) => onAmountChange(e.target.value)}
                        placeholder="100"
                        className="w-full bg-transparent font-mono text-2xl font-bold text-[#0B1220] tabular-nums outline-none"
                      />
                      <span className="whitespace-nowrap shrink-0 text-xs font-bold tracking-wide text-[#059669]">
                        USDT · {depositSettings.networkLabel}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2 border-t border-slate-200/70 pt-3">
                      {SELL_PRESETS.map((preset) => {
                        const isActive = Number(amountInput) === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => onAmountChange(String(preset))}
                            className={`h-8 flex-1 whitespace-nowrap rounded-lg font-mono text-xs font-semibold transition-colors ${
                              isActive
                                ? 'bg-[#EEF4FF] text-[#0B52F5]'
                                : 'border border-slate-200/70 bg-white text-[#526075] hover:border-blue-200 hover:text-[#0B1220]'
                            }`}
                          >
                            {preset.toLocaleString('en-US')}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Arrow divider */}
                  <div className="relative z-10 -my-4 flex justify-center">
                    <button
                      type="button"
                      onClick={cycleNextOption}
                      aria-label="Switch payout method"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border-4 border-white bg-[#0B52F5] text-white shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5]"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Receive Output Box */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 pt-6">
                    <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
                      You Receive ({activeOption?.label ?? 'INR'})
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <output
                        htmlFor="usdt-deposit-input"
                        data-testid="inr-estimate-output"
                        className="font-mono text-2xl font-bold text-[#0B1220] tabular-nums"
                      >
                        {formatInr(estimatedInr)}
                      </output>
                      <span className="whitespace-nowrap shrink-0 text-xs font-bold tracking-wide text-[#0B52F5]">
                        INR
                      </span>
                    </div>
                  </div>

                  {isSellOutOfRange && (
                    <p className="mt-2.5 text-xs font-medium text-rose-600" role="alert">
                      Enter an amount between {depositSettings.minUsdt} and{' '}
                      {depositSettings.maxUsdt.toLocaleString('en-US')} USDT.
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-2 text-xs text-[#526075]">
                    <span>
                      Rate:{' '}
                      <strong className="font-mono text-[#0B1220]">₹{activeRate.toFixed(2)}</strong>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      {activeOption?.processingTime ?? 'Instant'}
                    </span>
                    <span>
                      Fee: <strong className="font-mono text-[#059669]">{activeFee}%</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onProceedToSell}
                    className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0B52F5] px-5 text-sm font-semibold text-white shadow-cta transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] focus-visible:ring-offset-2"
                  >
                    <span>Proceed to Sell USDT</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-[#0B1220]">
                      Buy via UPI QR
                    </h2>
                    <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#059669]">
                      UPI Instant
                    </span>
                  </div>

                  {/* INR Pay Input Box */}
                  <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 pb-6 transition-colors focus-within:border-[#059669] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#059669]/10">
                    <label
                      htmlFor="buy-inr-input"
                      className="block text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase"
                    >
                      You Pay
                    </label>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <input
                        id="buy-inr-input"
                        type="number"
                        min={buySettings.minBuyInr}
                        max={buySettings.maxBuyInr}
                        step="any"
                        inputMode="decimal"
                        value={buyAmountInput}
                        onChange={(e) => onBuyAmountChange(e.target.value)}
                        placeholder="5000"
                        className="w-full bg-transparent font-mono text-2xl font-bold text-[#0B1220] tabular-nums outline-none"
                      />
                      <span className="whitespace-nowrap shrink-0 text-xs font-bold tracking-wide text-[#0B52F5]">
                        INR · UPI
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2 border-t border-slate-200/70 pt-3">
                      {BUY_PRESETS.map((preset) => {
                        const isActive = Number(buyAmountInput) === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => onBuyAmountChange(String(preset))}
                            className={`h-8 flex-1 whitespace-nowrap rounded-lg font-mono text-xs font-semibold transition-colors ${
                              isActive
                                ? 'bg-emerald-50 text-[#059669]'
                                : 'border border-slate-200/70 bg-white text-[#526075] hover:border-emerald-200 hover:text-[#0B1220]'
                            }`}
                          >
                            ₹{preset.toLocaleString('en-IN')}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Arrow divider */}
                  <div className="relative z-10 -my-4 flex justify-center">
                    <button
                      type="button"
                      onClick={cycleNextOption}
                      aria-label="Switch to Sell USDT"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border-4 border-white bg-[#059669] text-white shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* USDT Receive Output Box */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 pt-6">
                    <p className="text-[11px] font-semibold tracking-[0.06em] text-[#526075] uppercase">
                      You Receive ({depositSettings.networkLabel})
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <output
                        htmlFor="buy-inr-input"
                        data-testid="usdt-buy-output"
                        className="font-mono text-2xl font-bold text-[#0B1220] tabular-nums"
                      >
                        {formatUsdt(estimatedUsdt)}
                      </output>
                      <span className="whitespace-nowrap shrink-0 text-xs font-bold tracking-wide text-[#059669]">
                        USDT
                      </span>
                    </div>
                  </div>

                  {isBuyOutOfRange && (
                    <p className="mt-2.5 text-xs font-medium text-rose-600" role="alert">
                      Enter an amount between {formatInr(buySettings.minBuyInr)} and{' '}
                      {formatInr(buySettings.maxBuyInr)}.
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-2 text-xs text-[#526075]">
                    <span>
                      Buy Rate:{' '}
                      <strong className="font-mono text-[#0B1220]">
                        ₹{buySettings.buyRate.toFixed(2)}
                      </strong>
                    </span>
                    <span className="truncate max-w-[160px] font-mono text-[11px]">
                      UPI: {buySettings.upiId}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onProceedToBuy}
                    className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
                  >
                    <span>Proceed to Buy USDT</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
