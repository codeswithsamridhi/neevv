import React, { useEffect, useMemo, useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { founderApi } from '@/services/founderApi';
import { ensureDiscoveredOpportunities } from '@/services/dashboardPrefetch';
import { buildFallbackReport } from '@/services/fallbackReport';
import { DiscoveredOpportunity } from '@/types/founder';
import { Compass, Search, BookmarkPlus, ExternalLink, Check, ArrowRight, Briefcase, Sparkles } from 'lucide-react';

const SECTORS = ['B2B GST & RegTech India', 'Cold-Chain & Logistics SaaS', 'Specialty Clinic AI', 'Tier-2 D2C Quick Commerce', 'Export Carbon Accounting'];

export const DiscoverOpportunitiesView: React.FC = () => {
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const discovered = useNeevStore((s) => s.discoveredOpportunities);
  const setDiscovered = useNeevStore((s) => s.setDiscoveredOpportunities);
  const saveIdea = useNeevStore((s) => s.saveIdea);
  const setFounderTab = useNeevStore((s) => s.setFounderTab);

  const founderIdeas = useMemo(() => {
    const active = savedIdeas.find((i) => i.id === activeIdeaId);
    const ordered = active ? [active, ...savedIdeas.filter((i) => i.id !== active.id)] : savedIdeas;
    return ordered.map((i) => i.ideaText).filter(Boolean);
  }, [savedIdeas, activeIdeaId]);

  const founderIdeasKey = founderIdeas.slice(0, 4).join('|');
  const [sectorInput, setSectorInput] = useState(SECTORS[0]);
  const [loading, setLoading] = useState(false);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [apisUsed, setApisUsed] = useState<string[]>([]);

  const handleDiscover = async (targetSector?: string) => {
    const query = (targetSector || sectorInput).trim();
    if (!query || loading) return;
    if (targetSector) setSectorInput(targetSector);
    setLoading(true);
    try {
      const res = await founderApi.discoverOpportunities(query, founderIdeas);
      setDiscovered(res.opportunities);
      setApisUsed(res.apisTriggered);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (discovered.length > 0) return;
    let cancelled = false;
    const ideaList = founderIdeasKey ? founderIdeasKey.split('|').filter(Boolean) : [];
    const defaultSector = ideaList[0] || SECTORS[0];
    setLoading(true);
    ensureDiscoveredOpportunities(defaultSector, ideaList)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [founderIdeasKey, discovered.length]);

  const handleSaveOpportunity = (opp: DiscoveredOpportunity) => {
    const baseReport = buildFallbackReport(opp.title);
    baseReport.workingScore = opp.score;
    baseReport.verdict = opp.score >= 70 ? 'BUILD IT' : 'PIVOT HARD';
    baseReport.whatToDoNext = `Discovered Gap: ${opp.painEvidence}`;
    saveIdea({
      id: opp.id,
      title: opp.title,
      ideaText: opp.title,
      industry: opp.industry,
      score: opp.score,
      verdict: baseReport.verdict,
      savedAt: new Date().toLocaleDateString(),
      report: baseReport,
    });
    setSavedIds((prev) => ({ ...prev, [opp.id]: true }));
  };

  return (
    <div className="space-y-6 text-[#231419]">
      <div className="pb-4 border-b border-[#DDD3C5]">
        <h1 className="text-2xl font-bold text-[#231419] flex items-center gap-2">
          <Compass className="w-6 h-6 text-[#53162D]" />
          <span>Discover Personalized Opportunities &amp; LinkedIn Startup Jobs</span>
        </h1>
        <p className="text-sm text-[#5E4B51] mt-1">
          Predicted niches adapt automatically to the ideas you discussed, paired with live LinkedIn startup job posts via Scrapingdog.
        </p>
      </div>

      {/* Personalization Context Banner */}
      <div className="bg-[#F2E2E7]/60 border border-[#53162D]/25 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs space-y-1">
          <div className="font-bold text-[#53162D] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>Adapted From Your Discussed Founder Ideas ({founderIdeas.length})</span>
          </div>
          <p className="text-[#5E4B51]">
            {founderIdeas.length > 0
              ? founderIdeas.slice(0, 2).join(' • ')
              : 'Discuss an idea in Phase 1 to personalize predictions and linked startup roles.'}
          </p>
        </div>
        {founderIdeas[0] && (
          <button
            type="button"
            onClick={() => handleDiscover(founderIdeas[0].slice(0, 70))}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-semibold shrink-0 disabled:opacity-50"
          >
            Re-Match My Ideas
          </button>
        )}
      </div>

      {/* Search & Sector Chips */}
      <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {SECTORS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => handleDiscover(sec)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                sectorInput === sec ? 'bg-[#53162D] text-white border-[#53162D]' : 'bg-[#EFE8DC] text-[#5E4B51] border-[#DDD3C5] hover:text-[#231419]'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleDiscover(); }} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={sectorInput}
            onChange={(e) => setSectorInput(e.target.value)}
            placeholder="Enter any sector, workflow, or niche..."
            className="flex-1 px-3.5 py-2 rounded-lg border border-[#DDD3C5] text-sm focus:border-[#53162D] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Search className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Scanning Web & LinkedIn Jobs...' : 'Scan Live Opportunities'}</span>
          </button>
        </form>

        {apisUsed.length > 0 && (
          <div className="text-xs font-mono text-[#53162D]">
            Active Feed: {apisUsed.join(' • ')}
          </div>
        )}
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {discovered.map((opp) => {
          const isSaved = savedIds[opp.id];
          return (
            <article key={opp.id} className="bg-white border border-[#DDD3C5] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#53162D] transition-colors">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F2E2E7] text-[#53162D]">{opp.industry}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#E4F3EA] text-[#0F3D24]">Score: {opp.score}/100</span>
                </div>
                <h3 className="text-base font-bold text-[#231419]">{opp.title}</h3>
                <p className="text-xs text-[#5E4B51] leading-relaxed">{opp.painEvidence}</p>

                {/* Attached LinkedIn Startup Job Opening */}
                {opp.linkedinJob && (
                  <div className="p-3 rounded-lg bg-[#EFE8DC] border border-[#DDD3C5] space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#53162D]">
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5" /> Similar Startup Hiring (LinkedIn)
                      </span>
                      <span className="text-[#5E4B51] font-normal">{opp.linkedinJob.location}</span>
                    </div>
                    <div className="text-xs font-semibold text-[#231419]">
                      {opp.linkedinJob.roleTitle} — <span className="text-[#5E4B51]">{opp.linkedinJob.company}</span>
                    </div>
                    <a
                      href={opp.linkedinJob.jobUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-[#53162D] hover:underline inline-flex items-center gap-1"
                    >
                      View &amp; Apply on LinkedIn <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#DDD3C5]">
                <a href={opp.sourceUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#53162D] hover:underline inline-flex items-center gap-1">
                  Proof Source <ExternalLink className="w-3 h-3" />
                </a>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveOpportunity(opp)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border ${
                      isSaved ? 'bg-[#E4F3EA] text-[#0F3D24] border-[#1B5E3A]/30' : 'bg-[#EFE8DC] text-[#231419] border-[#DDD3C5] hover:bg-[#DDD3C5]'
                    }`}
                  >
                    {isSaved ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5 text-[#53162D]" />}
                    <span>{isSaved ? 'Saved' : 'Save Idea'}</span>
                  </button>

                  {isSaved && (
                    <button
                      type="button"
                      onClick={() => setFounderTab('assistant')}
                      className="px-3 py-1.5 rounded-lg bg-[#53162D] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <span>Assistant</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
