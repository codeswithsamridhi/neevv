import React, { useState } from 'react';
import { Phase2Result } from '@/types/neev';
import { AnimatedButton } from '@/components/AnimatedButton';
import { MapsAndPatentIntelRow } from './Phase2IntelCards';
import { exportPhase2DocToPdf } from './pdfDocExport';
import {
  Lock, CheckCircle2, ExternalLink, FileText, FileDown,
  ShieldCheck, ArrowRight, Sparkles, PlusCircle,
} from 'lucide-react';

interface NamesAndDocsCanvasProps {
  result: Phase2Result | null;
  lockedBrandName: string;
  onLockName: (name: string) => void;
  generateMoreText: string;
  setGenerateMoreText: (v: string) => void;
  generatingMore: boolean;
  onGenerateMore: () => void;
  onCompletePhase2: () => void;
}

export const NamesAndDocsCanvas: React.FC<NamesAndDocsCanvasProps> = ({
  result,
  lockedBrandName,
  onLockName,
  generateMoreText,
  setGenerateMoreText,
  generatingMore,
  onGenerateMore,
  onCompletePhase2,
}) => {
  const [selectedDocIdx, setSelectedDocIdx] = useState(0);

  if (!result) {
    return (
      <div className="h-full min-h-[540px] bg-beige-50 border-2 border-dashed border-beige-300 rounded-3xl p-8 flex flex-col items-center justify-center text-center space-y-3">
        <Sparkles className="w-10 h-10 text-cherry-600" />
        <h3 className="font-display text-xl font-bold text-ink-900">
          Names &amp; Legal Docs Canvas
        </h3>
        <p className="text-sm text-ink-600 max-w-md">
          Fill in your Startup Description, Theme, Region, and Audience on the left to check patent-safe name availability, nearby incubators, and draft tailored legal documents.
        </p>
      </div>
    );
  }

  const activeDoc = result.documents[selectedDocIdx] || result.documents[0];
  const blocked = result.patentBlockedNames || [];

  return (
    <div className="space-y-5">
      {/* 1. Patent-Screened Startup Names + Generate More Names */}
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-ink-900">
              Patent-Screened Startup Names &amp; Safety Score
            </h3>
            <p className="text-xs text-ink-500">
              Checked against Google Patents API to exclude already-patented product names. Lock a name to pre-fill legal docs &amp; Logo Studio.
            </p>
          </div>
          {lockedBrandName && (
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Locked: {lockedBrandName}
            </span>
          )}
        </div>

        {blocked.length > 0 && (
          <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
            <strong>Patent Filter Excluded ({blocked.length}):</strong>{' '}
            {blocked.map((b) => `${b.name} (${b.publicationNumber})`).join(', ')}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {result.names.map((item) => {
            const isLocked = lockedBrandName === item.name;
            return (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border transition-all space-y-2 ${
                  isLocked ? 'bg-cherry-50 border-cherry-500 shadow-sm' : 'bg-beige-100 border-beige-300 hover:border-cherry-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-lg font-extrabold text-ink-900">{item.name}</div>
                    <div className="text-[11px] font-medium text-cherry-700">{item.tagline}</div>
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-beige-300 text-ink-900 shrink-0">
                    {item.safetyScore}/100 Safe
                  </span>
                </div>

                <p className="text-xs text-ink-700 leading-relaxed">{item.meaning}</p>

                {item.patentStatus && (
                  <div className="text-[10px] font-mono text-emerald-700 font-semibold">
                    ✓ {item.patentStatus}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-beige-300">
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-white border border-beige-300 text-ink-800 font-semibold">
                      {item.primaryDomain}
                    </span>
                    <a href={item.verificationUrl} target="_blank" rel="noreferrer" className="text-cherry-600 hover:underline inline-flex items-center gap-0.5">
                      Verify <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLockName(item.name)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                      isLocked ? 'bg-emerald-600 text-white' : 'bg-cherry-600 hover:bg-cherry-700 text-white'
                    }`}
                  >
                    <Lock className="w-3 h-3" />
                    <span>{isLocked ? 'Locked' : 'Lock Name'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Generate More Names & Docs directly inside the Name Generation box */}
        <div className="p-3.5 rounded-2xl bg-white border border-beige-300 space-y-2">
          <label htmlFor="p2-gen-more" className="text-xs font-bold text-ink-900 flex items-center gap-1.5">
            <PlusCircle className="w-3.5 h-3.5 text-cherry-600" />
            <span>Generate More Non-Patented Names &amp; Docs</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="p2-gen-more"
              type="text"
              value={generateMoreText}
              onChange={(e) => setGenerateMoreText(e.target.value)}
              placeholder="e.g. Generate 4 shorter 1-word names or add Vendor SLA..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none"
            />
            <AnimatedButton type="button" size="sm" onClick={onGenerateMore} disabled={generatingMore}>
              <Sparkles className={`w-3.5 h-3.5 ${generatingMore ? 'animate-spin' : ''}`} />
              <span>{generatingMore ? 'Generating...' : 'Generate More'}</span>
            </AnimatedButton>
          </div>
        </div>
      </div>

      {/* 2. Google Maps Similar Names & Patent Prior-Art Check (Aligned Row) */}
      <MapsAndPatentIntelRow result={result} />

      {/* 3. Tailored Legal Documents */}
      {activeDoc && (
        <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-cherry-700 bg-cherry-50 px-2 py-0.5 rounded border border-cherry-200">
                <ShieldCheck className="w-3 h-3" /> Recommended Entity: {result.recommendedEntity}
              </span>
              <h3 className="font-display text-lg font-bold text-ink-900 mt-1">
                Pre-Filled Startup &amp; Compliance Documents
              </h3>
            </div>

            <AnimatedButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => exportPhase2DocToPdf(activeDoc, lockedBrandName || result.names[0]?.name || 'Startup', result)}
            >
              <FileDown className="w-4 h-4" />
              <span>Download PDF</span>
            </AnimatedButton>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {result.documents.map((d, idx) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDocIdx(idx)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  selectedDocIdx === idx
                    ? 'bg-cherry-600 text-white border-cherry-700'
                    : 'bg-beige-100 text-ink-800 border-beige-300 hover:border-cherry-400'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{d.docType}</span>
              </button>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-white border border-beige-300 space-y-3 text-xs leading-relaxed">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-beige-200">
              <strong className="text-sm text-ink-900">{activeDoc.title}</strong>
              <span className="font-mono text-[10px] text-ink-500">Jurisdiction: {activeDoc.jurisdiction}</span>
            </div>
            <p className="text-ink-600">{activeDoc.summary}</p>
            <div className="space-y-2 pt-1 font-mono text-[11px] text-ink-800">
              {activeDoc.clauses.map((c, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-beige-100 border-l-2 border-cherry-500">
                  {c.replace(/Company/g, lockedBrandName || result.names[0]?.name || 'Company')}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <AnimatedButton type="button" onClick={onCompletePhase2}>
              <span>Complete Phase 02 &amp; Enter Branding Studio</span>
              <ArrowRight className="w-4 h-4" />
            </AnimatedButton>
          </div>
        </div>
      )}
    </div>
  );
};
