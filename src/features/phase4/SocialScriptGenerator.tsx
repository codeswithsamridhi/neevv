import React, { useState } from 'react';
import { founderApi } from '@/services/founderApi';
import { AnimatedButton } from '@/components/AnimatedButton';
import { Instagram, Facebook, Sparkles, Copy, Check } from 'lucide-react';

interface ScriptOutput {
  platform: string;
  title: string;
  hook: string;
  bodyScript: string;
  cta: string;
  hashtags: string;
}

export const SocialScriptGenerator: React.FC<{ brandName: string; ideaText: string }> = ({
  brandName,
  ideaText,
}) => {
  const [igTopic, setIgTopic] = useState('Customer Pain & 30-Second Solution');
  const [igLoading, setIgLoading] = useState(false);
  const [igScript, setIgScript] = useState<ScriptOutput | null>(null);

  const [metaTopic, setMetaTopic] = useState('Founder Case Study & ROI Breakdown');
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaScript, setMetaScript] = useState<ScriptOutput | null>(null);

  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);

  const generate = async (platform: 'instagram' | 'meta') => {
    if (platform === 'instagram') {
      setIgLoading(true);
      try {
        const res = await founderApi.generateSocialScript({
          platform: 'instagram',
          brandName,
          ideaText,
          topic: igTopic,
          tone: 'Fast-Paced Reel',
        });
        setIgScript(res);
      } finally {
        setIgLoading(false);
      }
    } else {
      setMetaLoading(true);
      try {
        const res = await founderApi.generateSocialScript({
          platform: 'meta',
          brandName,
          ideaText,
          topic: metaTopic,
          tone: 'Trust & Community',
        });
        setMetaScript(res);
      } finally {
        setMetaLoading(false);
      }
    }
  };

  const copyScript = (platform: string, s: ScriptOutput) => {
    navigator.clipboard.writeText(`${s.title}\n\n${s.hook}\n\n${s.bodyScript}\n\n${s.cta}\n${s.hashtags}`);
    setCopiedPlatform(platform);
    setTimeout(() => setCopiedPlatform(null), 1500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Instagram Reel Script Generator */}
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-ink-900 text-base">
            <Instagram className="w-5 h-5 text-cherry-600" />
            <span>Instagram Script Generator</span>
          </div>
          {igScript && (
            <button type="button" onClick={() => copyScript('ig', igScript)} className="text-xs font-mono text-cherry-700 hover:underline inline-flex items-center gap-1">
              {copiedPlatform === 'ig' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPlatform === 'ig' ? 'Copied' : 'Copy Script'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={igTopic}
            onChange={(e) => setIgTopic(e.target.value)}
            placeholder="Reel angle (e.g. Before vs After GST filing)..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none"
          />
          <AnimatedButton type="button" size="sm" onClick={() => generate('instagram')} disabled={igLoading}>
            <Sparkles className={`w-3.5 h-3.5 ${igLoading ? 'animate-spin' : ''}`} />
            <span>{igLoading ? 'Writing...' : 'Generate IG Script'}</span>
          </AnimatedButton>
        </div>

        {igScript && (
          <div className="p-4 rounded-2xl bg-white border border-beige-300 space-y-2.5 text-xs">
            <div className="font-bold text-cherry-700">{igScript.hook}</div>
            <p className="text-ink-800 whitespace-pre-line leading-relaxed">{igScript.bodyScript}</p>
            <div className="p-2.5 rounded-xl bg-beige-100 text-ink-900 font-semibold">{igScript.cta}</div>
            <div className="text-[11px] font-mono text-ink-500">{igScript.hashtags}</div>
          </div>
        )}
      </div>

      {/* 2. Meta / Facebook Script & Post Generator */}
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-ink-900 text-base">
            <Facebook className="w-5 h-5 text-cherry-600" />
            <span>Meta &amp; Facebook Script / Post Generator</span>
          </div>
          {metaScript && (
            <button type="button" onClick={() => copyScript('meta', metaScript)} className="text-xs font-mono text-cherry-700 hover:underline inline-flex items-center gap-1">
              {copiedPlatform === 'meta' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPlatform === 'meta' ? 'Copied' : 'Copy Post'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={metaTopic}
            onChange={(e) => setMetaTopic(e.target.value)}
            placeholder="Meta post / video script topic..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-beige-300 text-xs text-ink-900 focus:border-cherry-500 focus:outline-none"
          />
          <AnimatedButton type="button" size="sm" onClick={() => generate('meta')} disabled={metaLoading}>
            <Sparkles className={`w-3.5 h-3.5 ${metaLoading ? 'animate-spin' : ''}`} />
            <span>{metaLoading ? 'Writing...' : 'Generate Post / Script'}</span>
          </AnimatedButton>
        </div>

        {metaScript && (
          <div className="p-4 rounded-2xl bg-white border border-beige-300 space-y-2.5 text-xs">
            <div className="font-bold text-cherry-700">{metaScript.hook}</div>
            <p className="text-ink-800 whitespace-pre-line leading-relaxed">{metaScript.bodyScript}</p>
            <div className="p-2.5 rounded-xl bg-beige-100 text-ink-900 font-semibold">{metaScript.cta}</div>
            <div className="text-[11px] font-mono text-ink-500">{metaScript.hashtags}</div>
          </div>
        )}
      </div>
    </div>
  );
};
