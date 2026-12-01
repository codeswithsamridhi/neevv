import React, { useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { Phase1Report } from '@/types/neev';
import { founderApi } from '@/services/founderApi';
import { ExternalLink, HelpCircle, Send, Bot, TrendingUp, PieChart as PieIcon } from 'lucide-react';

interface Props {
  report: Phase1Report;
  ideaText: string;
}

const SLICE_EXPLANATIONS: Record<string, string> = {
  'Distribution Cost': 'Customer acquisition costs rise rapidly if relying solely on paid ads; offset with community/referral loops and direct outbound pilots.',
  'Incumbent Pushback': 'Established players guard enterprise contracts; avoid head-on feature parity and win via 5-minute onboarding on ignored niches.',
  'Churn / Low Retention': 'Prevent drop-off after free trials by tying product workflows directly into weekly billing, GST, or daily ops habits.',
  'Compliance & Policy': 'Maintain audit logs, GST/DPDP hygiene, and clear B2B service agreements before scaling volume.',
};

export const MarketChartsAndFaqSection: React.FC<Props> = ({ report, ideaText }) => {
  const [selectedSlice, setSelectedSlice] = useState(0);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string }>>([]);

  const activeSlice = report.riskBreakdownPie[selectedSlice] || report.riskBreakdownPie[0];
  const sliceDetail =
    (activeSlice && SLICE_EXPLANATIONS[activeSlice.name]) ||
    `This segment represents ${activeSlice?.value || 0}% of weighted execution risk and monetization sensitivity for "${ideaText.slice(0, 50)}". Prioritize weekly pilot validation to de-risk it early.`;

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || asking) return;
    setAsking(true);
    setQuestion('');
    try {
      const res = await founderApi.askFounderAi(ideaText, q, 'market');
      setQaHistory((prev) => [{ q, a: res.answer }, ...prev]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Demand Slope + Interactive Clickable Risk Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#231419] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#53162D]" />
            <span>Demand Slope Over Time</span>
          </h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.marketTrendsData}>
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5E4B51' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5E4B51' }} domain={[0, 100]} />
                <Tooltip />
                <Area type="monotone" dataKey="searchInterest" stroke="#53162D" fill="#F2E2E7" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F6F1E9] border border-[#DDD3C5] text-xs space-y-1.5">
            <div className="font-bold text-[#53162D]">Detailed Demand Interpretation</div>
            <p className="text-[#231419] leading-relaxed">{report.marketingGrowth.googleTrendsVerdict}</p>
            <p className="text-[#5E4B51] leading-relaxed">
              Steady upward search momentum indicates buyers are actively comparing alternatives rather than suffering seasonal spikes. Launching a narrow wedge MVP while search intent climbs reduces paid CAC by capturing organic high-intent queries early.
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#231419] flex items-center gap-1.5">
              <PieIcon className="w-4 h-4 text-[#53162D]" />
              <span>Risk &amp; Monetization Distribution</span>
            </h3>
            <span className="text-[11px] font-medium text-[#53162D]">Click any slice for explanation</span>
          </div>

          <div className="h-40 w-full cursor-pointer">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={report.riskBreakdownPie}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={32}
                  outerRadius={58}
                  onClick={(_, index) => setSelectedSlice(index)}
                >
                  {report.riskBreakdownPie.map((s, idx) => (
                    <Cell
                      key={idx}
                      fill={s.color}
                      stroke={selectedSlice === idx ? '#53162D' : '#FFFFFF'}
                      strokeWidth={selectedSlice === idx ? 3 : 1}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {report.riskBreakdownPie.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedSlice(idx)}
                className={`text-left px-2 py-1 rounded border transition-colors ${
                  selectedSlice === idx
                    ? 'bg-[#F2E2E7] border-[#53162D] font-bold text-[#53162D]'
                    : 'bg-[#F6F1E9] border-transparent text-[#5E4B51] hover:border-[#DDD3C5]'
                }`}
              >
                <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ backgroundColor: s.color }} />
                {s.name}: {s.value}%
              </button>
            ))}
          </div>

          {activeSlice && (
            <div className="p-3.5 rounded-lg bg-[#F2E2E7]/50 border border-[#53162D]/25 text-xs space-y-1">
              <div className="font-bold text-[#53162D]">
                {activeSlice.name} ({activeSlice.value}%) — Slice Explanation
              </div>
              <p className="text-[#231419] leading-relaxed">{sliceDetail}</p>
            </div>
          )}
        </div>
      </div>

      {/* Similar Startup FAQs + Ask Your Question AI Box */}
      <div className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#231419] flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-[#53162D]" /> Similar Startup FAQs &amp; Live Founder Q&amp;A
          </h3>
          <p className="text-xs text-[#5E4B51] mt-0.5">
            Real buyer &amp; founder questions seen across similar startups, plus an interactive AI box for your specific doubts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {report.paaPainQuestions.map((p, i) => (
            <a
              key={i}
              href={p.url}
              target="_blank"
              rel="noreferrer"
              className="p-3 rounded-lg bg-[#EFE8DC] border border-[#DDD3C5] text-xs font-semibold text-[#231419] hover:border-[#53162D] flex items-center justify-between gap-2"
            >
              <span>FAQ: {p.question}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#53162D] shrink-0" />
            </a>
          ))}
          {report.autocompleteQueries.slice(0, 4).map((q, i) => (
            <a
              key={`faq-q-${i}`}
              href={`https://www.google.com/search?q=${encodeURIComponent(q)}`}
              target="_blank"
              rel="noreferrer"
              className="p-3 rounded-lg bg-[#F6F1E9] border border-[#DDD3C5] text-xs text-[#53162D] hover:bg-[#F2E2E7] flex items-center justify-between gap-2"
            >
              <span>How startups handle: {q}?</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          ))}
        </div>

        {/* Interactive Ask Your Question Box */}
        <div className="pt-3 border-t border-[#DDD3C5] space-y-3">
          <form onSubmit={handleAsk} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask your question about pricing, market size, CAC, or compliance..."
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#DDD3C5] text-sm focus:border-[#53162D] focus:outline-none"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="px-4 py-2.5 rounded-lg bg-[#53162D] hover:bg-[#6B213D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{asking ? 'AI Answering...' : 'Ask AI'}</span>
            </button>
          </form>

          {qaHistory.map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-lg bg-[#F2E2E7]/40 border border-[#53162D]/25 text-xs space-y-1.5">
              <div className="font-bold text-[#231419]">Q: {item.q}</div>
              <div className="text-[#231419] leading-relaxed flex items-start gap-2">
                <Bot className="w-4 h-4 text-[#53162D] shrink-0 mt-0.5" />
                <span>{item.a}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
