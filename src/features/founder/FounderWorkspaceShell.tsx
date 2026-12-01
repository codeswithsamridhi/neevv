import React, { useEffect } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { prefetchAllDashboards } from '@/services/dashboardPrefetch';
import { FounderSidebar } from './FounderSidebar';
import { FounderDashboardHome } from './FounderDashboardHome';
import { CurrentIdeaView } from './CurrentIdeaView';
import { StartupAssistantView } from './StartupAssistantView';
import { SavedIdeasView } from './SavedIdeasView';
import { MarketResearchView } from './MarketResearchView';
import { CompetitorAnalysisView } from './CompetitorAnalysisView';
import { DiscoverOpportunitiesView } from './DiscoverOpportunitiesView';
import { FolderCheck, ArrowLeft, ArrowRight } from 'lucide-react';

export const FounderWorkspaceShell: React.FC = () => {
  const founderTab = useNeevStore((s) => s.founderTab);
  const setFounderTab = useNeevStore((s) => s.setFounderTab);
  const activeAssistantSubPhase = useNeevStore((s) => s.activeAssistantSubPhase);
  const setActiveAssistantSubPhase = useNeevStore((s) => s.setActiveAssistantSubPhase);
  const setActiveStep = useNeevStore((s) => s.setActiveStep);
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const latestReport = useNeevStore((s) => s.latestReport);
  const lockedBrandName = useNeevStore((s) => s.lockedBrandName);

  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const ideaText = activeIdea?.ideaText || 'B2B Compliance & GST Reconciliation SaaS for Indian SMBs';
  const verdict = activeIdea?.verdict || latestReport?.verdict || 'PIVOT HARD';
  const score = activeIdea?.score ?? latestReport?.workingScore ?? 68;

  // Ensure all founder dashboards & Phases 2-4 stay pre-warmed without duplicate network requests
  useEffect(() => {
    prefetchAllDashboards(ideaText, verdict, score);
  }, [ideaText, verdict, score]);

  const handleBack = () => {
    if (founderTab === 'assistant') {
      if (activeAssistantSubPhase === 'p4') return setActiveAssistantSubPhase('p3');
      if (activeAssistantSubPhase === 'p3') return setActiveAssistantSubPhase('p2');
      return setFounderTab('dashboard');
    }
    if (founderTab !== 'dashboard') return setFounderTab('dashboard');
    setActiveStep('phase1');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F1E9] text-[#231419]">
      <FounderSidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Persistent Active Idea Bar */}
        <div className="bg-white border-b border-[#DDD3C5] px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 text-xs min-w-0 max-w-2xl">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              title="Back"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#F6F1E9] hover:bg-[#F2E2E7] text-[#53162D] border border-[#DDD3C5] transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="font-bold uppercase text-[#53162D] bg-[#F2E2E7] px-2.5 py-1 rounded-md shrink-0">
              Active Project
            </span>
            <span className="font-semibold text-[#231419] truncate">
              {activeIdea?.title || ideaText}
            </span>
            {lockedBrandName && (
              <span className="hidden md:inline-block font-mono text-[11px] px-2.5 py-0.5 rounded-md bg-[#E4F3EA] text-[#0F3D24] shrink-0">
                {lockedBrandName}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFounderTab('current')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 ${
              founderTab === 'current'
                ? 'bg-[#53162D] text-white border-[#53162D]'
                : 'bg-[#F6F1E9] hover:bg-[#DDD3C5] text-[#53162D] border-[#DDD3C5]'
            }`}
          >
            <FolderCheck className="w-3.5 h-3.5" />
            <span>Current Idea &amp; Docs</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
            {founderTab === 'dashboard' && <FounderDashboardHome />}
            {founderTab === 'current' && <CurrentIdeaView />}
            {founderTab === 'assistant' && <StartupAssistantView />}
            {founderTab === 'saved' && <SavedIdeasView />}
            {founderTab === 'research' && <MarketResearchView />}
            {founderTab === 'competitors' && <CompetitorAnalysisView />}
            {founderTab === 'discover' && <DiscoverOpportunitiesView />}
          </div>
        </main>
      </div>
    </div>
  );
};
