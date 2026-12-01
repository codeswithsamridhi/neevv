import React, { useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useNeevStore } from '@/store/useNeevStore';
import { neevApi } from '@/services/api';
import { AnimatedButton } from '@/components/AnimatedButton';
import { SocialChannelCards } from './SocialChannelCards';
import { SocialScriptGenerator } from './SocialScriptGenerator';
import { Megaphone, Sparkles, Download, CheckCircle2, AtSign } from 'lucide-react';

const GOALS = ['First 100 Paying Users', 'Viral Waitlist Signups', 'B2B Demo Bookings', 'App Installs'];

export const Phase4Workspace: React.FC = () => {
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const lockedBrandName = useNeevStore((s) => s.lockedBrandName);
  const chatMessages = useNeevStore((s) => s.chatMessages);
  const phase4Result = useNeevStore((s) => s.phase4Result);
  const setPhase4Result = useNeevStore((s) => s.setPhase4Result);
  const setCreditStats = useNeevStore((s) => s.setCreditStats);
  const tickStep = useNeevStore((s) => s.tickStep);

  const [goal, setGoal] = useState(GOALS[0]);
  const [budgetInr, setBudgetInr] = useState(15000);
  const [competitorHandle, setCompetitorHandle] = useState('');
  const [loading, setLoading] = useState(false);

  const brandName = lockedBrandName || 'NeevVenture';
  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const ideaText = activeIdea?.ideaText || chatMessages.find((m) => m.role === 'user')?.content || 'Startup platform';

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await neevApi.generatePhase4({
        brandName,
        ideaText,
        goal,
        budgetInr,
        competitorHandle,
      });
      setPhase4Result(res);
      if (res.creditStats) setCreditStats(res.creditStats);
      tickStep('phase4', true);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (!phase4Result) return;
    const rows = ['Channel,Content / Allocation,Details'];
    phase4Result.instagramCampaign.reelHooks.forEach((h, i) => rows.push(`"Instagram Reel #${i + 1}","${h.replace(/"/g, '""')}","${phase4Result.instagramCampaign.bestTimes}"`));
    phase4Result.twitterThread.forEach((t, i) => rows.push(`"X Tweet #${i + 1}","${t.replace(/"/g, '""')}","Thread"`));
    rows.push(`"Facebook Ad","${phase4Result.facebookCampaign.adHeadline}","${phase4Result.facebookCampaign.adBody}"`);
    phase4Result.budgetSplit.forEach((b) => rows.push(`"Budget: ${b.channel}","INR ${b.amountInr}","Monthly"`));

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${brandName.replace(/\s+/g, '-')}-Social-Campaign.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Control Card */}
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 sm:p-6 shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase font-bold text-cherry-700">
              Phase 04 • Social Marketing &amp; Promotion
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink-900 mt-1">
              Instagram, X &amp; Meta Social Growth for <span className="text-cherry-600">{brandName}</span>
            </h1>
            <p className="text-xs text-ink-600 mt-1">
              Generate tailored Reel scripts, X launch threads, Meta posts, and monthly channel splits.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {phase4Result && (
              <AnimatedButton type="button" variant="outline" size="sm" onClick={handleExportCsv}>
                <Download className="w-4 h-4" />
                <span>Export CSV Playbook</span>
              </AnimatedButton>
            )}
            <AnimatedButton type="button" onClick={handleGenerate} disabled={loading}>
              <Sparkles className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Building Campaigns...' : 'Build Social Campaigns'}</span>
            </AnimatedButton>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-beige-200">
          <div>
            <label className="text-xs font-semibold text-ink-800 block mb-1">Primary Growth Goal</label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-beige-300 text-xs font-semibold text-ink-900 focus:border-cherry-500 focus:outline-none"
            >
              {GOALS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-800 block mb-1">
              Optional Competitor Social Handle (IG / X)
            </label>
            <div className="relative">
              <AtSign className="w-3.5 h-3.5 text-cherry-600 absolute left-3 top-2.5" />
              <input
                type="text"
                value={competitorHandle}
                onChange={(e) => setCompetitorHandle(e.target.value)}
                placeholder="e.g. zoho or blinkit (leave blank for auto)"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-ink-800 mb-1">
              <span>Monthly Ad Budget</span>
              <span className="font-mono text-cherry-700 font-bold">₹{budgetInr.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={5000}
              max={50000}
              step={2500}
              value={budgetInr}
              onChange={(e) => setBudgetInr(Number(e.target.value))}
              className="w-full accent-cherry-600 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {!phase4Result ? (
        <div className="bg-beige-50 border-2 border-dashed border-beige-300 rounded-3xl p-10 text-center space-y-3">
          <Megaphone className="w-10 h-10 text-cherry-600 mx-auto" />
          <h3 className="font-display text-xl font-bold text-ink-900">Ready to Build Social Growth Assets</h3>
          <p className="text-sm text-ink-600 max-w-md mx-auto">
            Click Build Social Campaigns above or use the Instagram &amp; Meta Script Generators below immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <SocialChannelCards result={phase4Result} />

          {/* Budget Allocation Donut & Final Completion */}
          <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={phase4Result.budgetSplit} dataKey="amountInr" nameKey="channel" cx="50%" cy="50%" innerRadius={38} outerRadius={64} paddingAngle={3}>
                    {phase4Result.budgetSplit.map((b, i) => <Cell key={i} fill={b.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="md:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-lg font-bold text-ink-900">Recommended ₹{budgetInr.toLocaleString()} Monthly Split</h4>
                <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Full Neev Pipeline Complete
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {phase4Result.budgetSplit.map((b, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-beige-100 border border-beige-300 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink-800 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: b.color }} />
                      {b.channel}
                    </span>
                    <span className="font-bold text-cherry-700 shrink-0">₹{b.amountInr.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Instagram Script Generator + Meta & Facebook Script/Post Generator */}
      <SocialScriptGenerator brandName={brandName} ideaText={ideaText} />
    </div>
  );
};
