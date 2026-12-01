import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { useNeevStore } from '@/store/useNeevStore';
import { founderApi } from '@/services/founderApi';
import { ensureDailyIntel } from '@/services/dashboardPrefetch';
import { exportPhase1ReportToPdf } from '@/features/phase1/pdfExport';
import { DashboardKpiSection } from './DashboardKpiSection';
import { DashboardBottomGrid } from './DashboardBottomGrid';
import { Search, ArrowRight, RefreshCw, FileDown, Scale } from 'lucide-react';

export const FounderDashboardHome: React.FC = () => {
  const user = useNeevStore((s) => s.user);
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const latestReport = useNeevStore((s) => s.latestReport);
  const dailyIntel = useNeevStore((s) => s.dailyIntel);
  const setDailyIntel = useNeevStore((s) => s.setDailyIntel);
  const setFounderTab = useNeevStore((s) => s.setFounderTab);
  const selectSavedIdea = useNeevStore((s) => s.selectSavedIdea);
  const launchAssistantFromRecommendation = useNeevStore((s) => s.launchAssistantFromRecommendation);

  const [refreshing, setRefreshing] = useState(false);
  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const ideaText = activeIdea?.ideaText || 'B2B Compliance & GST Reconciliation SaaS for Indian SMBs';
  const score = activeIdea?.score ?? latestReport?.workingScore ?? 68;
  const verdict = activeIdea?.verdict ?? latestReport?.verdict ?? 'PIVOT HARD';

  const loadIntel = async () => {
    setRefreshing(true);
    try {
      const data = await founderApi.fetchDailyIntel(ideaText, verdict, score);
      setDailyIntel(data);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!dailyIntel) {
      setRefreshing(true);
      ensureDailyIntel(ideaText, verdict, score).finally(() => setRefreshing(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ideaText]);

  const reportToUse = activeIdea?.report || latestReport;

  return (
    <div className="space-y-8 text-[#231419]">
      {/* Welcome Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DDD3C5]">
        <div className="max-w-2xl space-y-1">
          <span className="text-xs font-semibold text-[#53162D] uppercase tracking-wide">
            Founder Intelligence Workspace • Daily Scrapingdog Sync
          </span>
          <h1 className="text-3xl font-bold text-[#231419]">
            Welcome back, {(user?.name || 'Founder').split(' ')[0]}
          </h1>
          <p className="text-sm text-[#5E4B51]">
            Every great company starts with a hard truth. Here is your live daily market analysis, rising trends, and finalized startup brief.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setFounderTab('assistant')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#DDD3C5] hover:bg-[#EFE8DC] text-sm font-semibold text-[#231419] transition-colors"
          >
            <Scale className="w-4 h-4 text-[#53162D]" />
            <span>Open Startup Assistant</span>
          </button>
          <button
            type="button"
            onClick={() => setFounderTab('discover')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-sm font-semibold text-white transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>Discover New Opportunities</span>
          </button>
        </div>
      </section>

      {/* Brief of Finalized Idea & Daily Market Analysis Pulse */}
      <section className="bg-white border border-[#DDD3C5] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F2E2E7] text-[#53162D]">ACTIVE IDEA BRIEF</span>
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#E4F3EA] text-[#0F3D24]">Score: {score}/100</span>
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#FDF1E2] text-[#5C3105]">Verdict: {verdict}</span>
          </div>
          <h2 className="text-lg font-bold text-[#231419]">{ideaText}</h2>
          <p className="text-xs text-[#5E4B51] leading-relaxed">
            <strong>Daily Market Pulse:</strong> {dailyIntel?.dailySummary || 'Syncing live Scrapingdog daily market summary...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadIntel}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDD3C5] hover:bg-[#EFE8DC] text-xs font-semibold text-[#231419]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Daily Pulse</span>
          </button>
          {reportToUse && (
            <button
              type="button"
              onClick={() => exportPhase1ReportToPdf(reportToUse, ideaText)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#6B213D] text-white hover:bg-[#53162D] text-xs font-semibold"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Startup Report PDF</span>
            </button>
          )}
        </div>
      </section>

      {/* 4 Interactive KPI Cards + Expandable Cost/Score/Pain Details */}
      <DashboardKpiSection
        dailyIntel={dailyIntel}
        score={score}
        verdict={verdict}
        ideaText={ideaText}
        savedCount={savedIdeas.length}
        report={reportToUse}
        onNavigateTab={setFounderTab}
      />

      {/* Two-Column Grid: Market Demand Bar Chart + Rising Trends */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <article className="lg:col-span-7 bg-white border border-[#DDD3C5] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-[#231419]">Market Demand vs. Incumbent Saturation</h2>
              <p className="text-xs text-[#5E4B51]">Live tracked search velocity vs competitor density across Indian verticals</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#5E4B51]">
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#53162D]" />Demand</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#B84A24]" />Competition</span>
            </div>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyIntel?.verticalDemandChart || []}>
                <XAxis dataKey="vertical" tick={{ fontSize: 11, fill: '#5E4B51' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5E4B51' }} domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="demand" fill="#53162D" radius={[4, 4, 0, 0]} name="Demand Signal" />
                <Bar dataKey="competition" fill="#B84A24" radius={[4, 4, 0, 0]} name="Competition" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-xs text-[#5E4B51] pt-2 border-t border-[#DDD3C5]">
            <span>Deep-dive 5-signal evidence available in Market Research</span>
            <button type="button" onClick={() => setFounderTab('research')} className="inline-flex items-center gap-1 font-semibold text-[#53162D] hover:underline">
              Full Breakdown <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </article>

        <article className="lg:col-span-5 bg-white border border-[#DDD3C5] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#231419]">Rising Trends</h2>
              <p className="text-xs text-[#5E4B51]">Fastest growing founder problem spaces today</p>
            </div>
            <button type="button" onClick={() => setFounderTab('discover')} className="text-xs font-semibold text-[#53162D] hover:underline">
              Explore all
            </button>
          </div>

          <div className="divide-y divide-[#DDD3C5]">
            {(dailyIntel?.trendingIndustries || []).map((t, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#231419]">{t.name}</div>
                  <div className="text-xs text-[#5E4B51]">{t.meta}</div>
                </div>
                <span className="text-xs font-semibold bg-[#E4F3EA] text-[#0F3D24] px-2 py-0.5 rounded shrink-0">{t.growth}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Startup Reports & Saved Ideas Bottom Grid */}
      <DashboardBottomGrid
        savedIdeas={savedIdeas}
        dailyIntel={dailyIntel}
        score={score}
        onSelectSaved={selectSavedIdea}
        onNavigateTab={setFounderTab}
        onApplyRecommendation={launchAssistantFromRecommendation}
      />
    </div>
  );
};
