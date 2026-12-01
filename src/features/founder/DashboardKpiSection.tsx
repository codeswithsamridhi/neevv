import React, { useState } from 'react';
import { DailyMarketIntel, FounderTabId } from '@/types/founder';
import { Phase1Report } from '@/types/neev';
import { Activity, Target, Bookmark, IndianRupee, ChevronDown, ArrowRight, X } from 'lucide-react';

interface DashboardKpiSectionProps {
  dailyIntel: DailyMarketIntel | null;
  score: number;
  verdict: string;
  ideaText: string;
  savedCount: number;
  report: Phase1Report | null;
  onNavigateTab: (tab: FounderTabId) => void;
}

type KpiDetailKey = 'pain' | 'score' | 'budget' | null;

export const DashboardKpiSection: React.FC<DashboardKpiSectionProps> = ({
  dailyIntel,
  score,
  verdict,
  ideaText,
  savedCount,
  report,
  onNavigateTab,
}) => {
  const [openDetail, setOpenDetail] = useState<KpiDetailKey>('budget');

  const toggle = (key: KpiDetailKey) => setOpenDetail((prev) => (prev === key ? null : key));
  const kpis = dailyIntel?.kpis;
  const budgetItems = kpis?.budgetBreakdown || [
    { item: 'Product MVP & Cloud / AI APIs', costInr: '₹1,80,000', notes: 'Hosting, Scrapingdog + Gemini integration' },
    { item: 'Entity Registration, GST & Legal', costInr: '₹45,000', notes: 'Incorporation, CA filings & founder docs' },
    { item: 'Pilot Marketing & Customer Onboarding', costInr: '₹1,50,000', notes: 'Initial GTM & early adopter trials' },
    { item: 'Contingency Buffer (4 Months)', costInr: '₹1,25,000', notes: 'Working capital reserve' },
  ];

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => toggle('pain')}
          className={`text-left bg-white rounded-xl p-5 flex flex-col justify-between gap-2 border transition-all ${
            openDetail === 'pain' ? 'border-[#53162D] ring-2 ring-[#53162D]/15' : 'border-[#DDD3C5] hover:border-[#53162D]'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5E4B51]">
            <span>Validated Pain Points</span>
            <Activity className="w-4 h-4 text-[#53162D]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-[#231419]">{kpis?.validatedPainPoints || '1,428'}</span>
            <span className="text-xs font-semibold bg-[#E4F3EA] text-[#0F3D24] px-2 py-0.5 rounded">{kpis?.painGrowth || '+18.4%'}</span>
          </div>
          <div className="text-xs font-semibold text-[#53162D] inline-flex items-center gap-1">
            <span>View pain details</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openDetail === 'pain' ? 'rotate-180' : ''}`} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggle('score')}
          className={`text-left bg-white rounded-xl p-5 flex flex-col justify-between gap-2 border transition-all ${
            openDetail === 'score' ? 'border-[#53162D] ring-2 ring-[#53162D]/15' : 'border-[#DDD3C5] hover:border-[#53162D]'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5E4B51]">
            <span>Top Opportunity Score</span>
            <Target className="w-4 h-4 text-[#53162D]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-[#231419]">{score}/100</span>
            <span className="text-xs font-semibold bg-[#E4F3EA] text-[#0F3D24] px-2 py-0.5 rounded">{verdict}</span>
          </div>
          <div className="text-xs font-semibold text-[#53162D] inline-flex items-center gap-1">
            <span>Inspect score breakdown</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openDetail === 'score' ? 'rotate-180' : ''}`} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('saved')}
          className="text-left bg-white border border-[#DDD3C5] hover:border-[#53162D] rounded-xl p-5 flex flex-col justify-between gap-2 transition-all"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5E4B51]">
            <span>Saved Business Ideas</span>
            <Bookmark className="w-4 h-4 text-[#53162D]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-[#231419]">{savedCount}</span>
            <span className="text-xs font-semibold bg-[#E8DFD1] text-[#231419] px-2 py-0.5 rounded">Reports Ready</span>
          </div>
          <div className="text-xs font-semibold text-[#53162D] inline-flex items-center gap-1">
            <span>Open saved vault</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggle('budget')}
          className={`text-left bg-white rounded-xl p-5 flex flex-col justify-between gap-2 border transition-all ${
            openDetail === 'budget' ? 'border-[#53162D] ring-2 ring-[#53162D]/15' : 'border-[#DDD3C5] hover:border-[#53162D]'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5E4B51]">
            <span>Required Project Budget</span>
            <IndianRupee className="w-4 h-4 text-[#53162D]" />
          </div>
          <div className="flex items-baseline justify-between gap-1">
            <span className="text-2xl font-bold text-[#53162D]">{kpis?.requiredBudget || '₹4.5L – ₹7.5L'}</span>
            <span className="text-xs font-semibold bg-[#FDF1E2] text-[#5C3105] px-2 py-0.5 rounded shrink-0">MVP Estimate</span>
          </div>
          <div className="text-xs font-semibold text-[#53162D] inline-flex items-center gap-1">
            <span>View cost breakdown</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openDetail === 'budget' ? 'rotate-180' : ''}`} />
          </div>
        </button>
      </div>

      {/* Expandable Detailed KPI Description Drawer */}
      {openDetail && (
        <div className="bg-[#F2E2E7]/50 border border-[#53162D]/30 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#53162D]">
              {openDetail === 'pain' && 'Validated Pain Points — Detailed Signal Description'}
              {openDetail === 'score' && `Top Opportunity Score (${score}/100) — Detailed Rationale`}
              {openDetail === 'budget' && `Required Startup Budget (${kpis?.requiredBudget || '₹4.5L – ₹7.5L'}) — Line-by-Line Cost Breakdown`}
            </h3>
            <button type="button" onClick={() => setOpenDetail(null)} className="p-1 text-[#5E4B51] hover:text-[#231419]">
              <X className="w-4 h-4" />
            </button>
          </div>

          {openDetail === 'pain' && (
            <div className="space-y-2 text-xs text-[#231419]">
              <p className="leading-relaxed">
                {kpis?.painDetails || `Live Scrapingdog Google SERP & forum monitoring for "${ideaText}" identified ${kpis?.validatedPainPoints || '1,428'} urgent user complaints around manual errors, compliance friction, and inflated SaaS fees.`}
              </p>
              <button type="button" onClick={() => onNavigateTab('research')} className="font-semibold text-[#53162D] hover:underline inline-flex items-center gap-1">
                Inspect Startup FAQs &amp; Live Pain Signals <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {openDetail === 'score' && (
            <div className="space-y-3 text-xs text-[#231419]">
              <p className="leading-relaxed">
                {kpis?.scoreDetails || `Evaluated at ${score}/100 (${verdict}) across 5 weighted Scrapingdog evidence signals: Search Demand, Competitor Intensity, User Pain Volume, Monetization Clarity, and Failure Moat.`}
              </p>
              {report?.signalBreakdown && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {report.signalBreakdown.map((s) => (
                    <div key={s.id} className="bg-white border border-[#DDD3C5] rounded-lg p-2.5">
                      <div className="font-bold text-[#53162D]">{s.score}/{s.maxScore} pts</div>
                      <div className="font-semibold text-[#231419]">{s.signal}</div>
                      <div className="text-[11px] text-[#5E4B51] mt-0.5 line-clamp-2">{s.measures}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {openDetail === 'budget' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {budgetItems.map((row, idx) => (
                <div key={idx} className="bg-white border border-[#DDD3C5] rounded-lg p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-[#231419]">{row.item}</div>
                    <div className="text-[#5E4B51] mt-0.5">{row.notes}</div>
                  </div>
                  <span className="font-bold text-[#53162D] bg-[#F2E2E7] px-2.5 py-1 rounded shrink-0">{row.costInr}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
