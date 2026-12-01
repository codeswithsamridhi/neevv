import React, { useState } from 'react';
import { Phase4Result } from '@/types/neev';
import { Instagram, Twitter, Facebook, Copy, Check, Hash, Clock } from 'lucide-react';

export const SocialChannelCards: React.FC<{ result: Phase4Result }> = ({ result }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {/* 1. Instagram Trends & Reels */}
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-ink-900 text-sm">
            <Instagram className="w-4 h-4 text-cherry-600" />
            <span>Instagram Reels</span>
          </div>
          <span className="text-[10px] font-mono text-ink-500 flex items-center gap-1">
            <Clock className="w-3 h-3 text-cherry-600" /> {result.instagramCampaign.bestTimes}
          </span>
        </div>

        <div className="space-y-2">
          {result.instagramCampaign.reelHooks.map((hook, idx) => (
            <div key={idx} className="p-3 rounded-2xl bg-beige-100 border border-beige-300 text-xs text-ink-800 space-y-1.5">
              <div className="font-mono text-[10px] font-bold text-cherry-700">HOOK #{idx + 1}</div>
              <p className="leading-relaxed">{hook}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {result.instagramCampaign.hashtags.map((tag, idx) => (
            <span key={idx} className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cherry-50 text-cherry-700 border border-cherry-200 inline-flex items-center gap-0.5">
              <Hash className="w-2.5 h-2.5" /> {tag.replace('#', '')}
            </span>
          ))}
        </div>
      </div>

      {/* 2. Twitter / X Viral Thread */}
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-ink-900 text-sm">
            <Twitter className="w-4 h-4 text-cherry-600" />
            <span>X / Twitter Launch Thread</span>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('x', result.twitterThread.join('\n\n'))}
            className="text-xs font-mono text-cherry-600 hover:underline inline-flex items-center gap-1"
          >
            {copiedKey === 'x' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'x' ? 'Copied' : 'Copy Thread'}</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {result.twitterThread.map((tweet, idx) => (
            <div key={idx} className="p-3 rounded-2xl bg-beige-100 border border-beige-300 text-xs text-ink-800 space-y-1">
              <p className="leading-relaxed">{tweet}</p>
              <div className={`text-[10px] font-mono text-right ${tweet.length > 280 ? 'text-cherry-700 font-bold' : 'text-ink-500'}`}>
                {tweet.length}/280 chars
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Facebook & Meta Paid Ad Angle */}
      <div className="bg-beige-50 border border-beige-300 rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-ink-900 text-sm">
            <Facebook className="w-4 h-4 text-cherry-600" />
            <span>Facebook &amp; Meta Ad</span>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('fb', `${result.facebookCampaign.adHeadline}\n${result.facebookCampaign.adBody}`)}
            className="text-xs font-mono text-cherry-600 hover:underline inline-flex items-center gap-1"
          >
            {copiedKey === 'fb' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'fb' ? 'Copied' : 'Copy Ad'}</span>
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="p-3 rounded-xl bg-beige-100 border border-beige-300">
            <div className="flex justify-between font-mono text-[10px] text-ink-500 mb-1">
              <span>AD HEADLINE</span>
              <span>{result.facebookCampaign.adHeadline.length}/40</span>
            </div>
            <div className="font-bold text-ink-900">{result.facebookCampaign.adHeadline}</div>
          </div>

          <div className="p-3 rounded-xl bg-beige-100 border border-beige-300">
            <div className="flex justify-between font-mono text-[10px] text-ink-500 mb-1">
              <span>AD BODY</span>
              <span>{result.facebookCampaign.adBody.length}/125</span>
            </div>
            <p className="text-ink-800 leading-relaxed">{result.facebookCampaign.adBody}</p>
          </div>

          <div className="flex items-center justify-between pt-1 text-[11px] font-mono">
            <span className="text-ink-500">Audience: {result.facebookCampaign.targetGroups}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
