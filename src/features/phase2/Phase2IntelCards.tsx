import React from 'react';
import { Phase2Result } from '@/types/neev';
import { MapPin, Building2, FileSearch, ExternalLink, Star } from 'lucide-react';

export const BestFitIncubatorsCard: React.FC<{ result: Phase2Result | null }> = ({ result }) => {
  const incubators = result?.recommendedIncubators || [];
  if (!result) return null;

  return (
    <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-display text-base font-bold text-ink-900 flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-cherry-600" />
          <span>Best-Fit Nearby Incubation Centers</span>
        </h4>
        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold">
          DPIIT / Maps Match
        </span>
      </div>

      {incubators.length > 0 ? (
        <div className="space-y-2.5">
          {incubators.map((inc, idx) => (
            <div key={idx} className="p-3 rounded-2xl bg-white border border-beige-300 text-xs space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-ink-900">{inc.name}</div>
                <span className="text-[10px] font-mono text-amber-700 shrink-0 inline-flex items-center gap-0.5">
                  <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" /> {inc.rating}
                </span>
              </div>
              <div className="text-[10px] text-ink-600">{inc.address}</div>
              <p className="text-[11px] text-cherry-800 bg-cherry-50 px-2.5 py-1 rounded-lg">{inc.whyItSuits}</p>
              <a
                href={inc.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-mono font-semibold text-cherry-600 hover:underline inline-flex items-center gap-0.5"
              >
                Open Incubator on Maps <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-ink-600">Select a city or India region above to match nearby DPIIT incubation hubs.</p>
      )}
    </div>
  );
};

export const MapsAndPatentIntelRow: React.FC<{ result: Phase2Result }> = ({ result }) => {
  const patents = result.patentInsights || [];
  const mapsNames = result.mapsSimilarNames || [];

  if (!patents.length && !mapsNames.length) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-3 flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-base font-bold text-ink-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-cherry-600" />
            <span>Similar Names on Google Maps</span>
          </h4>
          <span className="text-[10px] font-mono text-ink-500">Local Collision Scan</span>
        </div>

        {mapsNames.length > 0 ? (
          <div className="space-y-2 flex-1">
            {mapsNames.map((m, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-white border border-beige-300 text-xs flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold text-ink-900 truncate">{m.name}</div>
                  <div className="text-[10px] text-ink-600 truncate">{m.category} • {m.address}</div>
                </div>
                <a href={m.mapsUrl} target="_blank" rel="noreferrer" className="text-[10px] font-mono text-cherry-600 hover:underline shrink-0 inline-flex items-center gap-0.5">
                  Map <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ink-600">No direct local business name collisions detected on Google Maps.</p>
        )}
      </div>

      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-3 flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-base font-bold text-ink-900 flex items-center gap-1.5">
            <FileSearch className="w-4 h-4 text-cherry-600" />
            <span>Google Patent Details &amp; Prior-Art</span>
          </h4>
          <span className="text-[10px] font-mono text-cherry-700 bg-cherry-50 px-2 py-0.5 rounded border border-cherry-200">
            Patent API Checked
          </span>
        </div>

        {patents.length > 0 ? (
          <div className="space-y-2.5 flex-1">
            {patents.map((pat, idx) => (
              <div key={idx} className="p-3 rounded-2xl bg-white border border-beige-300 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-beige-100 text-cherry-700 border border-beige-300">
                    {pat.publicationNumber}
                  </span>
                  <span className="text-[10px] text-ink-500">{pat.country} • {pat.filingDate}</span>
                </div>
                <div className="font-bold text-ink-900 line-clamp-2">{pat.title}</div>
                <div className="text-[10px] text-ink-600 truncate"><strong>Assignee:</strong> {pat.assignee}</div>
                {pat.abstract && <p className="text-[11px] text-ink-700 line-clamp-2 leading-relaxed">{pat.abstract}</p>}
                <a href={pat.pdfUrl} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-cherry-600 hover:underline inline-flex items-center gap-0.5 pt-0.5">
                  Open Patent PDF <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ink-600">No conflicting patent prior-art titles found for these terms.</p>
        )}
      </div>
    </div>
  );
};
