import { ArrowRight, ShieldCheck } from 'lucide-react';

interface HowItWorksSectionProps {
  onStartSelling: () => void;
}

const STEPS = [
  {
    num: '1',
    title: '01. Sign In & Deposit USDT',
    body: 'Create your Bitveda account or sign in to get started. Generate a conversion order and deposit USDT using the supported TRC20 network address.',
    offset: 'lg:ml-6',
    bg: 'bg-[#0EA5E9]',
  },
  {
    num: '2',
    title: '02. Check the Rate & Exchange',
    body: 'Review the live Bank IMPS or UPI reference rate, enter the exact USDT amount you want to sell, and lock your INR estimate with zero platform fees.',
    offset: 'lg:mr-6',
    bg: 'bg-[#2563EB]',
  },
  {
    num: '3',
    title: '03. Withdraw INR to Your Bank Account',
    body: 'Once your TRC20 deposit confirms on-chain, track your payout directly to your linked Indian bank account or UPI handle.',
    offset: 'lg:ml-8',
    bg: 'bg-[#0B52F5]',
  },
];

export function HowItWorksSection({ onStartSelling }: HowItWorksSectionProps) {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-y border-slate-100 bg-gradient-to-br from-[#F8FBFF] via-white to-[#F4F8FF] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="text-balance font-display text-[clamp(1.9rem,3.3vw,2.75rem)] leading-[1.12] font-extrabold tracking-[-0.025em] text-[#0B1220]">
              How to Exchange USDT to Fiat Currency
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-[#526075]">
              Selling your USDT for INR with Bitveda is straightforward. Follow these three steps
              to convert your digital assets and route funds directly to your bank account.
            </p>

            <button
              type="button"
              onClick={onStartSelling}
              className="mt-7 inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full bg-[#0B52F5] px-7 text-sm font-semibold text-white shadow-cta transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] focus-visible:ring-offset-2"
            >
              <span>Start Selling USDT</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="mt-5 flex max-w-sm items-start gap-2 text-xs leading-relaxed text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span>
                Always verify the exchange rate, transaction details, supported TRC20 network, and
                beneficiary details before confirming your order.
              </span>
            </p>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-7">
            {STEPS.map((step) => (
              <article
                key={step.num}
                className={`flex items-start gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_30px_-20px_rgba(11,18,32,0.16)] ${step.offset}`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-base font-bold text-white ${step.bg}`}
                >
                  {step.num}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B1220]">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#526075]">{step.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
