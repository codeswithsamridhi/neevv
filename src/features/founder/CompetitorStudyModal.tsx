import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  BarChart, Bar, Cell,
} from 'recharts';
import { FailedStartupCase, RealCompetitorProfile } from '@/types/founder';
import { useNeevStore } from '@/store/useNeevStore';
import { founderApi } from '@/services/founderApi';
import { exportCompetitorStudyPdf, exportFailedStartupPdf } from './competitorPdfExport';
import {
  X, FileDown, ExternalLink, Layers, Sparkles, GitCompare,
  ShieldAlert, ShieldCheck, BookOpen, BarChart3,
} from 'lucide-react';

interface CompetitorStudyModalProps {
  competitor: RealCompetitorProfile | null;
  failedCase: FailedStartupCase | null;
  ideaText: string;
  onClose: () => void;
}

export const CompetitorStudyModal: React.FC<CompetitorStudyModalProps> = ({
  competitor,
  failedCase,
  ideaText,
  onClose,
}) => {
  const targetName = competitor?.name || failedCase?.name || '';
  const isFailed = Boolean(failedCase);
  const cacheKey = `${isFailed ? 'fail' : 'comp'}:${targetName}:${ideaText.slice(0, 40)}`;
  const cachedStudy = useNeevStore((s) => s.caseStudiesByKey[cacheKey]);
  const setCaseStudyCache = useNeevStore((s) => s.setCaseStudyCache);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!targetName || cachedStudy) return;
    let cancelled = false;
    setLoading(true);
    const summary = competitor
      ? { hq: competitor.hq, mvp: competitor.mvp, knownFor: competitor.knownFor, howDifferent: competitor.howDifferent, businessModel: competitor.businessModel, playbookToWin: competitor.playbookToWin }
      : { years: failedCase?.years, fundingBurned: failedCase?.fundingBurned, whereFailed: failedCase?.whereFailed, howToAvoid: failedCase?.howToAvoid };

    founderApi
      .fetchDeepCaseStudy(targetName, ideaText, isFailed, summary)
      .then((res) => { if (!cancelled) setCaseStudyCache(cacheKey, res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [targetName, ideaText, isFailed, cacheKey, cachedStudy, competitor, failedCase, setCaseStudyCache]);

  if (!competitor && !failedCase) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="bg-white border border-[#DDD3C5] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6 text-[#231419]">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#DDD3C5]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded ${failedCase ? 'bg-[#FFDAD6] text-[#93000A]' : 'bg-[#F2E2E7] text-[#53162D]'}`}>
                {failedCase ? 'FAILURE POST-MORTEM STUDY' : 'SIMILAR STARTUP CASE STUDY'}
              </span>
              {cachedStudy && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-[#E4F3EA] text-[#0F3D24] inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" /> {cachedStudy.wordCount.toLocaleString()} Words • Deep Report
                </span>
              )}
            </div>
            <h3 className="text-2xl font-bold mt-2">{targetName}</h3>
            <p className="text-xs text-[#5E4B51] mt-0.5">
              {competitor ? `${competitor.hq} • Threat: ${competitor.threatLevel}` : `${failedCase?.years} • Burned ${failedCase?.fundingBurned} • ${failedCase?.whereFailed}`}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#5E4B51] hover:bg-[#EFE8DC]" aria-label="Close study">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Snapshot Summary */}
        {competitor && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F6F1E9] border border-[#DDD3C5] space-y-1">
              <div className="font-bold text-[#53162D] flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> Original MVP</div>
              <p className="leading-relaxed">{competitor.mvp}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F6F1E9] border border-[#DDD3C5] space-y-1">
              <div className="font-bold text-[#53162D] flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Known For</div>
              <p className="leading-relaxed">{competitor.knownFor}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#E4F3EA]/50 border border-[#1B5E3A]/20 space-y-1">
              <div className="font-bold text-[#0F3D24] flex items-center gap-1.5"><GitCompare className="w-3.5 h-3.5" /> How Different</div>
              <p className="leading-relaxed">{competitor.howDifferent}</p>
            </div>
          </div>
        )}

        {failedCase && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#FFF8F7] border border-[#FFDAD6] space-y-1">
              <div className="font-bold text-[#93000A] flex items-center gap-1.5"><ShieldAlert className="w-4 h-4" /> Core Failure Summary</div>
              <p className="leading-relaxed">{failedCase.detailedCaseStudy}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#E4F3EA] border border-[#1B5E3A]/25 space-y-1">
              <div className="font-bold text-[#0F3D24] flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> How to Avoid</div>
              <p className="leading-relaxed">{failedCase.howToAvoid}</p>
            </div>
          </div>
        )}

        {/* Visual Charts + 1,000+ Word Structured Case Study */}
        {loading && !cachedStudy ? (
          <div className="p-8 rounded-xl bg-[#F6F1E9] border border-[#DDD3C5] text-center space-y-2 animate-pulse">
            <BarChart3 className="w-6 h-6 text-[#53162D] mx-auto" />
            <div className="text-sm font-semibold text-[#231419]">Generating 1,000+ Word Deep Case Study &amp; Visual Metrics...</div>
            <div className="text-xs text-[#5E4B51]">Querying Scrapingdog SERP + Gemini analytical dossier</div>
          </div>
        ) : cachedStudy ? (
          <div className="space-y-5">
            {/* Dual Visual Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#F6F1E9] border border-[#DDD3C5] space-y-2">
                <div className="text-xs font-bold text-[#53162D]">{cachedStudy.headlineMetricLabel}</div>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={cachedStudy.timelineMetrics}>
                      <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#5E4B51' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#5E4B51' }} domain={[0, 100]} />
                      <Tooltip />
                      <Area type="monotone" dataKey="primaryMetric" name={isFailed ? 'Capital Burn / Scale' : 'Market Scale'} stroke={isFailed ? '#BA1A1A' : '#53162D'} fill={isFailed ? '#FFDAD6' : '#F2E2E7'} strokeWidth={2} />
                      <Area type="monotone" dataKey="efficiencyScore" name="Unit Efficiency" stroke="#1B5E3A" fill="#E4F3EA" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F6F1E9] border border-[#DDD3C5] space-y-2">
                <div className="text-xs font-bold text-[#53162D]">Strategic Execution Pillar Scores (0–100)</div>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cachedStudy.pillarScores} layout="vertical" margin={{ left: 20 }}>
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="pillar" width={92} tick={{ fontSize: 10, fill: '#231419' }} />
                      <Tooltip />
                      <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                        {cachedStudy.pillarScores.map((_, idx) => (
                          <Cell key={idx} fill={isFailed && idx % 2 === 1 ? '#BA1A1A' : '#53162D'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Full 1,000+ Word Structured Chapters */}
            <div className="space-y-3">
              {cachedStudy.sections.map((sec, idx) => (
                <section key={idx} className="p-4 rounded-xl bg-[#F6F1E9] border border-[#DDD3C5] space-y-1.5">
                  <h4 className="text-sm font-bold text-[#53162D]">{sec.title}</h4>
                  <p className="text-xs text-[#5E4B51] leading-relaxed whitespace-pre-line">{sec.body}</p>
                </section>
              ))}
            </div>
          </div>
        ) : null}

        {/* Sticky Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DDD3C5]">
          {competitor ? (
            <a href={competitor.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#53162D] hover:underline inline-flex items-center gap-1">
              <span>Visit Official Site</span> <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="text-xs text-[#5E4B51]">Verified Failure Case Study Archive</span>
          )}

          <button
            type="button"
            onClick={() =>
              competitor
                ? exportCompetitorStudyPdf(competitor, ideaText, cachedStudy)
                : failedCase && exportFailedStartupPdf(failedCase, ideaText, cachedStudy)
            }
            className="px-4 py-2.5 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <FileDown className="w-4 h-4" />
            <span>{cachedStudy ? `Download Full ${cachedStudy.wordCount}+ Word PDF` : 'Download Case Study PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
