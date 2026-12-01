import React from 'react';
import { Phase1Report } from '@/types/neev';
import { Skull, ExternalLink, Search, MessageSquareWarning } from 'lucide-react';

interface GraveyardEvidenceCardProps {
  report: Phase1Report;
}

export const GraveyardEvidenceCard: React.FC<GraveyardEvidenceCardProps> = ({ report }) => {
  return (
    <div className="space-y-4">
      {/* Autocomplete Breadth & PAA Pain Signals */}
      <div className="bg-beige-50 border border-beige-300 rounded-2xl p-4 space-y-3">
        <h4 className="text-xs font-mono font-bold uppercase text-ink-900 flex items-center gap-1.5">
          <Search className="w-3.5 h-3.5 text-cherry-600" /> Similar Startup FAQs &amp; Pain Signals
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {report.autocompleteQueries.map((q, idx) => (
            <a
              key={idx}
              href={`https://www.google.com/search?q=${encodeURIComponent(q)}`}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-beige-200 hover:bg-cherry-100 text-ink-800 border border-beige-300 inline-flex items-center gap-1"
            >
              {q} <ExternalLink className="w-2.5 h-2.5 text-cherry-600" />
            </a>
          ))}
        </div>

        <div className="space-y-1.5 pt-1">
          {report.paaPainQuestions.map((p, idx) => (
            <a
              key={idx}
              href={p.url}
              target="_blank"
              rel="noreferrer"
              className="block p-2 rounded-xl bg-beige-100 hover:bg-cherry-50 border border-beige-300 text-xs text-ink-800"
            >
              <MessageSquareWarning className="w-3 h-3 text-cherry-600 inline mr-1.5" />
              {p.question}
            </a>
          ))}
        </div>
      </div>

      {/* Similar Startups That Failed */}
      <div className="bg-cherry-900 text-white rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-cherry-200">
          <Skull className="w-4 h-4" />
          <span>Similar Startups That Failed (Why &amp; Where)</span>
        </div>
        {report.graveyard.map((dead, idx) => (
          <div key={idx} className="p-3 rounded-xl bg-black/25 border border-cherry-700/60 text-xs space-y-1">
            <div className="font-bold">{dead.name} ({dead.year} • {dead.whereFailed})</div>
            <p className="text-cherry-100">{dead.whyFailed}</p>
            <p className="text-[11px] font-mono text-amber-200">Fix: {dead.lessonForYou}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
