import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNeevStore } from '@/store/useNeevStore';
import { neevApi } from '@/services/api';
import { AnimatedButton } from '@/components/AnimatedButton';
import { SaveIdeaPaywallModal } from '@/components/SaveIdeaPaywallModal';
import { Lock, CheckCircle2, FileSignature, Palette, Megaphone, Sparkles, ArrowRight, Bookmark } from 'lucide-react';

export const UnlockRoadPass: React.FC = () => {
  const user = useNeevStore((s) => s.user);
  const unlockFeeInr = useNeevStore((s) => s.unlockFeeInr);
  const unlockProLifetime = useNeevStore((s) => s.unlockProLifetime);
  const [processing, setProcessing] = useState(false);
  const [savePopupOpen, setSavePopupOpen] = useState(false);

  const handleUnlock = async () => {
    setProcessing(true);
    try {
      await neevApi.unlockPro(user?.token);
      setTimeout(() => {
        unlockProLifetime();
        setProcessing(false);
      }, 600);
    } catch {
      unlockProLifetime();
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <motion.div
        initial={{ opacity: 0, rotateX: 10, scale: 0.96 }}
        animate={{ opacity: 1, rotateX: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 180, damping: 20 }}
        className="bg-beige-50 border-2 border-cherry-400 rounded-3xl p-6 sm:p-10 shadow-flyer space-y-6 text-center"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cherry-100 text-cherry-800 font-mono text-xs font-bold border border-cherry-200">
          <Lock className="w-3.5 h-3.5 text-cherry-600" />
          <span>ONE-TIME ROAD PASS • ZERO SUBSCRIPTIONS</span>
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink-900">
          Your Idea Survived Phase 1. Now Build It.
        </h2>

        <p className="text-sm text-ink-700 max-w-xl mx-auto">
          Unlock your full Founder Dashboard and Startup Assistant with a single lifetime payment of{' '}
          <strong className="text-cherry-700">₹{unlockFeeInr} INR</strong>.
        </p>

        <div className="p-6 rounded-2xl bg-gradient-to-br from-cherry-700 to-cherry-900 text-white shadow-cherry">
          <div className="text-xs font-mono uppercase tracking-widest text-cherry-200">
            Single Lifetime Unlock Fee
          </div>
          <div className="text-5xl font-display font-extrabold mt-2">
            ₹{unlockFeeInr}
          </div>
          <div className="text-xs text-cherry-200 mt-1">One-time in Indian Rupees • Instant access to Phases 2, 3 &amp; 4</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <div className="p-4 rounded-2xl bg-beige-100 border border-beige-300 space-y-1.5">
            <FileSignature className="w-5 h-5 text-cherry-600" />
            <div className="text-xs font-bold text-ink-900">Phase 02: Name &amp; Docs</div>
            <p className="text-[11px] text-ink-600">AI asks theme, region &amp; audience, checks domains, drafts founder docs.</p>
          </div>

          <div className="p-4 rounded-2xl bg-beige-100 border border-beige-300 space-y-1.5">
            <Palette className="w-5 h-5 text-cherry-600" />
            <div className="text-xs font-bold text-ink-900">Phase 03: Brand &amp; Launch</div>
            <p className="text-[11px] text-ink-600">Visual branding kit, positioning matrix &amp; launch checklist.</p>
          </div>

          <div className="p-4 rounded-2xl bg-beige-100 border border-beige-300 space-y-1.5">
            <Megaphone className="w-5 h-5 text-cherry-600" />
            <div className="text-xs font-bold text-ink-900">Phase 04: Social Growth</div>
            <p className="text-[11px] text-ink-600">Live Instagram, X (Twitter) &amp; Facebook trend scraping &amp; promo hooks.</p>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <AnimatedButton
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setSavePopupOpen(true)}
            className="w-full sm:w-auto px-6"
          >
            <Bookmark className="w-4 h-4 text-cherry-600" />
            <span>Save Idea</span>
          </AnimatedButton>
          <AnimatedButton
            type="button"
            size="lg"
            onClick={handleUnlock}
            disabled={processing}
            className="w-full sm:w-auto px-8"
          >
            <Sparkles className="w-4 h-4" />
            <span>{processing ? 'Activating ₹599 Pass...' : `Unlock Phases 2–4 for ₹${unlockFeeInr}`}</span>
            <ArrowRight className="w-4 h-4" />
          </AnimatedButton>
        </div>
        <SaveIdeaPaywallModal
          open={savePopupOpen}
          onClose={() => setSavePopupOpen(false)}
          onProceedToPay={() => { setSavePopupOpen(false); handleUnlock(); }}
          unlockFeeInr={unlockFeeInr}
        />
        <p className="text-[11px] font-mono text-ink-500 mt-3 flex items-center justify-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>One-time ₹599 lifetime pass unlocks your Founder Dashboard &amp; Startup Assistant.</span>
        </p>
      </motion.div>
    </div>
  );
};
