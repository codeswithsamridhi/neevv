import React from 'react';
import { MarketDeepDive } from '@/types/founder';
import { IndianRupee, TrendingUp, Landmark, MapPin, Globe2, ExternalLink, RefreshCw } from 'lucide-react';

interface Props {
  data: MarketDeepDive | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export const MarketDeepDivePanel: React.FC<Props> = ({ data, loading, error, onRefresh }) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#231419] flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#53162D]" />
            <span>India Market Sizing (₹ Crore), Growth &amp; Budget Recognition</span>
          </h2>
          <p className="text-xs text-[#5E4B51]">
            Live estimates grounded in Scrapingdog Google SERP &amp; Gemini synthesis.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="px-3 py-1.5 rounded-lg border border-[#DDD3C5] bg-white hover:bg-[#EFE8DC] text-xs font-semibold text-[#231419] inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#53162D] ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Analyzing Market...' : 'Refresh Intel'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#FFDAD6]/40 border border-[#BA1A1A]/30 text-xs text-[#93000A]">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="h-24 rounded-xl bg-white border border-[#DDD3C5]" />
          ))}
        </div>
      ) : data ? (
        <>
          {/* TAM / SAM / SOM in INR */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Total Addressable Market (TAM)', value: data.marketSizeInr.tamInr },
              { label: 'Serviceable Market (SAM)', value: data.marketSizeInr.samInr },
              { label: 'Obtainable India Target (SOM)', value: data.marketSizeInr.somInr },
            ].map((item) => (
              <div key={item.label} className="bg-white border border-[#DDD3C5] rounded-xl p-4 space-y-1">
                <div className="text-xs font-semibold text-[#5E4B51]">{item.label}</div>
                <div className="text-xl font-bold text-[#53162D]">{item.value}</div>
              </div>
            ))}
          </div>

          {/* Market Area, Growth & Budget Recognition */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-[#DDD3C5] rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#5E4B51] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#53162D]" /> Target Market Area
              </div>
              <p className="text-sm font-medium text-[#231419] leading-relaxed">{data.marketArea}</p>
            </div>

            <div className="bg-white border border-[#DDD3C5] rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#5E4B51] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#0F3D24]" /> Chance of Growth
              </div>
              <div className="text-lg font-bold text-[#0F3D24]">{data.chanceOfGrowth.cagrPercent}</div>
              <p className="text-xs text-[#5E4B51] leading-relaxed">{data.chanceOfGrowth.summary}</p>
            </div>

            <div className="bg-[#F2E2E7]/50 border border-[#53162D]/20 rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#53162D] flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5" /> India Budget &amp; Govt Recognition
              </div>
              <div className="text-sm font-bold text-[#231419]">{data.indiaBudgetRecognition.schemeTitle}</div>
              <p className="text-xs text-[#5E4B51] leading-relaxed">{data.indiaBudgetRecognition.highlights}</p>
            </div>
          </div>

          {/* Recently Funded Startups: Regional vs Global */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              { title: 'Recently Funded Similar Startups (India / Regional)', icon: MapPin, items: data.recentlyFundedRegional },
              { title: 'Recently Funded Similar Startups (Worldwide)', icon: Globe2, items: data.recentlyFundedGlobal },
            ].map((group) => {
              const Icon = group.icon;
              return (
                <div key={group.title} className="bg-white border border-[#DDD3C5] rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-[#231419] flex items-center gap-1.5">
                    <Icon className="w-4 h-4 text-[#53162D]" />
                    <span>{group.title}</span>
                  </h3>
                  <div className="space-y-2.5">
                    {group.items.map((startup, idx) => (
                      <div key={idx} className="p-3 rounded-lg bg-[#EFE8DC] border border-[#DDD3C5] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-[#231419]">{startup.name}</span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#E4F3EA] text-[#0F3D24]">
                            {startup.round}
                          </span>
                        </div>
                        <div className="text-xs text-[#5E4B51]">
                          {startup.location} • Investors: {startup.investors}
                        </div>
                        <a
                          href={startup.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-[#53162D] hover:underline inline-flex items-center gap-1"
                        >
                          Source Link <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
};
