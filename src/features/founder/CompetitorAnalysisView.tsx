import React, { useEffect, useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { founderApi } from '@/services/founderApi';
import { ensureCompetitorsDeep } from '@/services/dashboardPrefetch';
import { buildFallbackReport } from '@/services/fallbackReport';
import { CompetitorDeepDive } from '@/types/founder';
import { RealCompetitorExplorer } from './CompetitorDeepSections';
import { Swords, ExternalLink, Search, Sparkles, RefreshCw } from 'lucide-react';

export const CompetitorAnalysisView: React.FC = () => {
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const latestReport = useNeevStore((s) => s.latestReport);

  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const ideaText = activeIdea?.ideaText || 'B2B SaaS & Market Intelligence';
  const report = activeIdea?.report || latestReport || buildFallbackReport(ideaText);

  const [urlInput, setUrlInput] = useState('');
  const [scraping, setScraping] = useState(false);
  const [deepDive, setDeepDive] = useState<CompetitorDeepDive | null>(null);

  const cachedLandscape = useNeevStore((s) => s.competitorsByIdea[ideaText]);
  const setCompetitorsCache = useNeevStore((s) => s.setCompetitorsCache);

  const [loadingLandscape, setLoadingLandscape] = useState(false);
  const [landscapeError, setLandscapeError] = useState<string | null>(null);
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);

  const loadLandscape = async (targetIdea: string) => {
    setLoadingLandscape(true);
    setLandscapeError(null);
    try {
      const res = await founderApi.fetch15PlusCompetitors(targetIdea);
      setCompetitorsCache(targetIdea, res);
      if (res.competitors.length > 0) setSelectedCompId(res.competitors[0].id);
    } catch (err) {
      setLandscapeError(err instanceof Error ? err.message : 'Unable to load 15+ real competitors.');
    } finally {
      setLoadingLandscape(false);
    }
  };

  useEffect(() => {
    if (cachedLandscape) {
      if (!selectedCompId && cachedLandscape.competitors.length > 0) {
        setSelectedCompId(cachedLandscape.competitors[0].id);
      }
      return;
    }
    let cancelled = false;
    setLoadingLandscape(true);
    setLandscapeError(null);
    ensureCompetitorsDeep(ideaText)
      .then((res) => {
        if (cancelled) return;
        if (res.competitors.length > 0) setSelectedCompId(res.competitors[0].id);
      })
      .catch((err) => {
        if (!cancelled) setLandscapeError(err instanceof Error ? err.message : 'Unable to fetch competitors.');
      })
      .finally(() => {
        if (!cancelled) setLoadingLandscape(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ideaText, cachedLandscape, selectedCompId]);

  const handleAnalyzeUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = urlInput.trim();
    if (!target || scraping) return;
    setScraping(true);
    try {
      const normalized = target.startsWith('http') ? target : `https://${target}`;
      const res = await founderApi.analyzeCompetitorUrl(ideaText, normalized);
      setDeepDive(res);
    } finally {
      setScraping(false);
    }
  };

  return (
    <div className="space-y-6 text-[#231419]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDD3C5]">
        <div>
          <h1 className="text-2xl font-bold text-[#231419] flex items-center gap-2">
            <Swords className="w-6 h-6 text-[#53162D]" />
            <span>15+ Real Competitors &amp; Failed Startup Case Studies</span>
          </h1>
          <p className="text-sm text-[#5E4B51] mt-1">
            Active Thesis: <strong className="text-[#231419]">{ideaText}</strong> — click any startup to inspect its MVP, positioning &amp; failure post-mortems.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadLandscape(ideaText)}
          disabled={loadingLandscape}
          className="px-4 py-2 rounded-lg border border-[#DDD3C5] bg-white hover:bg-[#EFE8DC] text-xs font-semibold text-[#231419] inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#53162D] ${loadingLandscape ? 'animate-spin' : ''}`} />
          <span>{loadingLandscape ? 'Scanning 15+ Startups...' : 'Refresh Competitor Map'}</span>
        </button>
      </div>

      {landscapeError && (
        <div className="p-3 rounded-lg bg-[#FFDAD6]/40 border border-[#BA1A1A]/30 text-xs text-[#93000A]">
          {landscapeError}
        </div>
      )}

      {/* 15+ Real Competitors Interactive Explorer + 5-7 Failed Case Studies + PDFs */}
      <div className="bg-white border border-[#DDD3C5] rounded-xl p-5">
        {loadingLandscape && !cachedLandscape ? (
          <div className="py-12 text-center text-sm text-[#5E4B51]">
            Querying Scrapingdog India + Global SERP &amp; Gemini for 15+ real competitors and failed case studies...
          </div>
        ) : cachedLandscape ? (
          <RealCompetitorExplorer
            competitors={cachedLandscape.competitors}
            failedCases={cachedLandscape.failedCaseStudies}
            ideaText={ideaText}
            selectedId={selectedCompId}
            onSelect={setSelectedCompId}
          />
        ) : null}
      </div>

      {/* Live Scrapingdog URL Deep Dive */}
      <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#231419]">Live Competitor URL Teardown (Scrapingdog /scrape + Gemini)</h2>
          <p className="text-xs text-[#5E4B51]">Paste any competitor URL to extract live pricing traps, weaknesses, and your winning wedge.</p>
        </div>
        <form onSubmit={handleAnalyzeUrl} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="e.g. zoho.com/books or razorpay.com"
            className="flex-1 px-3.5 py-2 rounded-lg border border-[#DDD3C5] text-sm focus:border-[#53162D] focus:outline-none"
          />
          <button
            type="submit"
            disabled={scraping || !urlInput.trim()}
            className="px-4 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Search className={`w-4 h-4 ${scraping ? 'animate-spin' : ''}`} />
            <span>{scraping ? 'Scraping Competitor...' : 'Scrape & Expose Weakness'}</span>
          </button>
        </form>

        {deepDive && (
          <div className="p-4 rounded-xl bg-[#EFE8DC] border border-[#DDD3C5] space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-base text-[#231419]">{deepDive.competitorName}</strong>
              <span className="px-2 py-0.5 rounded bg-[#F2E2E7] text-[#53162D] font-semibold">Pricing: {deepDive.pricingModel}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-white border border-[#DDD3C5]">
                <span className="font-bold text-[#231419] block mb-1">Their Strengths:</span>
                <ul className="list-disc pl-4 space-y-1 text-[#5E4B51]">
                  {deepDive.keyStrengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="p-3 rounded-lg bg-white border border-[#DDD3C5]">
                <span className="font-bold text-[#BA1A1A] block mb-1">Exploitable Weaknesses:</span>
                <ul className="list-disc pl-4 space-y-1 text-[#5E4B51]">
                  {deepDive.exploitableWeaknesses.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#E4F3EA] text-[#0F3D24] font-semibold flex items-start gap-2">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Winning Wedge: {deepDive.winningWedge}</span>
            </div>
          </div>
        )}
      </div>

      {/* Phase 1 Tracked SERP Reference */}
      <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#5E4B51] uppercase">Phase 1 Top SERP Incumbents Snapshot</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report.competitors.map((comp, idx) => (
            <div key={idx} className="p-3.5 rounded-lg bg-[#EFE8DC] border border-[#DDD3C5] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-[#231419] truncate">{comp.name}</span>
                <a href={comp.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#53162D] hover:underline inline-flex items-center gap-1 shrink-0">
                  Source <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-[#5E4B51]">{comp.positioning}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
