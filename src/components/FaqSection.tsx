import { useState } from 'react';
import { ChevronDown, ChevronsUpDown, Search, X } from 'lucide-react';
import { FAQ_ITEMS } from '../data/content';
import { filterFaqs } from '../utils/exchange';
import { buildWhatsappSupportUrl, formatWhatsappDisplay } from '../utils/whatsapp';
import { WhatsAppIcon } from './WhatsAppButton';

interface FaqSectionProps {
  whatsappNumber?: string;
  whatsappMessage?: string;
  onOpenWhatsappInfo?: () => void;
}

export function FaqSection({
  whatsappNumber,
  whatsappMessage,
  onOpenWhatsappInfo,
}: FaqSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>(['faq-1']);
  const whatsappUrl = buildWhatsappSupportUrl(whatsappNumber, whatsappMessage);
  const displayNumber = formatWhatsappDisplay(whatsappNumber);

  const filteredFaqs = filterFaqs(FAQ_ITEMS, searchQuery);
  const allExpanded =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => expandedIds.includes(item.id));

  const toggleItem = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    if (allExpanded) {
      setExpandedIds([]);
    } else {
      setExpandedIds(filteredFaqs.map((item) => item.id));
    }
  };

  return (
    <section id="faq" className="scroll-mt-20 bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="border-t border-slate-200 pt-14">
          <p className="text-sm font-semibold text-[#0B52F5]">Frequently Asked Questions</p>
          <h2 className="mt-2.5 text-balance font-display text-[clamp(1.9rem,3.3vw,2.65rem)] leading-[1.12] font-extrabold tracking-[-0.025em] text-[#0B1220]">
            Frequently Asked <span className="text-[#0B52F5]">Questions</span>
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#526075]">
            <strong className="font-semibold text-[#0B1220]">Looking to sell USDT for INR?</strong>{' '}
            Find clear answers about converting Tether (USDT TRC20) into Indian Rupees and routing
            payouts to your bank account through Bitveda.
          </p>

          {/* Search & Expand All Controls */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0B52F5]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions (e.g. rate, TRC20, KYC, bank)..."
                aria-label="Search frequently asked questions"
                className="h-11 w-full rounded-full border border-slate-200 bg-white pl-10 pr-9 text-sm text-[#0B1220] placeholder:text-slate-400 outline-none transition-colors focus:border-[#0B52F5] focus:ring-3 focus:ring-[#0B52F5]/10"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear FAQ search"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1220]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleAll}
              disabled={filteredFaqs.length === 0}
              className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#0B52F5] px-5 text-xs font-semibold text-white shadow-cta transition-colors hover:bg-[#0842CC] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] focus-visible:ring-offset-2"
            >
              <ChevronsUpDown className="h-4 w-4" aria-hidden="true" />
              <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
            </button>
          </div>

          {/* Accordion List */}
          <div className="mt-7 flex flex-col gap-3">
            {filteredFaqs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
                <p className="font-display text-base font-bold text-[#0B1220]">
                  No matching questions found
                </p>
                <p className="mt-1 text-sm text-[#526075]">
                  Try searching for TRC20, rate, fee, referral, or bank withdrawal.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-4 inline-flex h-9 items-center rounded-full bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC]"
                >
                  Reset Search
                </button>
              </div>
            ) : (
              filteredFaqs.map((item) => {
                const isOpen = expandedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`overflow-hidden rounded-2xl border transition-colors ${
                      isOpen
                        ? 'border-[#0B52F5] bg-white shadow-[0_12px_30px_-20px_rgba(11,82,245,0.28)]'
                        : 'border-slate-200/90 bg-white hover:border-blue-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      aria-expanded={isOpen}
                      aria-controls={`${item.id}-panel`}
                      className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${
                        isOpen ? 'bg-[#0B52F5] text-white' : 'bg-white text-[#0B1220]'
                      }`}
                    >
                      <span className="flex items-center gap-3.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                            isOpen
                              ? 'bg-white text-[#0B52F5]'
                              : 'bg-[#EEF4FF] text-[#0B52F5]'
                          }`}
                        >
                          {item.number}
                        </span>
                        <span className="font-display text-[15px] font-bold leading-snug sm:text-base">
                          {item.question}
                        </span>
                      </span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform ${
                          isOpen
                            ? 'rotate-180 bg-white text-[#0B52F5]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </button>

                    {isOpen && (
                      <div
                        id={`${item.id}-panel`}
                        className="px-5 py-4 text-sm leading-relaxed text-[#526075] sm:pl-[66px]"
                      >
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Still Have Questions Banner */}
          <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:flex-row sm:items-center sm:p-7">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#25D366] text-white shadow-sm">
                <WhatsAppIcon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B1220]">
                  Still have questions?
                </h3>
                <p className="mt-1 text-sm text-[#526075]">
                  {whatsappUrl
                    ? `Message Bitveda on WhatsApp${displayNumber ? ` (${displayNumber})` : ''} for help with USDT deposits, rates, or INR payouts.`
                    : 'Reach Bitveda on WhatsApp Support for help with USDT deposits, rates, or INR payouts.'}
                </p>
              </div>
            </div>

            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#25D366] px-6 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,211,102,0.55)] transition-colors hover:bg-[#1EBE5D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Chat on WhatsApp</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenWhatsappInfo}
                className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#25D366] px-6 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,211,102,0.55)] transition-colors hover:bg-[#1EBE5D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>WhatsApp Support</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
