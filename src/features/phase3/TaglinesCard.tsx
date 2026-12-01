import React, { useState } from 'react';
import { BrandTagline } from '@/types/neev';
import { Globe, Sparkles, Copy, Check } from 'lucide-react';

export const REGIONAL_TAGLINE_LANGUAGES = [
  'English',
  'Hindi (हिन्दी)',
  'Hinglish',
  'Marathi (मराठी)',
  'Tamil (தமிழ்)',
  'Telugu (తెలుగు)',
  'Bengali (বাংলা)',
  'Gujarati (ગુજરાતી)',
  'Kannada (ಕನ್ನಡ)',
  'Punjabi (ਪੰਜਾਬੀ)',
  'Malayalam (മലയാളം)',
  'Odia (ଓଡ଼ିଆ)',
];

interface TaglinesCardProps {
  heroHeadline: string;
  taglines: BrandTagline[];
  selectedLanguage: string;
  onLanguageChange: (lang: string) => void;
  onRegenerateRegional: (lang: string) => Promise<void>;
  loadingRegional: boolean;
}

export const TaglinesCard: React.FC<TaglinesCardProps> = ({
  heroHeadline,
  taglines,
  selectedLanguage,
  onLanguageChange,
  onRegenerateRegional,
  loadingRegional,
}) => {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const copyLine = (idx: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1400);
  };

  return (
    <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-mono font-bold uppercase text-ink-900">
          Hero Copy &amp; Taglines
        </h4>
        <div className="flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-cherry-600" />
          <select
            aria-label="Regional tagline language"
            value={selectedLanguage}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="px-2.5 py-1 rounded-lg bg-white border border-beige-300 text-[11px] font-semibold text-ink-900 focus:border-cherry-500 focus:outline-none"
          >
            {REGIONAL_TAGLINE_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onRegenerateRegional(selectedLanguage)}
            disabled={loadingRegional}
            className="px-2.5 py-1 rounded-lg bg-cherry-600 hover:bg-cherry-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
          >
            <Sparkles className={`w-3 h-3 ${loadingRegional ? 'animate-spin' : ''}`} />
            <span>{loadingRegional ? 'Generating...' : 'Generate'}</span>
          </button>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-cherry-50 border border-cherry-200 font-display text-base font-bold text-ink-900">
        {heroHeadline}
      </div>

      {taglines.map((tg, i) => (
        <div
          key={i}
          className="p-3 rounded-xl bg-beige-100 border border-beige-300 text-xs flex items-start justify-between gap-2"
        >
          <div className="space-y-0.5">
            <div className="font-semibold text-ink-900">{tg.text}</div>
            {tg.meaning && (
              <div className="text-[11px] text-ink-500">Meaning: {tg.meaning}</div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-[10px] text-cherry-700">[{tg.style}]</span>
            <button
              type="button"
              onClick={() => copyLine(i, tg.text)}
              aria-label="Copy tagline"
              className="p-1 rounded hover:bg-white text-ink-500 hover:text-cherry-700"
            >
              {copiedIdx === i ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
