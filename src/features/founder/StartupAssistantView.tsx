import React, { useEffect, useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { Phase2Workspace } from '@/features/phase2/Phase2Workspace';
import { Phase3Workspace } from '@/features/phase3/Phase3Workspace';
import { Phase4Workspace } from '@/features/phase4/Phase4Workspace';
import { AssistantDiscussionStage } from './AssistantDiscussionStage';
import { FileSignature, Palette, Megaphone, Bookmark, MessageSquare, Sparkles, Save, Check } from 'lucide-react';

export const StartupAssistantView: React.FC = () => {
  const assistantDiscussionMode = useNeevStore((s) => s.assistantDiscussionMode);
  const assistantSeedRecommendation = useNeevStore((s) => s.assistantSeedRecommendation);
  const setAssistantDiscussionMode = useNeevStore((s) => s.setAssistantDiscussionMode);
  const activeAssistantSubPhase = useNeevStore((s) => s.activeAssistantSubPhase);
  const setActiveAssistantSubPhase = useNeevStore((s) => s.setActiveAssistantSubPhase);
  const saveAssistantProgress = useNeevStore((s) => s.saveAssistantProgress);

  const [inDiscussion, setInDiscussion] = useState(assistantDiscussionMode);
  const [savedToast, setSavedToast] = useState(false);

  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const selectSavedIdea = useNeevStore((s) => s.selectSavedIdea);
  const discussIdeaInPhase1 = useNeevStore((s) => s.discussIdeaInPhase1);

  useEffect(() => {
    setInDiscussion(assistantDiscussionMode);
  }, [assistantDiscussionMode]);

  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const ideaText = activeIdea?.ideaText || 'Startup Concept';

  const tabs = [
    ...(assistantDiscussionMode
      ? [{ id: 'discuss' as const, label: '0. AI Strategy Discussion', icon: Sparkles }]
      : []),
    { id: 'p2' as const, label: 'Phase 02: Name & Legal Docs', icon: FileSignature },
    { id: 'p3' as const, label: 'Phase 03: Branding & Launch', icon: Palette },
    { id: 'p4' as const, label: 'Phase 04: Social Marketing (IG, X, FB)', icon: Megaphone },
  ];

  const handleSaveProgress = () => {
    saveAssistantProgress(activeAssistantSubPhase);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const currentTabId = inDiscussion && assistantDiscussionMode ? 'discuss' : activeAssistantSubPhase;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-[#53162D] uppercase tracking-wide">
              Neev Startup Execution Assistant
            </span>
            <h1 className="text-2xl font-bold text-[#231419]">
              Build Your Name, Legal Docs, Brand &amp; Social Promotion
            </h1>
          </div>

          <div className="flex flex-wrap gap-2 bg-[#EFE8DC] p-1.5 rounded-xl border border-[#DDD3C5]">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = currentTabId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (t.id === 'discuss') setInDiscussion(true);
                    else {
                      setInDiscussion(false);
                      setActiveAssistantSubPhase(t.id);
                    }
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    active ? 'bg-[#53162D] text-white shadow-sm' : 'text-[#5E4B51] hover:text-[#231419] hover:bg-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Saved Ideas Switcher + Save Progress + Discuss in Phase 1 */}
        <div className="pt-3 border-t border-[#DDD3C5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <span className="text-xs font-semibold text-[#5E4B51] inline-flex items-center gap-1">
              <Bookmark className="w-3.5 h-3.5 text-[#53162D]" />
              Saved Idea:
            </span>
            {savedIdeas.length > 0 ? (
              <select
                aria-label="Select saved idea"
                value={activeIdea?.id || ''}
                onChange={(e) => selectSavedIdea(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-[#DDD3C5] text-xs font-semibold text-[#231419] bg-[#F6F1E9] focus:border-[#53162D] focus:outline-none max-w-md"
              >
                {savedIdeas.map((idea) => (
                  <option key={idea.id} value={idea.id}>
                    {idea.title} ({idea.score}/100 • {idea.verdict})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs text-[#8A767C]">Using current session thesis</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSaveProgress}
              className={`px-3.5 py-2 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                savedToast
                  ? 'bg-[#E4F3EA] border-[#1B5E3A]/30 text-[#0F3D24]'
                  : 'bg-[#F6F1E9] hover:bg-[#DDD3C5] border-[#DDD3C5] text-[#231419]'
              }`}
            >
              {savedToast ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5 text-[#53162D]" />}
              <span>{savedToast ? 'Progress Saved' : 'Save Assistant Progress'}</span>
            </button>

            {activeIdea && (
              <button
                type="button"
                onClick={() => discussIdeaInPhase1(activeIdea.id)}
                className="px-3.5 py-2 rounded-lg bg-[#F2E2E7] hover:bg-[#FCEEF2] text-[#53162D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Discuss in Phase 1</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-neev-paper rounded-3xl border border-beige-300 overflow-hidden shadow-sm">
        {currentTabId === 'discuss' && assistantDiscussionMode && (
          <AssistantDiscussionStage
            ideaText={ideaText}
            recommendationSeed={assistantSeedRecommendation || 'Focus on one vertical workflow wedge with transaction-linked pricing.'}
            onProceedToNaming={() => {
              setAssistantDiscussionMode(false);
              setInDiscussion(false);
              setActiveAssistantSubPhase('p2');
            }}
          />
        )}
        {currentTabId === 'p2' && <Phase2Workspace onNextPhase={() => setActiveAssistantSubPhase('p3')} />}
        {currentTabId === 'p3' && <Phase3Workspace onNextPhase={() => setActiveAssistantSubPhase('p4')} />}
        {currentTabId === 'p4' && <Phase4Workspace />}
      </div>
    </div>
  );
};
