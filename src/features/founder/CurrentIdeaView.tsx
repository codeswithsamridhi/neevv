import React, { useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { exportPhase1ReportToPdf } from '@/features/phase1/pdfExport';
import { exportPhase2DocToPdf } from '@/features/phase2/pdfDocExport';
import {
  FolderCheck, CheckCircle2, Clock, FileDown, MessageSquare,
  FileSignature, Palette, Megaphone, ArrowRight, Save, Check, Sparkles,
} from 'lucide-react';

export const CurrentIdeaView: React.FC = () => {
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const latestReport = useNeevStore((s) => s.latestReport);
  const phase2Result = useNeevStore((s) => s.phase2Result);
  const phase3Result = useNeevStore((s) => s.phase3Result);
  const phase4Result = useNeevStore((s) => s.phase4Result);
  const lockedBrandName = useNeevStore((s) => s.lockedBrandName);

  const discussIdeaInPhase1 = useNeevStore((s) => s.discussIdeaInPhase1);
  const openAssistantPhase = useNeevStore((s) => s.openAssistantPhase);
  const saveAssistantProgress = useNeevStore((s) => s.saveAssistantProgress);

  const [justSaved, setJustSaved] = useState(false);

  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const ideaText = activeIdea?.ideaText || 'Pitch or select a saved startup idea to begin tracking phases.';
  const report = activeIdea?.report || latestReport;
  const p2 = activeIdea?.phase2Result || phase2Result;
  const p3 = activeIdea?.phase3Result || phase3Result;
  const p4 = activeIdea?.phase4Result || phase4Result;
  const brand = activeIdea?.lockedBrandName || lockedBrandName || 'Pending Brand Name';

  const stages = [
    { id: 'p1' as const, num: '01', label: 'Idea Analysis & PDF Verdict', desc: 'Discuss pain points & score', done: Boolean(report), icon: CheckCircle2 },
    { id: 'p2' as const, num: '02', label: 'Name Locked & Legal Docs', desc: 'Entity setup & domains', done: Boolean(p2), icon: FileSignature },
    { id: 'p3' as const, num: '03', label: 'Brand Kit & Launch Plan', desc: 'Colors, positioning & sprint', done: Boolean(p3), icon: Palette },
    { id: 'p4' as const, num: '04', label: 'Social Campaigns', desc: 'IG, X & FB growth playbook', done: Boolean(p4), icon: Megaphone },
  ];

  const completedCount = stages.filter((s) => s.done).length;
  const progressPct = Math.round((completedCount / 4) * 100);

  const handleStageClick = (stageId: 'p1' | 'p2' | 'p3' | 'p4') => {
    if (stageId === 'p1') {
      if (activeIdea) discussIdeaInPhase1(activeIdea.id);
      return;
    }
    openAssistantPhase(activeIdea?.id || null, stageId);
  };

  const handleSaveProgress = () => {
    saveAssistantProgress();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  return (
    <div className="space-y-6 text-[#231419]">
      {/* Spacious Hero Header Card */}
      <div className="bg-white border border-[#DDD3C5] rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#F2E2E7] text-[#53162D] inline-flex items-center gap-1">
                <FolderCheck className="w-3.5 h-3.5" /> Ongoing Startup Workspace
              </span>
              {report && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E4F3EA] text-[#0F3D24]">
                  {report.workingScore}/100 • {report.verdict}
                </span>
              )}
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFE8DC] text-[#5E4B51]">
                Brand: {brand}
              </span>
              {activeIdea?.lastSavedAt && (
                <span className="text-[11px] text-[#8A767C]">Last saved {activeIdea.lastSavedAt}</span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-[#231419] pt-1">
              {activeIdea?.title || 'Current Startup Project'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSaveProgress}
              className={`px-3.5 py-2 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                justSaved
                  ? 'bg-[#E4F3EA] border-[#1B5E3A]/30 text-[#0F3D24]'
                  : 'bg-[#F6F1E9] hover:bg-[#DDD3C5] border-[#DDD3C5] text-[#231419]'
              }`}
            >
              {justSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4 text-[#53162D]" />}
              <span>{justSaved ? 'Progress Saved' : 'Save Progress'}</span>
            </button>

            {activeIdea && (
              <button
                type="button"
                onClick={() => discussIdeaInPhase1(activeIdea.id)}
                className="px-3.5 py-2 rounded-lg bg-[#F2E2E7] hover:bg-[#FCEEF2] text-xs font-bold text-[#53162D] inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Discuss in Phase 1</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openAssistantPhase(activeIdea?.id || null)}
              className="px-4 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Resume Assistant</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Uncrowded Idea Description Box */}
        <div className="bg-[#F6F1E9] border border-[#DDD3C5] rounded-xl p-4 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A767C]">
            Startup Thesis Description
          </div>
          <p className="text-sm text-[#5E4B51] leading-relaxed">{ideaText}</p>
        </div>
      </div>

      {/* Clickable Stage Completion Progress Across Phases */}
      <div className="bg-white border border-[#DDD3C5] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#231419]">
              Saved Progress Across Phases ({completedCount}/4 Complete)
            </h2>
            <p className="text-xs text-[#5E4B51] mt-0.5">Click any phase card below to jump directly into that workspace.</p>
          </div>
          <span className="text-xs font-bold text-[#53162D] bg-[#F2E2E7] px-3 py-1 rounded-full">
            {progressPct}% Ready
          </span>
        </div>

        <div className="w-full h-2 bg-[#DDD3C5] rounded-full overflow-hidden">
          <div className="h-full bg-[#53162D] rounded-full transition-all" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {stages.map((st) => {
            const Icon = st.icon;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => handleStageClick(st.id)}
                className={`text-left p-4 rounded-xl border transition-all space-y-2.5 hover:shadow-sm ${
                  st.done
                    ? 'bg-[#E4F3EA]/50 border-[#1B5E3A]/30 hover:border-[#1B5E3A]'
                    : 'bg-[#F6F1E9] border-[#DDD3C5] hover:border-[#53162D] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Icon className={`w-4 h-4 ${st.done ? 'text-[#0F3D24]' : 'text-[#53162D]'}`} />
                    <span className="text-[11px] font-mono font-bold text-[#5E4B51]">PHASE {st.num}</span>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${st.done ? 'bg-[#E4F3EA] text-[#0F3D24]' : 'bg-white border border-[#DDD3C5] text-[#5E4B51]'}`}>
                    {st.done ? 'Saved' : 'Open'}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold text-[#231419]">{st.label}</div>
                  <div className="text-[11px] text-[#8A767C] mt-0.5">{st.desc}</div>
                </div>
                <div className="text-[11px] font-bold text-[#53162D] inline-flex items-center gap-1">
                  <span>{st.done ? 'Review / Edit' : 'Start Phase'}</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Documents Repository */}
      <div className="bg-white border border-[#DDD3C5] rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#231419]">Saved Documents &amp; Dossiers</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report && (
            <div className="p-4 rounded-xl bg-[#F6F1E9] border border-[#DDD3C5] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#231419]">Phase 01: Verdict &amp; Market Dossier</div>
                <div className="text-xs text-[#5E4B51] mt-0.5">Score: {report.workingScore}/100 • {report.verdict}</div>
              </div>
              <button
                type="button"
                onClick={() => exportPhase1ReportToPdf(report, ideaText)}
                className="px-3.5 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <FileDown className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          )}

          {p2?.documents.map((doc) => (
            <div key={doc.id} className="p-4 rounded-xl bg-[#F6F1E9] border border-[#DDD3C5] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#231419]">{doc.title}</div>
                <div className="text-xs text-[#5E4B51] mt-0.5">{doc.docType} • {doc.jurisdiction}</div>
              </div>
              <button
                type="button"
                onClick={() => exportPhase2DocToPdf(doc, brand)}
                className="px-3.5 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <FileDown className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          ))}

          {!p2 && (
            <button
              type="button"
              onClick={() => openAssistantPhase(activeIdea?.id || null, 'p2')}
              className="text-left p-4 rounded-xl border border-dashed border-[#DDD3C5] hover:border-[#53162D] text-xs text-[#5E4B51] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#53162D] shrink-0" />
                <span>Generate &amp; save incorporation documents in Phase 02.</span>
              </span>
              <span className="font-bold text-[#53162D] shrink-0">Open Phase 02 →</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
