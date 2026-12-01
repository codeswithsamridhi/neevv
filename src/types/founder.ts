import { Phase1Report, Phase2Result, Phase3Result, Phase4Result } from './neev';

export type FounderTabId =
  | 'dashboard'
  | 'current'
  | 'assistant'
  | 'saved'
  | 'research'
  | 'competitors'
  | 'discover';

export interface SavedIdeaRecord {
  id: string;
  title: string;
  ideaText: string;
  industry: string;
  score: number;
  verdict: string;
  savedAt: string;
  lastSavedAt?: string;
  lastAssistantPhase?: 'p2' | 'p3' | 'p4';
  report: Phase1Report;
  lockedBrandName?: string;
  phase2Result?: Phase2Result | null;
  phase3Result?: Phase3Result | null;
  phase4Result?: Phase4Result | null;
}

export interface BudgetLineItem {
  item: string;
  costInr: string;
  notes: string;
}

export interface DailyMarketIntel {
  dailySummary: string;
  kpis: {
    validatedPainPoints: string;
    painGrowth: string;
    topOpportunityScore: string;
    requiredBudget?: string;
    avgTimeToPlan?: string;
    painDetails?: string;
    scoreDetails?: string;
    budgetBreakdown?: BudgetLineItem[];
  };
  verticalDemandChart: Array<{ vertical: string; demand: number; competition: number }>;
  trendingIndustries: Array<{ name: string; meta: string; growth: string }>;
  aiRecommendations: {
    wedgeOpportunity: string;
    pricingInsight: string;
  };
  apisTriggered: string[];
}

export interface FundedStartupRef {
  name: string;
  location: string;
  round: string;
  investors: string;
  sourceUrl: string;
}

export interface MarketDeepDive {
  marketSizeInr: {
    tamInr: string;
    samInr: string;
    somInr: string;
  };
  marketArea: string;
  chanceOfGrowth: {
    cagrPercent: string;
    summary: string;
  };
  indiaBudgetRecognition: {
    schemeTitle: string;
    highlights: string;
  };
  recentlyFundedRegional: FundedStartupRef[];
  recentlyFundedGlobal: FundedStartupRef[];
  apisTriggered: string[];
}

export interface RealCompetitorProfile {
  id: string;
  name: string;
  hq: string;
  url: string;
  threatLevel: string;
  mvp: string;
  knownFor: string;
  howDifferent: string;
  businessModel?: string;
  playbookToWin?: string;
}

export interface FounderQaResponse {
  answer: string;
  provider: string;
}

export interface DeepCaseStudyData {
  name: string;
  isFailed: boolean;
  wordCount: number;
  headlineMetricLabel: string;
  timelineMetrics: Array<{ period: string; primaryMetric: number; efficiencyScore: number }>;
  pillarScores: Array<{ pillar: string; score: number }>;
  sections: Array<{ title: string; body: string }>;
  sources: string[];
}

export interface FailedStartupCase {
  id: string;
  name: string;
  years: string;
  fundingBurned: string;
  whereFailed: string;
  detailedCaseStudy: string;
  howToAvoid: string;
}

export interface CompetitorsDeepResponse {
  competitors: RealCompetitorProfile[];
  failedCaseStudies: FailedStartupCase[];
  apisTriggered: string[];
}

export interface LinkedInJobPost {
  roleTitle: string;
  company: string;
  location: string;
  jobUrl: string;
}

export interface DiscoveredOpportunity {
  id: string;
  title: string;
  industry: string;
  score: number;
  demand: string;
  competition: string;
  painEvidence: string;
  sourceUrl: string;
  linkedinJob?: LinkedInJobPost;
}

export interface CompetitorDeepDive {
  competitorName: string;
  pricingModel: string;
  keyStrengths: string[];
  exploitableWeaknesses: string[];
  winningWedge: string;
  apiUsed?: string;
}
