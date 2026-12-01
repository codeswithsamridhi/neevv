import React, { useEffect, useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { exportPhase1ReportToPdf } from '@/features/phase1/pdfExport';
import { buildFallbackReport } from '@/services/fallbackReport';
import { founderApi } from '@/services/founderApi';
import { ensureMarketDeepDive } from '@/services/dashboardPrefetch';
import { MarketDeepDivePanel } from './MarketDeepDivePanel';
import { MarketChartsAndFaqSection } from './MarketChartsAndFaqSection';
import { LineChart, ExternalLink, FileDown, ShieldCheck } from 'lucide-react';

export const MarketResearchView: React.FC = () => {
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const latestReport = useNeevStore((s) => s.latestReport);

  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const ideaText = activeIdea?.ideaText || 'Startup Market Opportunity Evaluation';
  const report = activeIdea?.report || latestReport || buildFallbackReport(ideaText);

  const cachedDeep = useNeevStore((s) => s.marketDeepDiveByIdea[ideaText]);
  const setMarketDeepDiveCache = useNeevStore((s) => s.setMarketDeepDiveCache);

  const [loadingDeep, setLoadingDeep] = useState(false);
  const [deepError, setDeepError] = useState<string | null>(null);

  const loadMarketDeepDive = async (targetIdea: string) => {
    setLoadingDeep(true);
    setDeepError(null);
    try {
      const res = await founderApi.fetchMarketDeepDive(targetIdea);
      setMarketDeepDiveCache(targetIdea, res);
    } catch (err) {
      setDeepError(err instanceof Error ? err.message : 'Unable to fetch deep India market intel.');
    } finally {
      setLoadingDeep(false);
    }
  };

  useEffect(() => {
    if (cachedDeep) return;
    let cancelled = false;
    setLoadingDeep(true);
    setDeepError(null);
    ensureMarketDeepDive(ideaText)
      .catch((err) => {
        if (!cancelled) setDeepError(err instanceof Error ? err.message : 'Unable to fetch market sizing.');
      })
      .finally(() => {
        if (!cancelled) setLoadingDeep(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ideaText, cachedDeep]);

  return (
    <div className="space-y-6 text-[#231419]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDD3C5]">
        <div>
          <h1 className="text-2xl font-bold text-[#231419] flex items-center gap-2">
            <LineChart className="w-6 h-6 text-[#53162D]" />
            <span>Market Research &amp; India Sizing</span>
          </h1>
          <p className="text-sm text-[#5E4B51] mt-1">
            Active Thesis: <strong className="text-[#231419]">{ideaText}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportPhase1ReportToPdf(report, ideaText)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-sm font-semibold shrink-0"
        >
          <FileDown className="w-4 h-4" />
          <span>Export Research PDF</span>
        </button>
      </div>

      {/* Verdict Summary Banner */}
      <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-[#53162D] text-white">
              Score: {report.workingScore}/100
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-[#E4F3EA] text-[#0F3D24]">
              {report.verdict}
            </span>
            <span className="text-xs font-medium text-[#5E4B51] inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#53162D]" />
              {report.confidenceLevel}
            </span>
          </div>
          <p className="text-sm text-[#231419] font-medium pt-1">{report.whatToDoNext}</p>
        </div>
      </div>

      {/* Deep INR Market Size, Budget Recognition & Funded Startups */}
      <MarketDeepDivePanel
        data={cachedDeep || null}
        loading={loadingDeep}
        error={deepError}
        onRefresh={() => loadMarketDeepDive(ideaText)}
      />

      {/* 5 Signals Table */}
      <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-4">
        <h2 className="text-base font-bold text-[#231419]">Transparent Opportunity Score Signals</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report.signalBreakdown.map((sig) => (
            <div key={sig.id} className="p-4 rounded-lg bg-[#EFE8DC] border border-[#DDD3C5] space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-[#231419]">{sig.signal}</span>
                <span className="font-bold text-[#53162D]">{sig.score}/{sig.maxScore}</span>
              </div>
              <div className="w-full h-1.5 bg-[#DDD3C5] rounded-full overflow-hidden">
                <div className="h-full bg-[#53162D] rounded-full" style={{ width: `${(sig.score / sig.maxScore) * 100}%` }} />
              </div>
              <p className="text-xs text-[#5E4B51]">{sig.measures}</p>
              <a href={sig.evidenceUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#53162D] hover:underline inline-flex items-center gap-1">
                {sig.source}: {sig.evidenceLabel} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Demand Slope Explanation, Interactive Pie Slices, Similar Startup FAQs & AI Q&A */}
      <MarketChartsAndFaqSection report={report} ideaText={ideaText} />
    </div>
  );
};
