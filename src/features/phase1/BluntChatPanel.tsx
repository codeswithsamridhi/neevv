import React, { useState, useRef, useEffect } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { neevApi } from '@/services/api';
import { prefetchAllDashboards } from '@/services/dashboardPrefetch';
import { AnimatedButton } from '@/components/AnimatedButton';
import { VoiceControlsBar, speakBluntReply } from './VoiceControlsBar';
import { ChatMessageItem } from './ChatMessageItem';
import { ArrowUp, Cpu, CheckSquare, RotateCcw, Sparkles } from 'lucide-react';

interface BluntChatPanelProps {
  onFinalized: () => void;
}

const STARTER_PITCHES = [
  '10-minute ethnic fashion delivery app in Jaipur competing with Myntra & Blinkit',
  'AI compliance & GST invoice copilot for Indian textile wholesalers at ₹1,499/mo',
  'Hyperlocal pet grooming marketplace in Bengaluru with subscription booking',
];

export const BluntChatPanel: React.FC<BluntChatPanelProps> = ({ onFinalized }) => {
  const chatMessages = useNeevStore((s) => s.chatMessages);
  const selectedLanguage = useNeevStore((s) => s.selectedLanguage);
  const voiceAutoSpeak = useNeevStore((s) => s.voiceAutoSpeak);
  const creditStats = useNeevStore((s) => s.creditStats);

  const setLanguage = useNeevStore((s) => s.setLanguage);
  const setVoiceAutoSpeak = useNeevStore((s) => s.setVoiceAutoSpeak);
  const addChatMessage = useNeevStore((s) => s.addChatMessage);
  const clearChat = useNeevStore((s) => s.clearChat);
  const setLatestReport = useNeevStore((s) => s.setLatestReport);
  const saveIdea = useNeevStore((s) => s.saveIdea);
  const setCreditStats = useNeevStore((s) => s.setCreditStats);
  const tickStep = useNeevStore((s) => s.tickStep);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...chatMessages, userMsg];
    addChatMessage(userMsg);
    if (!customText) setInput('');
    setSending(true);

    try {
      const shouldScrape =
        chatMessages.filter((m) => m.role === 'user').length === 0 || text.length > 85;
      const res = await neevApi.sendPhase1Chat(
        nextHistory.map((m) => ({ role: m.role, content: m.content })),
        selectedLanguage,
        shouldScrape
      );

      addChatMessage({
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        provider: res.provider,
        apisTriggered: res.scrapingTelemetry.apisTriggered,
        creditsSpent: res.scrapingTelemetry.creditsSpent,
        creditsSaved: res.scrapingTelemetry.creditsSaved,
      });

      setCreditStats(res.creditStats);
      if (voiceAutoSpeak) speakBluntReply(res.reply, selectedLanguage);
    } finally {
      setSending(false);
    }
  };

  const handleFinalize = async () => {
    if (finalizing) return;
    setFinalizing(true);
    try {
      const res = await neevApi.finalizePhase1Report(
        chatMessages.map((m) => ({ role: m.role, content: m.content })),
        selectedLanguage
      );
      setLatestReport(res.report);
      const firstUserPitch = chatMessages.find((m) => m.role === 'user')?.content || 'Startup Hypothesis';
      saveIdea({
        id: `idea_${Date.now()}`,
        title: firstUserPitch.split(' ').slice(0, 6).join(' '),
        ideaText: firstUserPitch,
        industry: 'Phase 1 Evaluated Concept',
        score: res.report.workingScore,
        verdict: res.report.verdict,
        savedAt: new Date().toLocaleDateString(),
        report: res.report,
      });
      setCreditStats(res.creditStats);
      tickStep('phase1', true);
      prefetchAllDashboards(firstUserPitch, res.report.verdict, res.report.workingScore);
      onFinalized();
    } finally {
      setFinalizing(false);
    }
  };

  const hasUserPitched = chatMessages.some((m) => m.role === 'user');

  return (
    <div className="flex flex-col h-[760px] bg-beige-50 border border-beige-300 rounded-3xl shadow-card overflow-hidden">
      <div className="px-6 py-3.5 border-b border-beige-200 bg-beige-50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/neev-icon.png"
            alt="Neev"
            className="w-9 h-9 rounded-full border border-beige-300 object-cover bg-[#F6F1E9] shadow-sm"
          />
          <div>
            <h2 className="font-sans font-bold text-sm text-ink-900">
              Neev Verdict Engine <span className="text-cherry-600 font-semibold">• Phase 01</span>
            </h2>
            <p className="text-xs text-ink-500">
              Evidence-backed reality check — ask anything or pitch your idea
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-beige-200 text-ink-700 flex items-center gap-1.5">
            <Cpu className="w-3 h-3 text-cherry-600" />
            {creditStats.totalCreditsUsed} used • {creditStats.cacheHitsSaved} cached
          </span>
          <button
            type="button"
            onClick={clearChat}
            className="p-2 rounded-full hover:bg-beige-200 text-ink-600 transition-colors"
            title="New Idea Chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="px-6 pt-3">
        <VoiceControlsBar
          selectedLanguage={selectedLanguage}
          onLanguageChange={setLanguage}
          autoSpeak={voiceAutoSpeak}
          onToggleAutoSpeak={() => setVoiceAutoSpeak(!voiceAutoSpeak)}
          onLiveDraft={(draft) => setInput(draft)}
          onTranscriptReady={(spoken) => handleSend(spoken)}
        />
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-6 font-sans">
        <div className="max-w-3xl mx-auto space-y-6">
          {chatMessages.map((msg) => (
            <ChatMessageItem key={msg.id} msg={msg} />
          ))}

          {sending && (
            <div className="flex items-center gap-3 text-sm text-cherry-700 font-medium pl-10">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Querying Scrapingdog SERP, Reddit complaints &amp; vertical data...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {!hasUserPitched && (
        <div className="px-6 pb-3 max-w-3xl mx-auto w-full flex flex-wrap gap-2">
          {STARTER_PITCHES.map((pitch, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(pitch)}
              className="text-xs px-3.5 py-2 rounded-2xl bg-beige-100 hover:bg-cherry-50 text-ink-800 hover:text-cherry-700 border border-beige-300 transition-colors text-left"
            >
              {pitch}
            </button>
          ))}
        </div>
      )}

      <div className="px-4 sm:px-8 pb-5 pt-2 bg-gradient-to-t from-beige-100/90 to-transparent">
        <div className="max-w-3xl mx-auto space-y-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 bg-white border-2 border-beige-300 focus-within:border-cherry-500 rounded-3xl px-4 py-2 shadow-sm transition-colors"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message Neev in ${selectedLanguage} — pitch or challenge the verdict...`}
              className="flex-1 bg-transparent text-[15px] text-ink-900 placeholder:text-ink-400 focus:outline-none py-1.5"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-cherry-600 hover:bg-cherry-700 disabled:bg-beige-300 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </form>

          {hasUserPitched && (
            <AnimatedButton
              type="button"
              variant="cherry"
              onClick={handleFinalize}
              disabled={finalizing || sending}
              className="w-full py-2.5 text-xs sm:text-sm rounded-2xl"
            >
              <CheckSquare className="w-4 h-4" />
              <span>
                {finalizing
                  ? 'Computing 5-Signal Opportunity Score & Evidence Links...'
                  : 'Deliver Final Verdict — Show 5-Signal Score (0–100), Kill-It Path & Evidence'}
              </span>
            </AnimatedButton>
          )}
        </div>
      </div>
    </div>
  );
};
