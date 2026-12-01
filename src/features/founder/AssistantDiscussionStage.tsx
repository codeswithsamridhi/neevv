import React, { useState } from 'react';
import { founderApi } from '@/services/founderApi';
import { Sparkles, Send, ArrowRight, Bot, User } from 'lucide-react';

interface Props {
  ideaText: string;
  recommendationSeed: string;
  onProceedToNaming: () => void;
}

interface DiscussionMsg {
  role: 'assistant' | 'user';
  text: string;
}

const QUICK_PROMPTS = [
  'How should we price our first 10 Indian SMB pilots using this wedge?',
  'Which customer segment feels this pain sharpest in Month 1?',
  'What minimum features do we need before launching the name & domain?',
];

export const AssistantDiscussionStage: React.FC<Props> = ({
  ideaText,
  recommendationSeed,
  onProceedToNaming,
}) => {
  const [messages, setMessages] = useState<DiscussionMsg[]>([
    {
      role: 'assistant',
      text: `Before locking a company name or drafting incorporation docs in Phase 02, let us stress-test the AI Recommendation for "${ideaText}":\n\n${recommendationSeed}\n\nAsk any question below to align on wedge, pricing, and MVP scope before naming.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await founderApi.askFounderAi(ideaText, `${trimmed} (Context: ${recommendationSeed})`, 'discussion');
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white space-y-5 text-[#231419]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DDD3C5]">
        <div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-[#F2E2E7] text-[#53162D]">
            PRE-NAMING AI RECOMMENDATION DISCUSSION
          </span>
          <h2 className="text-xl font-bold text-[#231419] mt-1.5">
            Refine Your AI Strategy Before Phase 02 Naming
          </h2>
          <p className="text-xs text-[#5E4B51]">
            Opened from Dashboard AI Recommendation • Align positioning and pricing first, then lock your name &amp; legal documents.
          </p>
        </div>

        <button
          type="button"
          onClick={onProceedToNaming}
          className="px-4 py-2.5 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
        >
          <span>Proceed to Naming Phase (Phase 02)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 rounded-xl bg-[#F2E2E7]/50 border border-[#53162D]/25 text-xs space-y-1">
        <div className="font-bold text-[#53162D] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Active AI Recommendation
        </div>
        <p className="text-[#231419] font-medium">{recommendationSeed}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            disabled={loading}
            onClick={() => ask(qp)}
            className="text-xs px-3 py-1.5 rounded-full bg-[#EFE8DC] hover:bg-[#DDD3C5] border border-[#DDD3C5] text-[#53162D] font-medium"
          >
            {qp}
          </button>
        ))}
      </div>

      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-xl text-xs whitespace-pre-line leading-relaxed flex items-start gap-2.5 ${
              m.role === 'assistant'
                ? 'bg-[#F6F1E9] border border-[#DDD3C5] text-[#231419]'
                : 'bg-[#53162D] text-white ml-8'
            }`}
          >
            {m.role === 'assistant' ? <Bot className="w-4 h-4 text-[#53162D] shrink-0 mt-0.5" /> : <User className="w-4 h-4 shrink-0 mt-0.5" />}
            <span>{m.text}</span>
          </div>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Discuss wedge, pricing tiers, or pilot plan before naming..."
          className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#DDD3C5] text-sm focus:border-[#53162D] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2.5 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{loading ? 'Thinking...' : 'Discuss'}</span>
        </button>
      </form>
    </div>
  );
};
