import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Phase1Report } from '@/types/neev';
import { useNeevStore } from '@/store/useNeevStore';
import { AnimatedButton } from '@/components/AnimatedButton';
import { SaveIdeaPaywallModal } from '@/components/SaveIdeaPaywallModal';
import { exportPhase1ReportToPdf } from './pdfExport';
import { GraveyardEvidenceCard } from './GraveyardEvidenceCard';
import {
  FileDown,
  TrendingUp,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Crosshair,
  Wrench,
  Bookmark,
} from 'lucide-react';

interface AnalyticsDashboardProps {
  report: Phase1Report | null;
  startupTitle: string;
  onProceedToUnlock: () => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  report,
  startupTitle,
  onProceedToUnlock,
}) => {
  const user = useNeevStore((s) => s.user);
  const tickedSteps = useNeevStore((s) => s.tickedSteps);
  const unlockFeeInr = useNeevStore((s) => s.unlockFeeInr);
  const saveIdea = useNeevStore((s) => s.saveIdea);
  const [savePopupOpen, setSavePopupOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveIdeaClick = () => {
    if (!report) return;
    const hasPro = Boolean(user?.isPro || tickedSteps.unlock);
    if (!hasPro) {
      setSavePopupOpen(true);
      return;
    }
    saveIdea({
      id: `idea-${Date.now()}`,
      title: startupTitle.slice(0, 60) || 'Evaluated Startup',
      ideaText: startupTitle,
      industry: 'Evaluated Thesis',
      score: report.workingScore,
      verdict: report.verdict,
      savedAt: new Date().toLocaleDateString(),
      report,
    });
    setSavedNotice(true);
  };

  if (!report) {
    return (
      <div className="h-full min-h-[760px] bg-beige-50 border-2 border-dashed border-beige-300 rounded-3xl p-8 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-cherry-50 border border-cherry-200 flex items-center justify-center text-cherry-600">
          <Crosshair className="w-8 h-8" />
        </div>
        <div className="max-w-sm space-y-2.5">
          <h3 className="font-display text-2xl font-bold text-ink-900">
            Verdict &amp; Evidence Scoreboard
          </h3>
          <p className="text-sm text-ink-600 leading-relaxed font-sans">
            Pitch your idea in the chat on the left. Click{' '}
            <strong className="text-cherry-700">&ldquo;Deliver Final Verdict&rdquo;</strong> to reveal a direct{' '}
            <strong>KILL IT / PIVOT / BUILD</strong> directive backed by a transparent 5-signal Opportunity Score (0–100) where every claim links to real scraped sources.
          </p>
        </div>
      </div>
    );
  }

  const isKill = report.verdict.includes('KILL');
  const isBuild = report.verdict.includes('BUILD');
  const verdictBg = isKill ? 'bg-cherry-700' : isBuild ? 'bg-emerald-700' : 'bg-amber-600';

  return (
    <div className="space-y-5 max-h-[760px] overflow-y-auto pr-1">
      {/* 1. Direct Verdict Card */}
      <div className="bg-beige-50 border-2 border-cherry-400 rounded-3xl p-5 shadow-flyer space-y-4">
        <div className="flex items-start gap-4">
          <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-white shadow-cherry shrink-0 ${verdictBg}`}>
            <span className="font-mono text-2xl font-extrabold leading-none">{report.workingScore}</span>
            <span className="text-[10px] font-mono opacity-90 mt-1">/ 100 PTS</span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-mono font-extrabold uppercase px-2.5 py-0.5 rounded-md text-white ${verdictBg}`}>
                VERDICT: {report.verdict}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-beige-200 text-ink-800 border border-beige-300">
                <ShieldCheck className="w-3.5 h-3.5 text-cherry-600" />
                {report.confidenceLevel}
              </span>
            </div>
            <p className="text-sm font-semibold text-ink-900 mt-2 leading-snug">{report.whatToDoNext}</p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-cherry-50 border border-cherry-200 space-y-2 text-xs">
          <div className="font-mono font-bold uppercase text-cherry-800 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>The &ldquo;Kill It&rdquo; Reality Path</span>
          </div>
          <p className="text-ink-800 leading-relaxed">
            <strong>Why it will fail:</strong> {report.killPath.whyItWillFail}
          </p>
          <p className="text-ink-900 leading-relaxed flex items-start gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-cherry-700 shrink-0 mt-0.5" />
            <span><strong>How to fix / pivot it:</strong> {report.killPath.howToFixIt}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <AnimatedButton type="button" variant="outline" size="sm" onClick={() => exportPhase1ReportToPdf(report, startupTitle)}>
            <FileDown className="w-4 h-4" />
            <span>PDF Dossier</span>
          </AnimatedButton>
          <AnimatedButton type="button" variant="outline" size="sm" onClick={handleSaveIdeaClick}>
            <Bookmark className="w-4 h-4 text-cherry-600" />
            <span>{savedNotice ? 'Saved in Vault' : 'Save Idea'}</span>
          </AnimatedButton>
          <AnimatedButton type="button" variant="cherry" size="sm" onClick={onProceedToUnlock}>
            <span>Next: ₹599 Pass</span>
            <ArrowRight className="w-4 h-4" />
          </AnimatedButton>
        </div>

        <SaveIdeaPaywallModal
          open={savePopupOpen}
          onClose={() => setSavePopupOpen(false)}
          onProceedToPay={() => { setSavePopupOpen(false); onProceedToUnlock(); }}
          unlockFeeInr={unlockFeeInr}
        />
      </div>

      {/* 2. Transparent 5-Signal Opportunity Score Breakdown */}
      <div className="bg-beige-50 border border-beige-300 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-mono font-bold uppercase text-ink-900">Explainable Opportunity Score (0–100)</h4>
          <span className="text-[11px] font-mono text-cherry-700 font-bold">Scraped source evidence</span>
        </div>

        <div className="space-y-2.5">
          {report.signalBreakdown.map((sig) => (
            <div key={sig.id} className="p-3 rounded-xl bg-beige-100 border border-beige-300 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-ink-900">{sig.signal}</span>
                  <span className="text-[10px] font-mono text-ink-500 ml-2">({sig.source})</span>
                </div>
                <span className="font-mono font-extrabold text-cherry-700">{sig.score}/{sig.maxScore}</span>
              </div>
              <div className="w-full h-1.5 bg-beige-300 rounded-full overflow-hidden">
                <div className="h-full bg-cherry-600 rounded-full" style={{ width: `${(sig.score / sig.maxScore) * 100}%` }} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-0.5">
                <span className="text-ink-600">{sig.measures}</span>
                <a href={sig.evidenceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono font-semibold text-cherry-600 hover:underline shrink-0">
                  {sig.evidenceLabel}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Trend Curve & Risk Pie */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-beige-50 border border-beige-300 rounded-2xl p-4">
          <h4 className="text-xs font-mono font-bold uppercase text-ink-900 mb-2 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-cherry-600" /> Demand Slope
          </h4>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.marketTrendsData}>
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#5E4B51' }} />
                <YAxis tick={{ fontSize: 10, fill: '#5E4B51' }} domain={[0, 100]} />
                <Tooltip />
                <Area type="monotone" dataKey="searchInterest" stroke="#53162D" fill="#F2E2E7" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-beige-50 border border-beige-300 rounded-2xl p-4">
          <h4 className="text-xs font-mono font-bold uppercase text-ink-900 mb-2">Failure Risk Pie</h4>
          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={report.riskBreakdownPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={24} outerRadius={46}>
                  {report.riskBreakdownPie.map((s, i) => <Cell key={i} fill={s.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px] font-mono">
            {report.riskBreakdownPie.map((s, i) => (
              <div key={i} className="truncate text-ink-700">
                <span className="inline-block w-2 h-2 rounded-full mr-1" style={{ backgroundColor: s.color }} />
                {s.name}: {s.value}%
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Autocomplete, PAA Pain Signals & Graveyard */}
      <GraveyardEvidenceCard report={report} />
    </div>
  );
};
