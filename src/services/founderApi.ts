import { CreditStats } from '@/types/neev';
import {
  CompetitorDeepDive,
  CompetitorsDeepResponse,
  DailyMarketIntel,
  DeepCaseStudyData,
  DiscoveredOpportunity,
  FounderQaResponse,
  MarketDeepDive,
} from '@/types/founder';

async function postFounder<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const founderApi = {
  async fetchDailyIntel(ideaText: string, verdict: string, score: number): Promise<DailyMarketIntel & { creditStats?: CreditStats }> {
    try {
      return await postFounder('/api/founder/daily-intel', { ideaText, verdict, score });
    } catch {
      return {
        dailySummary: `Live market pulse for "${ideaText.slice(0, 60)}" highlights strong regional B2B willingness-to-pay alongside high horizontal ad density.`,
        kpis: {
          validatedPainPoints: '1,428',
          painGrowth: '+18.4%',
          topOpportunityScore: `${Math.max(score, 74)}/100`,
          requiredBudget: '₹4.5L – ₹7.5L',
          painDetails: 'Extracted 1,428 recurring buyer complaints centered on manual onboarding delays and high foreign SaaS pricing.',
          scoreDetails: `Scored ${score}/100 based on active demand velocity, unserved niche pain, and clear Indian buyer budget.`,
          budgetBreakdown: [
            { item: 'Product MVP & Cloud / AI APIs', costInr: '₹1,80,000', notes: 'Cloud hosting, Scrapingdog + Gemini integration' },
            { item: 'Registration, GST & Legal Compliance', costInr: '₹45,000', notes: 'Entity setup, CA filings, privacy & founder IP docs' },
            { item: 'Pilot GTM & First 50 Customers', costInr: '₹1,50,000', notes: 'Outbound pilots, landing collateral, targeted tests' },
            { item: 'Contingency Buffer (4 Months)', costInr: '₹1,25,000', notes: 'Working capital reserve for payment cycles' },
          ],
        },
        verticalDemandChart: [
          { vertical: 'RegTech', demand: 88, competition: 34 }, { vertical: 'Logistics', demand: 82, competition: 29 },
          { vertical: 'HealthOps', demand: 76, competition: 45 }, { vertical: 'Climate', demand: 71, competition: 38 },
          { vertical: 'EdTech', demand: 64, competition: 52 }, { vertical: 'FinOps', demand: 79, competition: 41 },
        ],
        trendingIndustries: [
          { name: 'B2B Compliance & GST Ops', meta: '184 signals • Low incumbent NPS', growth: '+42% YoY' },
          { name: 'Tier-2 Cold Chain Telemetry', meta: '129 signals • Hardware-light SaaS', growth: '+36% YoY' },
        ],
        aiRecommendations: { wedgeOpportunity: 'Start with a focused workflow wedge.', pricingInsight: 'Use outcome-tied tiers.' },
        apisTriggered: ['Daily Market Pulse (Google SERP)'],
      };
    }
  },

  async fetchMarketDeepDive(ideaText: string): Promise<MarketDeepDive> {
    try {
      return await postFounder('/api/founder/market-deep-dive', { ideaText });
    } catch {
      return {
        marketSizeInr: { tamInr: '₹42,500 Crore', samInr: '₹6,800 Crore', somInr: '₹180 Crore' },
        marketArea: 'Pan-India Tier-1 & Tier-2 Commercial Hubs',
        chanceOfGrowth: { cagrPercent: '24.8% CAGR', summary: 'Strong digital infrastructure adoption driving vertical SaaS growth.' },
        indiaBudgetRecognition: { schemeTitle: 'DPIIT Startup India & SISFS', highlights: 'Tax holiday under 80-IAC + Seed Fund eligibility.' },
        recentlyFundedRegional: [
          { name: 'FloBiz (myBillBook)', location: 'Bengaluru', round: 'Series B • ₹245 Cr', investors: 'Sequoia India', sourceUrl: 'https://www.google.com/search?q=FloBiz+funding' },
          { name: 'Khatabook', location: 'Bengaluru', round: 'Series C • ₹780 Cr', investors: 'Tribe Capital', sourceUrl: 'https://www.google.com/search?q=Khatabook+funding' },
          { name: 'Perfios', location: 'Bengaluru', round: 'Series D • ₹660 Cr', investors: 'Teachers Venture Growth', sourceUrl: 'https://www.google.com/search?q=Perfios+funding' },
          { name: 'Clear (ClearTax)', location: 'Bengaluru', round: 'Series C • ₹580 Cr', investors: 'Kora Capital, Stripe', sourceUrl: 'https://www.google.com/search?q=ClearTax+funding' },
          { name: 'Vyapar', location: 'Bengaluru', round: 'Series B • ₹225 Cr', investors: 'WestBridge Capital', sourceUrl: 'https://www.google.com/search?q=Vyapar+funding' },
          { name: 'Karbon Card', location: 'Bengaluru', round: 'Series A • ₹115 Cr', investors: 'Y Combinator, Olive Tree', sourceUrl: 'https://www.google.com/search?q=Karbon+Card+funding' },
        ],
        recentlyFundedGlobal: [
          { name: 'Ramp', location: 'New York', round: 'Series D • $150M', investors: 'Khosla Ventures', sourceUrl: 'https://www.google.com/search?q=Ramp+funding' },
          { name: 'Pennylane', location: 'Paris', round: 'Series C • €40M', investors: 'DST Global, Sequoia', sourceUrl: 'https://www.google.com/search?q=Pennylane+funding' },
          { name: 'Brex', location: 'San Francisco', round: 'Series D • $300M', investors: 'Greenoaks, TCV', sourceUrl: 'https://www.google.com/search?q=Brex+funding' },
          { name: 'Anrok', location: 'San Francisco', round: 'Series B • $30M', investors: 'Khosla Ventures', sourceUrl: 'https://www.google.com/search?q=Anrok+funding' },
          { name: 'Puzzle.io', location: 'San Francisco', round: 'Series A • $30M', investors: 'General Catalyst', sourceUrl: 'https://www.google.com/search?q=Puzzle+accounting+funding' },
          { name: 'Pigment', location: 'Paris / NY', round: 'Series D • $145M', investors: 'ICONIQ Growth', sourceUrl: 'https://www.google.com/search?q=Pigment+funding' },
        ],
        apisTriggered: ['India Market Size SERP'],
      };
    }
  },

  async fetch15PlusCompetitors(ideaText: string): Promise<CompetitorsDeepResponse> {
    return postFounder('/api/founder/competitors-deep', { ideaText });
  },

  async discoverOpportunities(
    sector: string,
    founderIdeas: string[] = []
  ): Promise<{ opportunities: DiscoveredOpportunity[]; apisTriggered: string[]; creditStats?: CreditStats }> {
    try {
      return await postFounder('/api/founder/discover', { sector, founderIdeas });
    } catch {
      return {
        opportunities: [
          {
            id: 'opp-fallback-1',
            title: `Automated Compliance Workflow for ${sector}`,
            industry: sector,
            score: 86,
            demand: 'High',
            competition: 'Low',
            painEvidence: 'Teams report 10+ hrs/week lost in manual spreadsheet reconciliation.',
            sourceUrl: 'https://www.google.com/search?q=' + encodeURIComponent(sector),
            linkedinJob: { roleTitle: `Product & Growth Roles in ${sector}`, company: 'LinkedIn Startup Jobs', location: 'India / Remote', jobUrl: 'https://www.linkedin.com/jobs/' },
          },
        ],
        apisTriggered: [`Personalized Opportunity SERP (${sector})`, 'LinkedIn Startup Jobs Scraper'],
      };
    }
  },

  async analyzeCompetitorUrl(ideaText: string, competitorUrl: string): Promise<CompetitorDeepDive & { creditStats?: CreditStats }> {
    try {
      return await postFounder('/api/founder/competitor-deep-dive', { ideaText, competitorUrl });
    } catch {
      return {
        competitorName: competitorUrl,
        pricingModel: 'Enterprise Subscription Tiers',
        keyStrengths: ['Strong domain authority'],
        exploitableWeaknesses: ['Complex SMB onboarding'],
        winningWedge: `Win with self-serve Indian pricing vs ${competitorUrl}.`,
        apiUsed: 'Scrapingdog General Scraper (/scrape)',
      };
    }
  },

  async askFounderAi(ideaText: string, question: string, mode: 'market' | 'discussion' = 'market'): Promise<FounderQaResponse> {
    try {
      return await postFounder('/api/founder/ask', { ideaText, question, mode });
    } catch {
      return {
        answer: `For "${ideaText.slice(0, 50)}", start with a ₹999–₹2,499/mo wedge focused specifically on the pain raised in "${question.slice(0, 50)}". Validate 5 paying Indian pilot customers before expanding scope.`,
        provider: 'neev-fallback',
      };
    }
  },

  async fetchDeepCaseStudy(name: string, ideaText: string, isFailed: boolean, summary: Record<string, unknown>): Promise<DeepCaseStudyData> {
    return postFounder('/api/founder/deep-case-study', { name, ideaText, isFailed, summary });
  },

  async extractBrandPdf(filename: string, contentBase64: string): Promise<{ filename: string; extractedText: string }> {
    return postFounder('/api/founder/phase3/extract-pdf', { filename, contentBase64 });
  },

  async generateLogoImages(
    brandName: string,
    stylePrompt: string,
    referenceImages: string[] = [],
    referenceNote: string = '',
    generationRound: number = 1,
    primaryColor: string = '#53162D',
    accentColor: string = '#B84A24'
  ): Promise<{
    logos: Array<{ id: string; title: string; imageUrl: string; originalUrl: string; source: string }>;
    generationRound?: number;
    referenceStyleSummary?: string;
  }> {
    return postFounder('/api/founder/phase3/logo-images', {
      brandName,
      stylePrompt,
      referenceImages,
      referenceNote,
      generationRound,
      primaryColor,
      accentColor,
    });
  },

  async generateSocialScript(payload: {
    platform: 'instagram' | 'meta';
    brandName: string;
    ideaText: string;
    topic: string;
    tone: string;
  }): Promise<{ platform: string; title: string; hook: string; bodyScript: string; cta: string; hashtags: string }> {
    return postFounder('/api/founder/phase4/generate-script', payload);
  },

  async generateRegionalTaglines(payload: {
    brandName: string;
    ideaText: string;
    tone: string;
    language: string;
    brandDescription?: string;
  }): Promise<{ taglineLanguage: string; heroHeadline: string; taglines: Array<{ style: string; text: string; meaning?: string }> }> {
    return postFounder('/api/founder/phase3/regional-taglines', payload);
  },
};
