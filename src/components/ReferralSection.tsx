import { useState } from 'react';
import { ArrowRight, BarChart3, Network, TrendingUp, UserPlus, Users } from 'lucide-react';
import { COMMISSION_TIERS } from '../data/content';
import { calculateReferralCommission, formatInr } from '../utils/exchange';

interface ReferralSectionProps {
  onGetReferralLink: () => void;
}

const TIER_ICONS = [UserPlus, Users, BarChart3, Network];

const HOW_IT_WORKS_STEPS = [
  {
    title: '1. Get Your Referral Link',
    body: 'Sign in to your Bitveda account and copy your unique referral link right from your Account Drawer.',
  },
  {
    title: '2. Share with Your Network',
    body: 'Invite friends, freelancers, and traders to join Bitveda across your preferred messaging and social channels.',
  },
  {
    title: '3. Earn Referral Commissions',
    body: 'Receive tiered commission credits on eligible conversion volume across up to five levels of your network.',
  },
];

export function ReferralSection({ onGetReferralLink }: ReferralSectionProps) {
  const [monthlyVolumeUsdt, setMonthlyVolumeUsdt] = useState(5000);
  const volumeInr = monthlyVolumeUsdt * 119;
  const totalEstimatedCommission = calculateReferralCommission(volumeInr, 0.16);

  return (
    <section id="referral" className="scroll-mt-20 bg-white px-0 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl overflow-hidden bg-[#081024] px-5 py-16 text-white sm:rounded-[32px] sm:px-10 sm:py-20 lg:px-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-[0.08em] text-blue-400 uppercase">
              Affiliate Program Benefits
            </p>
            <h2 className="mt-3 text-balance font-display text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.12] font-extrabold tracking-[-0.025em] text-white">
              Refer &amp; Earn with Bitveda
            </h2>
            <p className="mt-3.5 text-base leading-relaxed text-slate-300">
              Invite traders to Bitveda and earn referral commissions across up to five levels of
              your network. The more your network converts, the more you can earn.
            </p>
          </div>

          {/* Interactive quick estimator */}
          <div className="bv-3d-card-dark w-full max-w-sm rounded-2xl border border-white/10 bg-[#111C36] p-5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <label htmlFor="ref-volume-slider">Monthly Network Volume</label>
              <span className="font-mono font-semibold text-white">
                {monthlyVolumeUsdt.toLocaleString('en-US')} USDT
              </span>
            </div>
            <input
              id="ref-volume-slider"
              type="range"
              min={1000}
              max={50000}
              step={1000}
              value={monthlyVolumeUsdt}
              onChange={(e) => setMonthlyVolumeUsdt(Number(e.target.value))}
              className="mt-3 w-full accent-[#3B82F6]"
            />
            <div className="mt-3 flex items-baseline justify-between border-t border-white/10 pt-3">
              <span className="text-xs text-slate-400">Est. Combined (L1–L5)</span>
              <span className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                {formatInr(totalEstimatedCommission)}
              </span>
            </div>
          </div>
        </div>

        {/* 4 Commission Tier Cards */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COMMISSION_TIERS.map((tier, idx) => {
            const Icon = TIER_ICONS[idx] ?? Users;
            return (
              <article
                key={tier.id}
                className="bv-3d-card-dark flex flex-col rounded-2xl border border-white/10 bg-[#0F1933] p-5 transition-transform duration-200 hover:-translate-y-1 hover:border-blue-400/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: tier.badgeBg, color: tier.accentColor }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span
                    className="font-mono text-xs font-semibold tabular-nums"
                    style={{ color: tier.accentColor }}
                  >
                    {tier.rateLabel}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-white">
                  {tier.levelLabel} — {tier.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{tier.description}</p>
              </article>
            );
          })}
        </div>

        {/* 3 Referral Steps */}
        <div className="mt-10 grid gap-6 border-t border-white/10 pt-8 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <div key={step.title}>
              <h4 className="font-display text-sm font-bold text-white">{step.title}</h4>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{step.body}</p>
            </div>
          ))}
        </div>

        {/* White High-Contrast Inner CTA Banner */}
        <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-3xl bg-white p-7 text-[#0B1220] sm:flex-row sm:items-center sm:p-9">
          <div className="max-w-lg">
            <h3 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[#0B1220]">
              Amplify your crypto earnings
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#526075]">
              Start sharing your referral link today and grow your commission opportunities across
              Bitveda.
            </p>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <span
              className="hidden h-12 w-12 items-center justify-center rounded-full bg-[#EEF4FF] text-[#0B52F5] sm:flex"
              aria-hidden="true"
            >
              <TrendingUp className="h-5 w-5" />
            </span>
            <button
              type="button"
              onClick={onGetReferralLink}
              className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full bg-[#0B52F5] px-7 text-sm font-semibold text-white shadow-cta transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] focus-visible:ring-offset-2"
            >
              <span>Get Your Link</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
