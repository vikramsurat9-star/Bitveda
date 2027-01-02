import { FeatureIllustration } from './Icons';

const FEATURES: Array<{
  kicker: string;
  title: string;
  description: string;
  kind: 'rates' | 'fees' | 'process' | 'support';
}> = [
  {
    kicker: 'Transparent Pricing',
    title: '01. Competitive Exchange Rates',
    description:
      'View live Bank IMPS and UPI reference rates when converting USDT into INR, so you know the estimated payout before confirming.',
    kind: 'rates',
  },
  {
    kicker: 'Maximum Value',
    title: '02. Zero Platform Fees',
    description:
      'Enjoy USDT-to-INR conversions with 0% Bitveda platform fees, keeping more of every conversion in your bank account.',
    kind: 'fees',
  },
  {
    kicker: 'Fast & Seamless',
    title: '03. Simple & Convenient Process',
    description:
      'Move cleanly from entering your deposit amount to checking TRC20 transfer instructions and tracking INR settlement.',
    kind: 'process',
  },
  {
    kicker: 'Always By Your Side',
    title: '04. 24/7 WhatsApp Support',
    description:
      'Questions about a deposit, rate, or bank withdrawal? Reach the Bitveda desk directly on WhatsApp Support anytime.',
    kind: 'support',
  },
];

export function FeaturesSection() {
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <p className="text-sm font-semibold text-[#0B52F5]">Platform Advantages</p>
          <h2 className="mt-2.5 text-balance font-display text-[clamp(1.85rem,3vw,2.5rem)] leading-[1.15] font-extrabold tracking-[-0.025em] text-[#0B1220]">
            Built for Clear, Fast USDT-to-INR Conversions
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {FEATURES.map((item) => (
            <article
              key={item.title}
              className="bv-3d-card bv-3d-hover-lift flex items-start justify-between gap-6 rounded-3xl border border-slate-200/80 bg-[#FAFCFF] p-7 hover:border-blue-200"
            >
              <div>
                <p className="text-[11px] font-semibold tracking-[0.06em] text-slate-500 uppercase">
                  {item.kicker}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-[#0B1220]">{item.title}</h3>
                <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-[#526075]">
                  {item.description}
                </p>
              </div>
              <FeatureIllustration kind={item.kind} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
