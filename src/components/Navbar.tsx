import React from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { LogOut, Crown, RotateCcw, ArrowLeft } from 'lucide-react';
import { RoadStepId } from '@/types/neev';

export const Navbar: React.FC = () => {
  const user = useNeevStore((s) => s.user);
  const activeStep = useNeevStore((s) => s.activeStep);
  const setActiveStep = useNeevStore((s) => s.setActiveStep);
  const canAccessStep = useNeevStore((s) => s.canAccessStep);
  const lockedBrandName = useNeevStore((s) => s.lockedBrandName);
  const logout = useNeevStore((s) => s.logout);

  const handleBack = () => {
    const prevMap: Partial<Record<RoadStepId, RoadStepId>> = {
      phase4: 'phase3',
      phase3: 'phase2',
      phase2: 'founder',
      unlock: 'phase1',
      phase1: canAccessStep('founder') ? 'founder' : 'login',
    };
    const target = prevMap[activeStep];
    if (target) setActiveStep(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-beige-50/95 backdrop-blur-md border-b border-beige-300 shadow-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          {activeStep !== 'login' && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              title="Back to previous step"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-beige-200 hover:bg-cherry-100 text-ink-900 hover:text-cherry-800 border border-beige-300 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveStep(user ? 'phase1' : 'login')}
            className="flex items-center gap-3 text-left shrink-0"
          >
            <img
              src="/neev-mark.png"
              alt="Neev — Where Big Dreams Find Their Foundation"
              className="h-11 w-auto object-contain"
            />
            {lockedBrandName && (
              <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-md bg-cherry-100 text-cherry-800 border border-cherry-200">
                {lockedBrandName}
              </span>
            )}
          </button>
        </div>

        {/* Account Status & Session Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-full bg-beige-200 border border-beige-300 text-ink-900">
                {user.isPro && <Crown className="w-3.5 h-3.5 text-cherry-600" />}
                <span className="max-w-[140px] truncate">{user.name}</span>
                {user.profession && (
                  <span className="text-[10px] text-ink-500">• {user.profession}</span>
                )}
                <span className="text-[10px] font-bold text-cherry-700">
                  {user.isPro ? 'PRO' : 'FREE'}
                </span>
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-beige-200 hover:bg-cherry-100 text-xs font-semibold text-ink-800 hover:text-cherry-800 border border-beige-300 transition-colors"
                title="Reset session & start fresh"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-beige-200 hover:bg-cherry-100 text-xs font-semibold text-ink-800 hover:text-cherry-800 border border-beige-300 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-full bg-cherry-50 text-cherry-700 border border-cherry-200">
              Idea Analyzer Free • Pro Workspace
            </span>
          )}
        </div>
      </div>
    </header>
  );
};
