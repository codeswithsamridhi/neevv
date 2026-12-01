import React from 'react';
import { Palette } from 'lucide-react';

export interface ColorPreset {
  name: string;
  primary: string;
  accent: string;
}

export const BRAND_COLOR_PRESETS: ColorPreset[] = [
  { name: 'Royal Indigo', primary: '#1E3A8A', accent: '#F59E0B' },
  { name: 'Emerald Forest', primary: '#065F46', accent: '#D97706' },
  { name: 'Midnight Obsidian', primary: '#111827', accent: '#10B981' },
  { name: 'Electric Teal', primary: '#0F766E', accent: '#F97316' },
  { name: 'Crimson Terracotta', primary: '#991B1B', accent: '#EAB308' },
  { name: 'Plum Heritage', primary: '#53162D', accent: '#B84A24' },
];

interface ColorThemePickerProps {
  primaryColor: string;
  accentColor: string;
  themeName: string;
  onChange: (primary: string, accent: string, name: string) => void;
  compact?: boolean;
}

export const ColorThemePicker: React.FC<ColorThemePickerProps> = ({
  primaryColor,
  accentColor,
  themeName,
  onChange,
  compact = false,
}) => {
  return (
    <div className={`${compact ? 'p-3 rounded-2xl bg-white border border-beige-300' : 'pt-3 border-t border-beige-200'} space-y-2.5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-ink-900 flex items-center gap-1.5">
          <Palette className="w-4 h-4 text-cherry-600" />
          <span>Brand Color Theme &amp; Custom Color Wheel</span>
        </span>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-beige-100 border border-beige-300 text-ink-800">
          {themeName}: <strong>{primaryColor}</strong> / <strong>{accentColor}</strong>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Interactive Rainbow Color Wheel Pickers */}
        <label
          title="Click to open Primary Color Wheel"
          className="relative cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white hover:bg-cherry-50 border-2 border-cherry-400 text-xs font-bold text-ink-900 shadow-xs"
        >
          <span
            className="w-6 h-6 rounded-full border-2 border-white shadow-sm shrink-0"
            style={{ background: 'conic-gradient(#ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)' }}
          />
          <span>Primary Color Wheel</span>
          <span className="w-4 h-4 rounded-full border border-black/20" style={{ backgroundColor: primaryColor }} />
          <input
            type="color"
            aria-label="Primary brand color wheel"
            value={primaryColor}
            onChange={(e) => onChange(e.target.value.toUpperCase(), accentColor, 'Custom Color Wheel')}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          />
        </label>

        <label
          title="Click to open Accent Color Wheel"
          className="relative cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white hover:bg-cherry-50 border border-beige-300 text-xs font-bold text-ink-900 shadow-xs"
        >
          <span
            className="w-5 h-5 rounded-full border border-white shadow-sm shrink-0"
            style={{ background: 'conic-gradient(#ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)' }}
          />
          <span>Accent Color</span>
          <span className="w-4 h-4 rounded-full border border-black/20" style={{ backgroundColor: accentColor }} />
          <input
            type="color"
            aria-label="Accent brand color wheel"
            value={accentColor}
            onChange={(e) => onChange(primaryColor, e.target.value.toUpperCase(), 'Custom Color Wheel')}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          />
        </label>

        {BRAND_COLOR_PRESETS.map((preset) => {
          const active = primaryColor.toLowerCase() === preset.primary.toLowerCase() && accentColor.toLowerCase() === preset.accent.toLowerCase();
          return (
            <button
              key={preset.name}
              type="button"
              onClick={() => onChange(preset.primary, preset.accent, preset.name)}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all ${
                active ? 'bg-white border-cherry-600 ring-2 ring-cherry-600/20 text-ink-900 shadow-sm' : 'bg-beige-100 border-beige-300 text-ink-700 hover:bg-white'
              }`}
            >
              <span className="flex -space-x-1">
                <span className="w-3.5 h-3.5 rounded-full border border-white" style={{ backgroundColor: preset.primary }} />
                <span className="w-3.5 h-3.5 rounded-full border border-white" style={{ backgroundColor: preset.accent }} />
              </span>
              <span>{preset.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
