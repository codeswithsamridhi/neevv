import React, { useState } from 'react';
import { founderApi } from '@/services/founderApi';
import { AnimatedButton } from '@/components/AnimatedButton';
import { ColorThemePicker } from './ColorThemePicker';
import { compressReferenceImage, downloadLogoPng } from './logoImageUtils';
import { Sparkles, RefreshCw, Upload, Trash2, Download, Image as ImageIcon, AlertCircle } from 'lucide-react';

interface ReferenceLogo {
  id: string;
  name: string;
  dataUrl: string;
}

interface LogoResult {
  id: string;
  title: string;
  imageUrl: string;
  originalUrl: string;
  source: string;
}

interface LogoStudioProps {
  brandName: string;
  primaryColor: string;
  accentColor: string;
  themeName?: string;
  onColorChange?: (primary: string, accent: string, name: string) => void;
}

export const LogoGeneratorStudio: React.FC<LogoStudioProps> = ({
  brandName,
  primaryColor,
  accentColor,
  themeName = 'Custom Theme',
  onColorChange,
}) => {
  const [stylePrompt, setStylePrompt] = useState('minimalist modern geometric emblem');
  const [referenceNote, setReferenceNote] = useState('');
  const [referenceLogos, setReferenceLogos] = useState<ReferenceLogo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(1);
  const [detectedStyle, setDetectedStyle] = useState('');
  const [logoResults, setLogoResults] = useState<LogoResult[]>([]);

  const handleUploadReferences = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    e.target.value = '';
    for (const file of files) {
      try {
        const compressed = await compressReferenceImage(file);
        setReferenceLogos((prev) => [
          ...prev.slice(-3),
          { id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: file.name, dataUrl: compressed },
        ]);
      } catch {
        setError(`Could not read reference file "${file.name}".`);
      }
    }
  };

  const runLogoGeneration = async (nextRound: number) => {
    if (loading) return;
    setLoading(true);
    setError(null);
    setRound(nextRound);
    try {
      const res = await founderApi.generateLogoImages(
        brandName,
        stylePrompt,
        referenceLogos.map((r) => r.dataUrl),
        referenceNote,
        nextRound,
        primaryColor,
        accentColor
      );
      setLogoResults(res.logos || []);
      setDetectedStyle(res.referenceStyleSummary || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logo generation failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 sm:p-6 shadow-card space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase font-bold text-cherry-700">
            Free AI Image Studio (FLUX / AI Horde) • 100% Original Logos
          </span>
          <h3 className="font-display text-xl font-bold text-ink-900 mt-0.5">
            AI Logo Generator for Phase 2 Brand: <span style={{ color: primaryColor }}>{brandName}</span>
          </h3>
          <p className="text-xs text-ink-600">
            Generates brand-new original AI logo images named <strong>{brandName}</strong> with your Color Wheel theme &amp; uploaded reference style.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <AnimatedButton type="button" size="sm" onClick={() => runLogoGeneration(1)} disabled={loading}>
            <Sparkles className={`w-3.5 h-3.5 ${loading && round === 1 ? 'animate-spin' : ''}`} />
            <span>{loading && round === 1 ? 'Generating AI Logos...' : `Generate ${brandName} Logos`}</span>
          </AnimatedButton>
          <AnimatedButton type="button" variant="outline" size="sm" onClick={() => runLogoGeneration(round + 1)} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading && round > 1 ? 'animate-spin' : ''}`} />
            <span>{loading && round > 1 ? 'Regenerating...' : `Regenerate New Logos${round > 1 ? ` (#${round})` : ''}`}</span>
          </AnimatedButton>
        </div>
      </div>

      {/* Reference Upload + Prompt Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 rounded-2xl bg-white border border-beige-300">
        <div className="lg:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-900">1. Upload Reference Logos</span>
            <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-beige-100 hover:bg-cherry-50 border border-beige-300 text-xs font-semibold text-cherry-700 inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Logo Files</span>
              <input type="file" accept="image/*" multiple onChange={handleUploadReferences} className="hidden" />
            </label>
          </div>

          {referenceLogos.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {referenceLogos.map((ref) => (
                <div key={ref.id} className="relative aspect-square rounded-xl border border-beige-300 bg-beige-50 overflow-hidden">
                  <img src={ref.dataUrl} alt={ref.name} className="w-full h-full object-contain p-1" />
                  <button
                    type="button"
                    onClick={() => setReferenceLogos((prev) => prev.filter((x) => x.id !== ref.id))}
                    aria-label={`Remove ${ref.name}`}
                    className="absolute top-1 right-1 p-1 rounded-full bg-white/90 text-cherry-700 hover:bg-cherry-700 hover:text-white shadow-sm"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-20 rounded-xl border border-dashed border-beige-300 flex items-center justify-center gap-2 text-xs text-ink-500">
              <ImageIcon className="w-4 h-4 text-cherry-600" />
              <span>Optional: upload reference logos to guide style &amp; shape</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-2.5">
          <label htmlFor="logo-style-prompt" className="block text-xs font-bold text-ink-900">
            2. Desired Logo Concept &amp; Reference Style
          </label>
          <input
            id="logo-style-prompt"
            type="text"
            value={stylePrompt}
            onChange={(e) => setStylePrompt(e.target.value)}
            placeholder="e.g. modern geometric monogram crest, sleek fintech icon..."
            className="w-full px-3.5 py-2 rounded-xl bg-beige-50 border border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none"
          />
          <input
            type="text"
            value={referenceNote}
            onChange={(e) => setReferenceNote(e.target.value)}
            placeholder="Optional inspiration cues (e.g. bold edges, clean negative space, circular seal)..."
            className="w-full px-3.5 py-2 rounded-xl bg-beige-50 border border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none"
          />
          {detectedStyle && (
            <div className="text-[11px] font-mono text-cherry-700 bg-cherry-50 border border-cherry-200 px-3 py-1 rounded-lg">
              AI Design Direction: <strong>{detectedStyle}</strong>
            </div>
          )}
        </div>
      </div>

      {onColorChange && (
        <ColorThemePicker
          primaryColor={primaryColor}
          accentColor={accentColor}
          themeName={themeName}
          onChange={onColorChange}
          compact
        />
      )}

      {error && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
          <span>{error}</span>
        </div>
      )}

      {logoResults.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {logoResults.map((logo, idx) => (
            <div key={logo.id} className="bg-white border border-beige-300 hover:border-cherry-400 rounded-2xl p-3 flex flex-col justify-between gap-2.5 transition-all">
              <div className="aspect-square rounded-xl bg-white overflow-hidden flex items-center justify-center border border-beige-200 shadow-inner">
                <img src={logo.imageUrl} alt={logo.title} className="w-full h-full object-contain p-2" />
              </div>
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-ink-900 line-clamp-1">{logo.title}</div>
                <div className="text-[10px] text-ink-500 truncate">{logo.source}</div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadLogoPng(logo.imageUrl, `${brandName}-logo-${idx + 1}`)}
                  className="py-1.5 rounded-lg bg-cherry-600 hover:bg-cherry-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Download className="w-3 h-3" /> PNG
                </button>
                <a
                  href={logo.imageUrl}
                  download={`${brandName}-logo-${idx + 1}.${logo.imageUrl.includes('svg') ? 'svg' : 'jpg'}`}
                  className="py-1.5 rounded-lg bg-cherry-50 hover:bg-cherry-100 text-cherry-700 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Download className="w-3 h-3" /> Save
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 rounded-2xl border border-dashed border-beige-300 text-center text-xs text-ink-500">
          Click <strong>Generate {brandName} Logos</strong> to generate 4 original AI brand logos — use <strong>Regenerate New Logos</strong> anytime for fresh designs.
        </div>
      )}
    </div>
  );
};
