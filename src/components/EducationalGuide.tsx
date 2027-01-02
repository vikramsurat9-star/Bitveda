import { AlertTriangle, ArrowRight } from 'lucide-react';
import { PipelineStepIllustration } from './Icons';

const PIPELINE_STEPS: Array<{
  kicker: string;
  title: string;
  caption: string;
  step: 1 | 2 | 3 | 4 | 5;
}> = [
  {
    kicker: 'Start',
    title: 'USDT (TRC20)',
    caption: 'Hold USDT (TRC20) inside your personal wallet',
    step: 1,
  },
  {
    kicker: 'Step 2',
    title: 'Send to Bitveda',
    caption: 'Transfer to your assigned Bitveda TRC20 address',
    step: 2,
  },
  {
    kicker: 'Step 3',
    title: 'Processing',
    caption: 'Transaction confirmed on TRON blockchain',
    step: 3,
  },
  {
    kicker: 'Step 4',
    title: 'Converted to INR',
    caption: 'Balance converted at the quoted INR rate',
    step: 4,
  },
  {
    kicker: 'Step 5',
    title: 'INR to Bank',
    caption: 'Rupees routed to your linked bank or UPI ID',
    step: 5,
  },
];

const SUMMARY_CHAIN = [
  { num: '1', label: 'USDT (TRC20)' },
  { num: '2', label: 'Deposit to Bitveda' },
  { num: '3', label: 'Converted to INR' },
  { num: '4', label: 'INR to Bank Account' },
];

export function EducationalGuide() {
  return (
    <section id="guide" className="scroll-mt-20 bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-[#0B52F5]">Educational Guide</p>
          <h2 className="mt-2.5 text-balance font-display text-[clamp(1.85rem,3.2vw,2.65rem)] leading-[1.15] font-extrabold tracking-[-0.025em] text-[#0B1220]">
            Understand USDT &amp; Turn It Into Usable INR
          </h2>
          <p className="mt-3.5 text-base leading-relaxed text-[#526075]">
            USDT (Tether) is a stablecoin designed to track the value of the US dollar. It is
            widely used to transfer and hold digital value across global wallets.
          </p>
        </div>

        {/* TRC20 Overview Surface */}
        <div className="mt-10 rounded-3xl border border-blue-100 bg-[#F4F8FF] p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.06em] text-[#0B52F5] uppercase">
            TRON Blockchain · TRC20 Token Standard
          </p>
          <h3 className="mt-2 font-display text-2xl font-bold text-[#0B1220]">USDT on TRC20</h3>
          <p className="mt-3 max-w-4xl text-sm leading-relaxed text-[#526075] sm:text-[15px]">
            TRC20 is a token standard on the TRON network known for low network fees and fast block
            confirmations. Because USDT exists on multiple blockchains, selecting the right network
            matters before every transfer.
          </p>
          <p className="mt-2.5 max-w-4xl text-sm leading-relaxed text-[#526075] sm:text-[15px]">
            If you hold USDT (TRC20), <strong className="font-semibold text-[#0B1220]">Bitveda</strong>{' '}
            streamlines the path from on-chain stablecoin balance to usable Indian Rupees via IMPS
            bank transfer or UPI.
          </p>
        </div>

        {/* 5-step pipeline */}
        <div className="mt-8 grid gap-4 md:grid-cols-5">
          {PIPELINE_STEPS.map((item, idx) => (
            <div key={item.title} className="relative flex flex-col">
              <div className="bv-3d-card bv-3d-hover-lift flex h-full flex-col rounded-2xl border border-slate-200/90 bg-white p-5 text-center hover:border-blue-200">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#0B52F5] uppercase">
                  {item.kicker}
                </span>
                <h4 className="mt-1.5 font-display text-[15px] font-bold text-[#0B1220]">
                  {item.title}
                </h4>
                <div className="my-3">
                  <PipelineStepIllustration step={item.step} />
                </div>
                <p className="mt-auto text-xs leading-relaxed text-[#526075]">{item.caption}</p>
              </div>
              {idx < PIPELINE_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-4 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-xs md:flex"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          ))}
        </div>

        {/* 4-step summary strip */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-5 py-3.5 text-sm">
          {SUMMARY_CHAIN.map((item, idx) => (
            <div key={item.num} className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-[#0B52F5]">{item.num}.</span>
              <span
                className={`font-semibold ${
                  idx === SUMMARY_CHAIN.length - 1 ? 'text-[#059669]' : 'text-[#0B1220]'
                }`}
              >
                {item.label}
              </span>
              {idx < SUMMARY_CHAIN.length - 1 && (
                <ArrowRight className="ml-1 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>

        {/* Network caution bar */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-4 text-sm text-amber-900 sm:items-center">
          <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-600 sm:mt-0" aria-hidden="true" />
          <p className="leading-relaxed">
            Always verify the supported network (<strong>TRC20</strong>) and exact wallet address
            before sending a transfer. Sending USDT through an unsupported network may result in
            permanent loss of funds.
          </p>
        </div>
      </div>
    </section>
  );
}
