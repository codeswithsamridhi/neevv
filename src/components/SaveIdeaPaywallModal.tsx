import React from 'react';
import { Lock, Bookmark, ArrowRight, X } from 'lucide-react';

interface SaveIdeaPaywallModalProps {
  open: boolean;
  onClose: () => void;
  onProceedToPay: () => void;
  unlockFeeInr: number;
}

export const SaveIdeaPaywallModal: React.FC<SaveIdeaPaywallModalProps> = ({
  open,
  onClose,
  onProceedToPay,
  unlockFeeInr,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white border-2 border-cherry-500 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-left">
        <div className="flex items-start justify-between gap-3">
          <div className="w-10 h-10 rounded-xl bg-cherry-50 border border-cherry-200 flex items-center justify-center text-cherry-700 shrink-0">
            <Bookmark className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-ink-500 hover:bg-beige-100"
            aria-label="Close popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3 className="font-display text-xl font-bold text-ink-900">
          Unlock Founder Dashboard to Store Ideas
        </h3>
        <p className="text-sm text-ink-700 leading-relaxed">
          Saved ideas and full progress vaults will only be stored once you pay the one-time{' '}
          <strong className="text-cherry-700">₹{unlockFeeInr} Pro fee</strong> and activate your Founder Dashboard.
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-beige-300 text-xs font-semibold text-ink-700 hover:bg-beige-100"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onProceedToPay}
            className="px-4 py-2 rounded-xl bg-cherry-700 hover:bg-cherry-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Pay ₹{unlockFeeInr} Pro Fee &amp; Unlock</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
