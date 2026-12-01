import React, { useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { exportPhase1ReportToPdf } from '@/features/phase1/pdfExport';
import { Bookmark, FileDown, LineChart, Trash2, PlusCircle, MessageSquareText, Play, Save, Check } from 'lucide-react';

export const SavedIdeasView: React.FC = () => {
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const selectSavedIdea = useNeevStore((s) => s.selectSavedIdea);
  const openAssistantPhase = useNeevStore((s) => s.openAssistantPhase);
  const saveAssistantProgress = useNeevStore((s) => s.saveAssistantProgress);
  const discussIdeaInPhase1 = useNeevStore((s) => s.discussIdeaInPhase1);
  const removeSavedIdea = useNeevStore((s) => s.removeSavedIdea);
  const setFounderTab = useNeevStore((s) => s.setFounderTab);
  const setActiveStep = useNeevStore((s) => s.setActiveStep);
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const handleSaveProjectProgress = (ideaId: string) => {
    selectSavedIdea(ideaId);
    saveAssistantProgress();
    setSavedNoticeId(ideaId);
    setTimeout(() => setSavedNoticeId(null), 2000);
  };

  return (
    <div className="space-y-6 text-[#231419]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDD3C5]">
        <div>
          <h1 className="text-2xl font-bold text-[#231419] flex items-center gap-2">
            <Bookmark className="w-6 h-6 text-[#53162D]" />
            <span>My Saved Projects &amp; Startup Vault</span>
          </h1>
          <p className="text-sm text-[#5E4B51] mt-1">
            Save ongoing progress across Phases 1–4, inspect deep market research, or resume any project right where you stopped.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveStep('phase1')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-bold shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Evaluate New Idea (Phase 1)</span>
        </button>
      </div>

      {savedIdeas.length === 0 ? (
        <div className="bg-white border border-dashed border-[#DDD3C5] rounded-2xl p-12 text-center space-y-3">
          <Bookmark className="w-8 h-8 text-[#53162D] mx-auto" />
          <h3 className="font-bold text-lg text-[#231419]">No Saved Projects Yet</h3>
          <p className="text-sm text-[#5E4B51] max-w-md mx-auto">
            Finalize an idea in Phase 1 or save trending gaps in Discover Opportunities to populate your vault.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {savedIdeas.map((idea) => {
            const isActive = idea.id === activeIdeaId;
            const phasesDone = 1 + (idea.phase2Result ? 1 : 0) + (idea.phase3Result ? 1 : 0) + (idea.phase4Result ? 1 : 0);
            const justSaved = savedNoticeId === idea.id;

            return (
              <div
                key={idea.id}
                className={`bg-white rounded-2xl p-6 border flex flex-col justify-between gap-4 transition-all ${
                  isActive ? 'border-[#53162D] ring-2 ring-[#53162D]/15 shadow-sm' : 'border-[#DDD3C5] hover:border-[#DDD3C5]'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F2E2E7] text-[#53162D]">
                        {idea.score}/100 • {idea.verdict}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#E4F3EA] text-[#0F3D24]">
                        {phasesDone}/4 Phases Saved
                      </span>
                      {idea.lockedBrandName && (
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#EFE8DC] text-[#231419]">
                          {idea.lockedBrandName}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSavedIdea(idea.id)}
                      className="p-1.5 rounded-lg text-[#8A767C] hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/40 shrink-0"
                      title="Delete saved idea"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-[#231419]">{idea.title}</h3>
                    <div className="text-[11px] text-[#8A767C] mt-0.5">
                      Saved {idea.savedAt}
                      {idea.lastSavedAt ? ` • Progress synced at ${idea.lastSavedAt}` : ''}
                    </div>
                  </div>

                  {/* Clean Spacious Idea Description Box */}
                  <div className="bg-[#F6F1E9] border border-[#DDD3C5] rounded-xl p-3.5 text-xs text-[#5E4B51] leading-relaxed line-clamp-3">
                    {idea.ideaText}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#DDD3C5]">
                  <button
                    type="button"
                    onClick={() => openAssistantPhase(idea.id)}
                    className="px-3.5 py-2 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-xs font-bold text-white inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Resume Project</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveProjectProgress(idea.id)}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                      justSaved
                        ? 'bg-[#E4F3EA] border-[#1B5E3A]/30 text-[#0F3D24]'
                        : 'bg-[#F6F1E9] hover:bg-[#DDD3C5] border-[#DDD3C5] text-[#231419]'
                    }`}
                  >
                    {justSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5 text-[#53162D]" />}
                    <span>{justSaved ? 'Saved' : 'Save Progress'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => discussIdeaInPhase1(idea.id)}
                    className="px-3 py-2 rounded-lg bg-[#F2E2E7] hover:bg-[#FCEEF2] text-xs font-semibold text-[#53162D] inline-flex items-center gap-1"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>Phase 1</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { selectSavedIdea(idea.id); setFounderTab('research'); }}
                    className="px-3 py-2 rounded-lg bg-[#EFE8DC] hover:bg-[#DDD3C5] text-xs font-semibold text-[#231419] inline-flex items-center gap-1"
                  >
                    <LineChart className="w-3.5 h-3.5 text-[#53162D]" />
                    <span>Research</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => exportPhase1ReportToPdf(idea.report, idea.ideaText)}
                    className="px-3 py-2 rounded-lg border border-[#DDD3C5] hover:bg-[#EFE8DC] text-xs font-semibold text-[#231419] inline-flex items-center gap-1 ml-auto"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#53162D]" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
