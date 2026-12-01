import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface PaletteSwatch {
  name: string;
  hex: string;
  role: string;
}

interface BrandPreviewCardProps {
  brandName: string;
  primaryHex: string;
  palette: PaletteSwatch[];
  onUpdateSwatch: (idx: number, hex: string) => void;
}

export const BrandPreviewCard: React.FC<BrandPreviewCardProps> = ({
  brandName,
  primaryHex,
  palette,
  onUpdateSwatch,
}) => {
  const [logoStyle, setLogoStyle] = useState<'crest' | 'minimal' | 'split'>('crest');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const copyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1500);
  };

  return (
    <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-mono font-bold uppercase text-ink-900">SVG Wordmark &amp; Editable Palette</h3>
        <div className="flex gap-1">
          {(['crest', 'minimal', 'split'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setLogoStyle(st)}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono uppercase font-bold border ${logoStyle === st ? 'bg-cherry-600 text-white border-cherry-700' : 'bg-beige-100 text-ink-700 border-beige-300'}`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="h-32 rounded-2xl bg-ink-900 flex items-center justify-center p-5 border border-beige-300">
        <svg viewBox="0 0 320 72" className="w-full max-w-[270px] h-14">
          {logoStyle === 'crest' && <rect x="6" y="10" width="52" height="52" rx="14" fill={primaryHex} />}
          {logoStyle === 'split' && <polygon points="8,58 32,12 56,58" fill={primaryHex} />}
          {logoStyle === 'minimal' && <circle cx="32" cy="36" r="18" fill="none" stroke={primaryHex} strokeWidth="6" />}
          <text x="24" y="44" fill="#FFFDF9" fontWeight="800" fontSize="22" fontFamily="Georgia, serif">{logoStyle !== 'minimal' ? brandName.slice(0, 1).toUpperCase() : ''}</text>
          <text x="72" y="45" fill="#F6F1E9" fontWeight="800" fontSize="28" fontFamily="Plus Jakarta Sans, sans-serif">{brandName}</text>
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {palette.map((c, idx) => (
          <div key={idx} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-beige-100 border border-beige-300 hover:border-cherry-400 text-left">
            <label title={`Click to change ${c.name} color`} className="relative w-7 h-7 rounded-lg border border-black/20 shrink-0 cursor-pointer overflow-hidden" style={{ backgroundColor: c.hex }}>
              <input type="color" aria-label={`Edit ${c.name} color`} value={c.hex} onChange={(e) => onUpdateSwatch(idx, e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
            </label>
            <button type="button" onClick={() => copyHex(c.hex)} className="min-w-0 flex-1 text-left">
              <div className="text-xs font-bold text-ink-900 truncate">{c.name}</div>
              <div className="text-[10px] font-mono text-ink-600 flex items-center gap-1">{c.hex} {copiedHex === c.hex ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-2.5 h-2.5" />}</div>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
