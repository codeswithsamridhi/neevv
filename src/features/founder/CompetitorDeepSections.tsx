import React, { useState } from 'react';
import { RealCompetitorProfile, FailedStartupCase } from '@/types/founder';
import { useNeevStore } from '@/store/useNeevStore';
import { founderApi } from '@/services/founderApi';
import { exportCompetitorStudyPdf, exportFailedStartupPdf } from './competitorPdfExport';
import { CompetitorStudyModal } from './CompetitorStudyModal';
import {
  ExternalLink, Layers, Sparkles, GitCompare, Skull, ShieldAlert,
  ShieldCheck, MapPin, FileDown, BookOpen,
} from 'lucide-react';

interface CompetitorExplorerProps {
  competitors: RealCompetitorProfile[];
  failedCases: FailedStartupCase[];
  ideaText: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const RealCompetitorExplorer: React.FC<CompetitorExplorerProps> = ({
  competitors,
  failedCases,
  ideaText,
  selectedId,
  onSelect,
}) => {
  const [modalComp, setModalComp] = useState<RealCompetitorProfile | null>(null);
  const [modalFail, setModalFail] = useState<FailedStartupCase | null>(null);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);
  const caseStudiesByKey = useNeevStore((s) => s.caseStudiesByKey);
  const setCaseStudyCache = useNeevStore((s) => s.setCaseStudyCache);
  const selected = competitors.find((c) => c.id === selectedId) || competitors[0] || null;

  const downloadCompetitorPdf = async (comp: RealCompetitorProfile) => {
    const key = `comp:${comp.name}:${ideaText.slice(0, 40)}`;
    let study = caseStudiesByKey[key];
    if (!study) {
      setPdfBusyId(comp.id);
      try {
        study = await founderApi.fetchDeepCaseStudy(comp.name, ideaText, false, { ...comp });
        setCaseStudyCache(key, study);
      } catch { /* fallback to base PDF */ } finally { setPdfBusyId(null); }
    }
    exportCompetitorStudyPdf(comp, ideaText, study);
  };

  const downloadFailedPdf = async (item: FailedStartupCase) => {
    const key = `fail:${item.name}:${ideaText.slice(0, 40)}`;
    let study = caseStudiesByKey[key];
    if (!study) {
      setPdfBusyId(item.id);
      try {
        study = await founderApi.fetchDeepCaseStudy(item.name, ideaText, true, { ...item });
        setCaseStudyCache(key, study);
      } catch { /* fallback to base PDF */ } finally { setPdfBusyId(null); }
    }
    exportFailedStartupPdf(item, ideaText, study);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#231419]">
            Real Similar Businesses ({competitors.length} Verified Companies)
          </h2>
          <span className="text-xs text-[#5E4B51]">Click any startup to open its full study &amp; PDF export</span>
        </div>

        {/* Quick Selected Summary Banner */}
        {selected && (
          <div className="bg-[#F2E2E7]/60 border-2 border-[#53162D] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-[#231419]">{selected.name}</h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white border border-[#DDD3C5] text-[#5E4B51] inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#53162D]" /> {selected.hq}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#FFDAD6] text-[#93000A]">
                  {selected.threatLevel} Threat
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalComp(selected)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#53162D] text-[#53162D] hover:bg-[#F2E2E7] text-xs font-bold inline-flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Full Study</span>
                </button>
                <button
                  type="button"
                  disabled={pdfBusyId === selected.id}
                  onClick={() => downloadCompetitorPdf(selected)}
                  className="px-3 py-1.5 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{pdfBusyId === selected.id ? 'Preparing PDF...' : 'Study PDF'}</span>
                </button>
                <a
                  href={selected.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#6B213D] hover:bg-[#53162D] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <span>Visit Site</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-white border border-[#DDD3C5] rounded-lg p-3.5 space-y-1.5">
                <div className="font-bold text-[#53162D] flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> Original MVP</div>
                <p className="text-[#231419] leading-relaxed">{selected.mvp}</p>
              </div>
              <div className="bg-white border border-[#DDD3C5] rounded-lg p-3.5 space-y-1.5">
                <div className="font-bold text-[#53162D] flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Known For</div>
                <p className="text-[#231419] leading-relaxed">{selected.knownFor}</p>
              </div>
              <div className="bg-white border border-[#DDD3C5] rounded-lg p-3.5 space-y-1.5">
                <div className="font-bold text-[#0F3D24] flex items-center gap-1.5"><GitCompare className="w-3.5 h-3.5" /> How Different</div>
                <p className="text-[#231419] leading-relaxed">{selected.howDifferent}</p>
              </div>
            </div>
          </div>
        )}

        {/* 15+ Clickable Startup Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {competitors.map((comp, idx) => {
            const isSelected = selected?.id === comp.id;
            return (
              <div
                key={comp.id || idx}
                onClick={() => { onSelect(comp.id); setModalComp(comp); }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') { onSelect(comp.id); setModalComp(comp); } }}
                className={`cursor-pointer p-3.5 rounded-xl border transition-all space-y-2 ${
                  isSelected
                    ? 'bg-[#53162D] text-white border-[#53162D] shadow-sm'
                    : 'bg-[#F6F1E9] hover:bg-white text-[#231419] border-[#DDD3C5] hover:border-[#53162D]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm truncate">{idx + 1}. {comp.name}</span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded shrink-0 ${isSelected ? 'bg-white/20 text-white' : 'bg-[#F2E2E7] text-[#53162D]'}`}>
                    {comp.threatLevel}
                  </span>
                </div>
                <p className={`text-xs line-clamp-2 ${isSelected ? 'text-[#F2E2E7]' : 'text-[#5E4B51]'}`}>{comp.knownFor}</p>
                <div className={`text-[11px] font-semibold flex items-center justify-between ${isSelected ? 'text-white/90' : 'text-[#53162D]'}`}>
                  <span>{comp.hq}</span>
                  <span>Open Study &amp; PDF →</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5–7 Failed Startups Detailed Case Studies + Click to Open Study / Download PDF */}
      {failedCases.length > 0 && (
        <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#231419] flex items-center gap-2">
              <Skull className="w-5 h-5 text-[#BA1A1A]" />
              <span>Failed Startups Case Studies ({failedCases.length} Real Post-Mortems)</span>
            </h2>
            <p className="text-xs text-[#5E4B51] mt-0.5">
              Click any failed startup to open its full post-mortem study or download its PDF report.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {failedCases.map((item) => (
              <article
                key={item.id}
                onClick={() => setModalFail(item)}
                className="cursor-pointer rounded-xl border border-[#FFDAD6] hover:border-[#93000A] bg-[#FFF8F7] p-4 space-y-3 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#93000A]">{item.name}</h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#FFDAD6] text-[#93000A]">
                    {item.years} • Burned {item.fundingBurned}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#5E4B51] flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#BA1A1A] shrink-0" />
                  <span>Failure Zone: {item.whereFailed}</span>
                </div>
                <p className="text-xs text-[#231419] leading-relaxed bg-white p-3 rounded-lg border border-[#DDD3C5]">
                  <strong className="block text-[#93000A] mb-1">Why They Failed (Case Study):</strong>
                  {item.detailedCaseStudy}
                </p>
                <p className="text-xs text-[#0F3D24] leading-relaxed bg-[#E4F3EA] p-3 rounded-lg border border-[#1B5E3A]/20">
                  <strong className="flex items-center gap-1 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> How We Avoid This Mistake:
                  </strong>
                  {item.howToAvoid}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-bold text-[#93000A]">Open Detailed Post-Mortem →</span>
                  <button
                    type="button"
                    disabled={pdfBusyId === item.id}
                    onClick={(e) => { e.stopPropagation(); downloadFailedPdf(item); }}
                    className="px-3 py-1 rounded-lg bg-[#93000A] hover:bg-[#720007] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{pdfBusyId === item.id ? 'Generating...' : 'PDF'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <CompetitorStudyModal
        competitor={modalComp}
        failedCase={modalFail}
        ideaText={ideaText}
        onClose={() => { setModalComp(null); setModalFail(null); }}
      />
    </div>
  );
};
