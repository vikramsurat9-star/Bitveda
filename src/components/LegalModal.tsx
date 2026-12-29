import { X } from 'lucide-react';
import { LEGAL_CONTENT } from '../data/content';
import type { LegalDocType } from '../types/bitveda';

interface LegalModalProps {
  docType: LegalDocType | null;
  onClose: () => void;
}

export function LegalModal({ docType, onClose }: LegalModalProps) {
  if (!docType) return null;
  const doc = LEGAL_CONTENT[docType];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close legal document"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#0B1220]"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <h2
          id="legal-modal-title"
          className="font-display text-2xl font-extrabold text-[#0B1220]"
        >
          {doc.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500">{doc.updated}</p>

        <div className="mt-6 space-y-5">
          {doc.sections.map((section) => (
            <div key={section.heading}>
              <h3 className="font-display text-sm font-bold text-[#0B1220]">{section.heading}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#526075]">{section.body}</p>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-7 inline-flex h-10 items-center justify-center rounded-xl bg-[#0B52F5] px-5 text-sm font-semibold text-white hover:bg-[#0842CC]"
        >
          Close
        </button>
      </div>
    </div>
  );
}
