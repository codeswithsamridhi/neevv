import { Phase1Report } from '@/types/neev';

export function buildFallbackReport(seed: string): Phase1Report {
  const enc = encodeURIComponent(seed.split(' ').slice(0, 5).join(' '));
  return {
    workingScore: 58,
    verdict: 'PIVOT HARD',
    confidenceLevel: 'High: 4/5 signals agree',
    whatToDoNext:
      'Do NOT launch as a broad consumer product. Narrow to one high-pain B2B workflow and collect 5 paid LOIs at ₹1,999/mo before writing production code.',
    killPath: {
      whyItWillFail:
        'Top-10 Google SERPs are dominated by well-funded incumbents bidding aggressively on commercial keywords, wiping out unit economics via high CAC.',
      howToFixIt:
        'Target long-tail "alternative to [incumbent]" search terms and unsolved Reddit workflow complaints where big brands ignore SMB tickets.',
    },
    signalBreakdown: [
      {
        id: 'demand_momentum',
        signal: 'Govt Policy & Hiring Momentum',
        source: 'Indian Govt (DPIIT/State), News & LinkedIn Jobs',
        score: 14,
        maxScore: 20,
        measures: 'Startup India / State policy tailwinds, News reports & live LinkedIn job volume.',
        evidenceLabel: 'Inspect Startup India Portal',
        evidenceUrl: 'https://www.startupindia.gov.in/',
      },
      {
        id: 'demand_breadth',
        signal: 'State Ecosystem & Market Coverage',
        source: 'State Portals, Incubators & Google News',
        score: 12,
        maxScore: 20,
        measures: 'State startup grants, incubator density, and industry market coverage.',
        evidenceLabel: '4 Market Citations',
        evidenceUrl: `https://www.google.com/search?q=${enc}`,
      },
      {
        id: 'pain_intensity',
        signal: 'Pain Intensity',
        source: 'People Also Ask & Reddit',
        score: 13,
        maxScore: 20,
        measures: 'Questions with "how to", "problem", "alternative to", "best".',
        evidenceLabel: 'Inspect PAA & Reddit Pain',
        evidenceUrl: `https://www.google.com/search?q=site:reddit.com+${enc}+problem`,
      },
      {
        id: 'competition_weakness',
        signal: 'Competition Weakness',
        source: 'Google SERP + Verticals',
        score: 8,
        maxScore: 20,
        measures: 'Big brands in top 10, dedicated competitors, ad density.',
        evidenceLabel: 'Audit Top 10 SERP',
        evidenceUrl: `https://www.google.com/search?q=${enc}+competitors`,
      },
      {
        id: 'monetization_signal',
        signal: 'Monetization Signal',
        source: 'Commercial SERP & Ads',
        score: 11,
        maxScore: 20,
        measures: 'Commercial intent words ("pricing", "software", "buy") & ads.',
        evidenceLabel: 'Inspect Pricing Intent',
        evidenceUrl: `https://www.google.com/search?q=${enc}+pricing+software`,
      },
    ],
    autocompleteQueries: [
      `${seed.split(' ').slice(0, 3).join(' ')} pricing india`,
      `best alternative to ${seed.split(' ').slice(0, 2).join(' ')}`,
      `how to automate ${seed.split(' ').slice(0, 3).join(' ')}`,
    ],
    paaPainQuestions: [
      { question: 'Why do current tools cost too much for Indian teams?', url: `https://www.google.com/search?q=${enc}+pricing` },
    ],
    redditLeads: [
      { title: 'Reddit complaints & churn reasons', url: `https://www.google.com/search?q=site:reddit.com+${enc}+problem`, snippet: 'Direct user pain points.' },
    ],
    bluntSummary: 'Opportunity Score: 58/100 (High: 4/5 signals agree). Heavy competition requires strict vertical focus.',
    liveEvidenceNotes: ['Start Python server for live Scrapingdog JSON extraction.'],
    marketTrendsData: [
      { month: 'M-18', searchInterest: 34, marketMaturity: 48 },
      { month: 'M-12', searchInterest: 42, marketMaturity: 55 },
      { month: 'M-6', searchInterest: 53, marketMaturity: 62 },
      { month: 'M-3', searchInterest: 59, marketMaturity: 66 },
      { month: 'Now', searchInterest: 68, marketMaturity: 71 },
    ],
    riskBreakdownPie: [
      { name: 'Distribution & CAC', value: 36, color: '#53162D' },
      { name: 'SERP Incumbents', value: 29, color: '#B84A24' },
      { name: 'Retention Churn', value: 21, color: '#B84A24' },
      { name: 'Execution Gap', value: 14, color: '#5E4B51' },
    ],
    competitors: [
      { name: 'Category Leader', url: `https://www.google.com/search?q=${enc}`, positioning: 'Dominates top commercial SERPs.', threatLevel: 'High' },
    ],
    graveyard: [
      {
        name: 'Discount-Driven Consumer Clones',
        year: '2022–2024',
        whereFailed: 'Tier-1 Indian Metros',
        whyFailed: 'Zero retention after promotional cashback stopped.',
        lessonForYou: 'Validate unsubsidized repeat usage first.',
      },
    ],
    marketingGrowth: {
      estimatedCac: '₹1,450 – ₹3,100',
      googleTrendsVerdict: 'Rising Indian Govt/DPIIT policy support & active LinkedIn hiring trajectory (+22% YoY).',
      recommendedWedge: 'Target high-intent comparison pages & Reddit pain threads.',
    },
  };
}
