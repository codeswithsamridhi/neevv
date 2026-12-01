import React from 'react';
import { AnimatedButton } from '@/components/AnimatedButton';
import { THEME_GROUPS, REGION_GROUPS, AUDIENCE_GROUPS, DOMAIN_OPTIONS } from './regionsData';
import { Sparkles, Globe, Users, Palette, Tag, Link2, FileText } from 'lucide-react';

interface NameIntakePanelProps {
  description: string;
  setDescription: (v: string) => void;
  theme: string;
  setTheme: (v: string) => void;
  region: string;
  setRegion: (v: string) => void;
  audience: string;
  setAudience: (v: string) => void;
  domainPref: string;
  setDomainPref: (v: string) => void;
  keywords: string;
  setKeywords: (v: string) => void;
  loading: boolean;
  onGenerate: () => void;
}

export const NameIntakePanel: React.FC<NameIntakePanelProps> = ({
  description,
  setDescription,
  theme,
  setTheme,
  region,
  setRegion,
  audience,
  setAudience,
  domainPref,
  setDomainPref,
  keywords,
  setKeywords,
  loading,
  onGenerate,
}) => {
  const selectClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-beige-300 text-xs font-semibold text-ink-900 focus:border-cherry-500 focus:outline-none cursor-pointer';

  return (
    <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 sm:p-6 shadow-card space-y-4">
      <div className="border-b border-beige-200 pb-3">
        <span className="text-[10px] font-mono uppercase tracking-wider text-cherry-700 font-bold">
          Phase 02 • Name &amp; Documentation
        </span>
        <h2 className="font-display text-xl font-bold text-ink-900 mt-1">
          Tell Neev Your Naming &amp; Jurisdiction Specs
        </h2>
        <p className="text-xs text-ink-500 mt-0.5">
          Describe your venture and select theme, region, audience, and domain to generate brand names and tailored legal documents.
        </p>
      </div>

      {/* Business Description Box */}
      <div className="space-y-1.5">
        <label htmlFor="p2-description" className="text-xs font-semibold text-ink-900 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-cherry-600" />
          Startup Description Box
        </label>
        <textarea
          id="p2-description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your product, customers, pricing model, and what makes it unique..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none leading-relaxed"
        />
      </div>

      {/* 1. Theme Dropdown */}
      <div className="space-y-1.5">
        <label htmlFor="p2-theme" className="text-xs font-semibold text-ink-900 flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-cherry-600" />
          1. Brand Theme / Vibe
        </label>
        <select id="p2-theme" value={theme} onChange={(e) => setTheme(e.target.value)} className={selectClass}>
          {THEME_GROUPS.map((grp) => (
            <optgroup key={grp.group} label={grp.group}>
              {grp.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* 2. Region Dropdown */}
      <div className="space-y-1.5">
        <label htmlFor="p2-region" className="text-xs font-semibold text-ink-900 flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-cherry-600" />
          2. Region &amp; Legal Jurisdiction
        </label>
        <select id="p2-region" value={region} onChange={(e) => setRegion(e.target.value)} className={selectClass}>
          {REGION_GROUPS.map((grp) => (
            <optgroup key={grp.group} label={grp.group}>
              {grp.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* 3. Target Audience Dropdown */}
      <div className="space-y-1.5">
        <label htmlFor="p2-audience" className="text-xs font-semibold text-ink-900 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-cherry-600" />
          3. Primary Target Audience
        </label>
        <select id="p2-audience" value={audience} onChange={(e) => setAudience(e.target.value)} className={selectClass}>
          {AUDIENCE_GROUPS.map((grp) => (
            <optgroup key={grp.group} label={grp.group}>
              {grp.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* 4. Domain Dropdown */}
      <div className="space-y-1.5">
        <label htmlFor="p2-domain" className="text-xs font-semibold text-ink-900 flex items-center gap-1.5">
          <Link2 className="w-3.5 h-3.5 text-cherry-600" />
          4. Preferred Domain Extension
        </label>
        <select id="p2-domain" value={domainPref} onChange={(e) => setDomainPref(e.target.value)} className={selectClass}>
          {DOMAIN_OPTIONS.map((d) => {
            const val = d.split(' ')[0];
            return <option key={val} value={val}>{d}</option>;
          })}
        </select>
      </div>

      {/* Optional Seed Word */}
      <div className="space-y-1.5">
        <label htmlFor="p2-keywords" className="text-xs font-semibold text-ink-900 flex items-center gap-1">
          <Tag className="w-3 h-3 text-cherry-600" /> Seed Word / Root (optional)
        </label>
        <input
          id="p2-keywords"
          type="text"
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
          placeholder="e.g. Vastra, Khata, Flow..."
          className="w-full px-3.5 py-2 rounded-xl bg-white border-2 border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none"
        />
      </div>

      <AnimatedButton type="button" onClick={onGenerate} disabled={loading} className="w-full py-3">
        <Sparkles className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        <span>
          {loading
            ? 'Checking Name Availability & Drafting Docs...'
            : 'Generate Names & Regional Docs'}
        </span>
      </AnimatedButton>
    </div>
  );
};
