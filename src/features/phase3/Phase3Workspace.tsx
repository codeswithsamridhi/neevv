import React, { useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { neevApi } from '@/services/api';
import { founderApi } from '@/services/founderApi';
import { AnimatedButton } from '@/components/AnimatedButton';
import { LogoGeneratorStudio } from './LogoGeneratorStudio';
import { TaglinesCard, REGIONAL_TAGLINE_LANGUAGES } from './TaglinesCard';
import { ColorThemePicker } from './ColorThemePicker';
import { BrandPreviewCard } from './BrandPreviewCard';
import { Palette, Rocket, CheckSquare, Square, ArrowRight, Sparkles, Upload, FileText } from 'lucide-react';

const TONES = ['Bold & Direct', 'Enterprise Authority', 'Playful & Modern', 'Minimalist Luxury'];

export const Phase3Workspace: React.FC<{ onNextPhase?: () => void }> = ({ onNextPhase }) => {
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const lockedBrandName = useNeevStore((s) => s.lockedBrandName);
  const chatMessages = useNeevStore((s) => s.chatMessages);
  const phase3Result = useNeevStore((s) => s.phase3Result);
  const setPhase3Result = useNeevStore((s) => s.setPhase3Result);
  const setCreditStats = useNeevStore((s) => s.setCreditStats);
  const tickStep = useNeevStore((s) => s.tickStep);
  const setActiveStep = useNeevStore((s) => s.setActiveStep);

  const [tone, setTone] = useState('Bold & Direct');
  const [taglineLanguage, setTaglineLanguage] = useState('English');
  const [primaryColor, setPrimaryColor] = useState('#1E3A8A');
  const [accentColor, setAccentColor] = useState('#F59E0B');
  const [colorThemeName, setColorThemeName] = useState('Royal Indigo');
  const [brandDescription, setBrandDescription] = useState('');
  const [uploadedPdfName, setUploadedPdfName] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingRegional, setLoadingRegional] = useState(false);

  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const brandName = activeIdea?.lockedBrandName || lockedBrandName || 'NeevVenture';
  const ideaText = activeIdea?.ideaText || chatMessages.find((m) => m.role === 'user')?.content || 'Startup technology platform';

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    setUploadedPdfName(file.name);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result === 'string') {
          const parsed = await founderApi.extractBrandPdf(file.name, reader.result);
          setBrandDescription((prev) => (prev ? `${prev}\n\n[From ${parsed.filename}]: ${parsed.extractedText}` : parsed.extractedText));
        }
      } catch {
        setBrandDescription((prev) => `${prev}\n[Attached Brand Document: ${file.name}]`.trim());
      } finally {
        setUploadingPdf(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await neevApi.generatePhase3({
        brandName,
        ideaText,
        audience: 'Indian Founders & SMBs',
        tone,
        brandDescription: brandDescription.trim(),
        taglineLanguage,
        primaryColor,
        accentColor,
        colorThemeName,
      });
      setPhase3Result(res);
      if (res.creditStats) setCreditStats(res.creditStats);
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateRegionalTaglines = async (lang: string) => {
    if (loadingRegional || !phase3Result) return;
    setLoadingRegional(true);
    try {
      const res = await founderApi.generateRegionalTaglines({ brandName, ideaText, tone, language: lang, brandDescription: brandDescription.trim() });
      setPhase3Result({ ...phase3Result, taglineLanguage: res.taglineLanguage, heroHeadline: res.heroHeadline, taglines: res.taglines });
    } finally { setLoadingRegional(false); }
  };

  const toggleTask = (id: string) => {
    if (!phase3Result) return;
    setPhase3Result({ ...phase3Result, launchChecklist: phase3Result.launchChecklist.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) });
  };

  const handleColorThemeChange = (p: string, a: string, name: string) => {
    setPrimaryColor(p);
    setAccentColor(a);
    setColorThemeName(name);
    if (phase3Result && phase3Result.palette.length >= 2) {
      const updated = phase3Result.palette.map((c, i) =>
        i === 0 ? { ...c, name: `${name} Primary`, hex: p } : i === 1 ? { ...c, name: 'Secondary Accent', hex: a } : c
      );
      setPhase3Result({ ...phase3Result, palette: updated });
    }
  };

  const updatePaletteHex = (idx: number, hex: string) => {
    const upper = hex.toUpperCase();
    if (idx === 0) setPrimaryColor(upper);
    if (idx === 1) setAccentColor(upper);
    setColorThemeName('Custom Palette');
    if (phase3Result) {
      setPhase3Result({
        ...phase3Result,
        palette: phase3Result.palette.map((c, i) => (i === idx ? { ...c, hex: upper } : c)),
      });
    }
  };

  const primaryHex = primaryColor || phase3Result?.palette[0]?.hex || '#1E3A8A';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Control Banner + Brand Description & PDF Upload */}
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 sm:p-6 shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase font-bold text-cherry-700">Phase 03 • Branding, Vision &amp; Execution</span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink-900 mt-1">
              Identity, Logos &amp; Phase Plan for <span className="text-cherry-600">{brandName}</span>
            </h1>
            <p className="text-xs text-ink-600 mt-1">
              Craft your visual identity, generate custom logos from reference uploads, and track your phase-wise launch plan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select aria-label="Brand voice tone" value={tone} onChange={(e) => setTone(e.target.value)} className="px-3 py-2 rounded-xl bg-beige-100 border border-beige-300 text-xs font-semibold text-ink-900 focus:border-cherry-500 focus:outline-none">
              {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select aria-label="Regional tagline language" value={taglineLanguage} onChange={(e) => setTaglineLanguage(e.target.value)} className="px-3 py-2 rounded-xl bg-beige-100 border border-beige-300 text-xs font-semibold text-ink-900 focus:border-cherry-500 focus:outline-none">
              {REGIONAL_TAGLINE_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <AnimatedButton type="button" onClick={handleGenerate} disabled={loading}>
              <Sparkles className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Generating Brand Kit...' : 'Generate Brand & Phase Plan'}</span>
            </AnimatedButton>
          </div>
        </div>

        {/* Brand Description Box + PDF Upload */}
        <div className="pt-3 border-t border-beige-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="p3-brand-desc" className="text-xs font-bold text-ink-900 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-cherry-600" />
              <span>Brand Description Box (Personality, Story &amp; Positioning)</span>
            </label>
            <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-white hover:bg-cherry-50 border border-beige-300 text-xs font-semibold text-cherry-700 inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingPdf ? 'Reading PDF...' : uploadedPdfName ? `PDF Loaded: ${uploadedPdfName}` : 'Upload Brand Brief PDF'}</span>
              <input type="file" accept=".pdf,application/pdf" onChange={handlePdfUpload} className="hidden" />
            </label>
          </div>
          <textarea
            id="p3-brand-desc"
            rows={3}
            value={brandDescription}
            onChange={(e) => setBrandDescription(e.target.value)}
            placeholder="Describe your brand aesthetics, values, customer promise, or upload a PDF brief above..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none leading-relaxed"
          />
          <ColorThemePicker
            primaryColor={primaryColor}
            accentColor={accentColor}
            themeName={colorThemeName}
            onChange={handleColorThemeChange}
          />
        </div>
      </div>

      {!phase3Result ? (
        <div className="bg-beige-50 border-2 border-dashed border-beige-300 rounded-3xl p-10 text-center space-y-2">
          <Palette className="w-10 h-10 text-cherry-600 mx-auto" />
          <h3 className="font-display text-xl font-bold text-ink-900">Ready to Craft {brandName}&rsquo;s Identity</h3>
          <p className="text-sm text-ink-600 max-w-md mx-auto">Add your brand description or upload a PDF brief above, then click Generate Brand &amp; Phase Plan.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            <BrandPreviewCard
              brandName={brandName}
              primaryHex={primaryHex}
              palette={phase3Result.palette}
              onUpdateSwatch={updatePaletteHex}
            />

            <TaglinesCard heroHeadline={phase3Result.heroHeadline} taglines={phase3Result.taglines} selectedLanguage={taglineLanguage} onLanguageChange={setTaglineLanguage} onRegenerateRegional={handleRegenerateRegionalTaglines} loadingRegional={loadingRegional} />
          </div>

          <div className="lg:col-span-7 bg-beige-50 border border-beige-300 rounded-3xl p-6 shadow-card space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Rocket className="w-5 h-5 text-cherry-600" /><h3 className="font-display text-xl font-bold text-ink-900">Phase-Wise Execution Plan</h3></div>
                <span className="text-xs font-mono font-bold text-cherry-700">{phase3Result.launchChecklist.filter((t) => t.done).length}/{phase3Result.launchChecklist.length} Done</span>
              </div>
              <div className="space-y-3">
                {phase3Result.launchChecklist.map((item) => (
                  <button key={item.id} type="button" onClick={() => toggleTask(item.id)} className={`w-full p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${item.done ? 'bg-emerald-50 border-emerald-300' : 'bg-beige-100 border-beige-300 hover:border-cherry-400'}`}>
                    {item.done ? <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" /> : <Square className="w-5 h-5 text-cherry-600 shrink-0 mt-0.5" />}
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold text-cherry-700">{item.day}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-beige-300 text-ink-700">{item.channel}</span>
                      </div>
                      <p className={`text-sm font-semibold mt-1 ${item.done ? 'line-through text-ink-500' : 'text-ink-900'}`}>{item.task}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <div className="pt-4 border-t border-beige-200 flex justify-end">
              <AnimatedButton type="button" onClick={() => { tickStep('phase3', true); if (onNextPhase) onNextPhase(); else setActiveStep('phase4'); }}>
                <span>Complete Branding &amp; Launch Social Growth</span><ArrowRight className="w-4 h-4" />
              </AnimatedButton>
            </div>
          </div>
        </div>
      )}

      {/* Google Gemini Original Brand Logo Generator (using Phase 2 Brand Name & Color Wheel) */}
      <LogoGeneratorStudio brandName={brandName} primaryColor={primaryColor} accentColor={accentColor} themeName={colorThemeName} onColorChange={handleColorThemeChange} />
    </div>
  );
};
