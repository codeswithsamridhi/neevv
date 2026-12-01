import React from 'react';
import { DailyMarketIntel, FounderTabId, SavedIdeaRecord } from '@/types/founder';
import { ArrowRight, Sparkles, History, FileText } from 'lucide-react';

interface DashboardBottomGridProps {
  savedIdeas: SavedIdeaRecord[];
  dailyIntel: DailyMarketIntel | null;
  score: number;
  onSelectSaved: (id: string) => void;
  onNavigateTab: (tab: FounderTabId) => void;
  onApplyRecommendation: (summary: string) => void;
}

export const DashboardBottomGrid: React.FC<DashboardBottomGridProps> = ({
  savedIdeas,
  dailyIntel,
  score,
  onSelectSaved,
  onNavigateTab,
  onApplyRecommendation,
}) => {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <article className="bg-white border border-[#DDD3C5] rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#231419]">Startup Reports &amp; Saved Ideas</h2>
          <span className="text-xs font-bold bg-[#E8DFD1] px-2 py-0.5 rounded">{savedIdeas.length}</span>
        </div>
        <div className="space-y-2.5">
          {savedIdeas.slice(0, 2).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => { onSelectSaved(item.id); onNavigateTab('research'); }}
              className="w-full text-left p-3 rounded-lg border border-[#DDD3C5] hover:border-[#53162D] bg-[#EFE8DC] space-y-1 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#231419] truncate">{item.title}</span>
                <span className="text-xs font-bold text-[#53162D]">{item.score}/100</span>
              </div>
              <div className="text-xs text-[#5E4B51]">{item.verdict} • Saved {item.savedAt}</div>
            </button>
          ))}
          {savedIdeas.length === 0 && (
            <div className="text-xs text-[#5E4B51] py-4">No saved ideas yet—discover opportunities or run Phase 1!</div>
          )}
        </div>
        <button type="button" onClick={() => onNavigateTab('saved')} className="text-xs font-semibold text-[#53162D] hover:underline inline-flex items-center gap-1">
          Manage saved ideas <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </article>

      <article className="bg-white border border-[#DDD3C5] rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#231419]">AI Recommendations</h2>
          <Sparkles className="w-4 h-4 text-[#53162D]" />
        </div>
        <div className="space-y-3 text-xs">
          <div className="p-3 rounded-lg bg-[#EFE8DC] border border-[#DDD3C5] space-y-1">
            <span className="font-bold text-[#53162D]">Wedge Opportunity</span>
            <p className="text-[#231419] leading-relaxed">{dailyIntel?.aiRecommendations.wedgeOpportunity || 'Focus on one vertical compliance gap.'}</p>
          </div>
          <div className="p-3 rounded-lg bg-[#EFE8DC] border border-[#DDD3C5] space-y-1">
            <span className="font-bold text-[#B84A24]">Pricing Insight</span>
            <p className="text-[#231419] leading-relaxed">{dailyIntel?.aiRecommendations.pricingInsight || 'Tie pricing directly to transaction volume.'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            onApplyRecommendation(
              `Wedge Opportunity: ${dailyIntel?.aiRecommendations.wedgeOpportunity || 'Focus on one vertical compliance gap.'} | Pricing Insight: ${dailyIntel?.aiRecommendations.pricingInsight || 'Tie pricing directly to transaction volume.'}`
            )
          }
          className="text-xs font-semibold text-[#53162D] hover:underline inline-flex items-center gap-1"
        >
          Apply in Startup Assistant <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </article>

      <article className="bg-white border border-[#DDD3C5] rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#231419]">Recent Activity &amp; Plan</h2>
          <History className="w-4 h-4 text-[#5E4B51]" />
        </div>
        <ul className="space-y-3 text-xs">
          <li className="flex items-start gap-2"><span className="w-2 h-2 rounded-full bg-[#53162D] mt-1.5" /><span>Finalized Phase 1 evaluation &amp; 5-signal score ({score}/100)</span></li>
          <li className="flex items-start gap-2"><span className="w-2 h-2 rounded-full bg-[#B84A24] mt-1.5" /><span>Unlocked ₹599 Pro Founder Workspace &amp; Startup Assistant</span></li>
          <li className="flex items-start gap-2"><span className="w-2 h-2 rounded-full bg-[#8A767C] mt-1.5" /><span>Synced Scrapingdog daily market &amp; trend signals</span></li>
        </ul>
        <div className="pt-3 border-t border-[#DDD3C5] flex items-center justify-between text-xs">
          <span className="text-[#5E4B51] flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> Phases 2–4</span>
          <button type="button" onClick={() => onNavigateTab('assistant')} className="font-semibold text-[#53162D] hover:underline">
            Launch Assistant →
          </button>
        </div>
      </article>
    </section>
  );
};
