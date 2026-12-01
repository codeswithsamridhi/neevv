import { useNeevStore } from '@/store/useNeevStore';
import { founderApi } from './founderApi';
import { neevApi } from './api';
import { CompetitorsDeepResponse, DailyMarketIntel, DiscoveredOpportunity, MarketDeepDive } from '@/types/founder';

const inFlight = new Map<string, Promise<unknown>>();
let lastWarmedIdea = '';

function runOnce<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = fn().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, p);
  return p;
}

export function ensureMarketDeepDive(ideaText: string): Promise<MarketDeepDive> {
  const store = useNeevStore.getState();
  const cached = store.marketDeepDiveByIdea[ideaText];
  if (cached) return Promise.resolve(cached);
  return runOnce(`market:${ideaText}`, async () => {
    const res = await founderApi.fetchMarketDeepDive(ideaText);
    useNeevStore.getState().setMarketDeepDiveCache(ideaText, res);
    return res;
  });
}

export function ensureCompetitorsDeep(ideaText: string): Promise<CompetitorsDeepResponse> {
  const store = useNeevStore.getState();
  const cached = store.competitorsByIdea[ideaText];
  if (cached) return Promise.resolve(cached);
  return runOnce(`comp:${ideaText}`, async () => {
    const res = await founderApi.fetch15PlusCompetitors(ideaText);
    useNeevStore.getState().setCompetitorsCache(ideaText, res);
    return res;
  });
}

export function ensureDailyIntel(ideaText: string, verdict: string, score: number): Promise<DailyMarketIntel> {
  const existing = useNeevStore.getState().dailyIntel;
  if (existing && lastWarmedIdea === ideaText) return Promise.resolve(existing);
  return runOnce(`daily:${ideaText}`, async () => {
    const res = await founderApi.fetchDailyIntel(ideaText, verdict, score);
    useNeevStore.getState().setDailyIntel(res);
    if (res.creditStats) useNeevStore.getState().setCreditStats(res.creditStats);
    return res;
  });
}

export function ensureDiscoveredOpportunities(ideaText: string, ideasList: string[]): Promise<DiscoveredOpportunity[]> {
  const existing = useNeevStore.getState().discoveredOpportunities;
  if (existing.length > 0 && lastWarmedIdea === ideaText) return Promise.resolve(existing);
  return runOnce(`discover:${ideaText}`, async () => {
    const res = await founderApi.discoverOpportunities(ideaText.slice(0, 60), ideasList);
    useNeevStore.getState().setDiscoveredOpportunities(res.opportunities);
    if (res.creditStats) useNeevStore.getState().setCreditStats(res.creditStats);
    return res.opportunities;
  });
}

/**
 * Fires immediately after Phase 1 finalization so Dashboard, Market Research,
 * Competitors, Discovery, and Assistant Phases 2-4 load in the background with zero wait later.
 */
export function prefetchAllDashboards(ideaText: string, verdict: string, score: number): void {
  const cleanIdea = ideaText.trim();
  if (!cleanIdea) return;

  const isNewIdea = lastWarmedIdea !== cleanIdea;
  if (isNewIdea) {
    lastWarmedIdea = cleanIdea;
    const s = useNeevStore.getState();
    s.setDailyIntel(null);
    s.setDiscoveredOpportunities([]);
  }

  const state = useNeevStore.getState();
  const ideasList = state.savedIdeas.map((i) => i.ideaText).filter(Boolean);
  const seedBrand = state.lockedBrandName || cleanIdea.split(' ').slice(0, 2).join('') || 'NeevVenture';

  const tasks: Promise<unknown>[] = [
    ensureMarketDeepDive(cleanIdea),
    ensureCompetitorsDeep(cleanIdea),
    ensureDailyIntel(cleanIdea, verdict, score),
    ensureDiscoveredOpportunities(cleanIdea, ideasList),
  ];

  if (isNewIdea || !state.phase2Result) {
    tasks.push(
      runOnce(`p2:${cleanIdea}`, async () => {
        const res = await neevApi.generatePhase2({
          ideaText: cleanIdea,
          theme: 'Sanskrit / Indian Root',
          region: 'India (MCA + DPIIT Startup India)',
          audience: 'Indian SMBs & Kirana / Retail Merchants',
          domainPref: '.in',
          keywords: '',
        });
        useNeevStore.getState().setPhase2Result({
          recommendedEntity: res.recommendedEntity,
          names: res.names,
          documents: res.documents,
          patentInsights: res.patentInsights,
          patentBlockedNames: res.patentBlockedNames,
          mapsSimilarNames: res.mapsSimilarNames,
          recommendedIncubators: res.recommendedIncubators,
        }, true);
        if (res.creditStats) useNeevStore.getState().setCreditStats(res.creditStats);
        return res;
      })
    );
  }

  if (isNewIdea || !state.phase3Result) {
    tasks.push(
      runOnce(`p3:${cleanIdea}`, async () => {
        const res = await neevApi.generatePhase3({
          brandName: seedBrand,
          ideaText: cleanIdea,
          audience: 'Indian SMBs & Consumers',
          tone: 'Bold & Direct',
        });
        useNeevStore.getState().setPhase3Result({
          brandName: res.brandName,
          heroHeadline: res.heroHeadline,
          taglines: res.taglines,
          palette: res.palette,
          launchChecklist: res.launchChecklist,
          taglineLanguage: res.taglineLanguage,
        }, true);
        if (res.creditStats) useNeevStore.getState().setCreditStats(res.creditStats);
        return res;
      })
    );
  }

  if (isNewIdea || !state.phase4Result) {
    tasks.push(
      runOnce(`p4:${cleanIdea}`, async () => {
        const res = await neevApi.generatePhase4({
          brandName: seedBrand,
          ideaText: cleanIdea,
          goal: 'First 100 Paying Users',
          budgetInr: 15000,
          competitorHandle: '',
        });
        useNeevStore.getState().setPhase4Result({
          instagramCampaign: res.instagramCampaign,
          twitterThread: res.twitterThread,
          facebookCampaign: res.facebookCampaign,
          budgetSplit: res.budgetSplit,
        }, true);
        if (res.creditStats) useNeevStore.getState().setCreditStats(res.creditStats);
        return res;
      })
    );
  }

  void Promise.allSettled(tasks);
}
