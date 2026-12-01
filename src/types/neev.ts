export type RoadStepId = 'login' | 'phase1' | 'unlock' | 'founder' | 'phase2' | 'phase3' | 'phase4';

export interface UserSession {
  id: string;
  email: string;
  name: string;
  age?: number;
  gender?: string;
  profession?: string;
  isPro: boolean;
  token: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  provider?: string;
  apisTriggered?: string[];
  creditsSpent?: number;
  creditsSaved?: number;
}

export interface TrendPoint {
  month: string;
  searchInterest: number;
  marketMaturity: number;
}

export interface RiskSlice {
  name: string;
  value: number;
  color: string;
}

export interface OpportunitySignal {
  id: string;
  signal: string;
  source: string;
  score: number;
  maxScore: number;
  measures: string;
  evidenceLabel: string;
  evidenceUrl: string;
}

export interface PaaQuestion {
  question: string;
  url: string;
}

export interface RedditLead {
  title: string;
  url: string;
  snippet: string;
}

export interface CompetitorItem {
  name: string;
  url: string;
  positioning: string;
  threatLevel: 'High' | 'Medium' | 'Low';
}

export interface GraveyardCase {
  name: string;
  year: string;
  whereFailed: string;
  whyFailed: string;
  lessonForYou: string;
}

export interface Phase1Report {
  workingScore: number;
  verdict: string;
  confidenceLevel: string;
  whatToDoNext: string;
  killPath: {
    whyItWillFail: string;
    howToFixIt: string;
  };
  signalBreakdown: OpportunitySignal[];
  autocompleteQueries: string[];
  paaPainQuestions: PaaQuestion[];
  redditLeads: RedditLead[];
  bluntSummary: string;
  liveEvidenceNotes: string[];
  marketTrendsData: TrendPoint[];
  riskBreakdownPie: RiskSlice[];
  competitors: CompetitorItem[];
  graveyard: GraveyardCase[];
  marketingGrowth: {
    estimatedCac: string;
    googleTrendsVerdict: string;
    recommendedWedge: string;
  };
}

export interface CreditStats {
  totalCreditsUsed: number;
  cacheHitsSaved: number;
  totalCalls: number;
}

export interface VoiceLanguageOption {
  label: string;
  code: string;
  bcp47: string;
}

// Phase 2: Name & Legal Docs Types
export interface BrandNameCandidate {
  id: string;
  name: string;
  tagline: string;
  meaning: string;
  safetyScore: number;
  collisionRisk: 'Low' | 'Medium' | 'High';
  primaryDomain: string;
  domainStatus: string;
  patentStatus?: string;
  verificationUrl: string;
}

export interface FounderDocDraft {
  id: string;
  title: string;
  docType: string;
  jurisdiction: string;
  summary: string;
  clauses: string[];
}

export interface PatentInsight {
  publicationNumber: string;
  title: string;
  assignee: string;
  country: string;
  filingDate: string;
  abstract: string;
  priorArtKeywords: string;
  pdfUrl: string;
}

export interface MapsSimilarBusiness {
  name: string;
  category: string;
  rating: string;
  reviews: string;
  address: string;
  mapsUrl: string;
}

export interface NearbyIncubator {
  name: string;
  rating: string;
  reviews: string;
  address: string;
  whyItSuits: string;
  mapsUrl: string;
}

export interface Phase2Result {
  recommendedEntity: string;
  names: BrandNameCandidate[];
  documents: FounderDocDraft[];
  patentInsights?: PatentInsight[];
  patentBlockedNames?: Array<{ name: string; publicationNumber: string; patentTitle: string }>;
  mapsSimilarNames?: MapsSimilarBusiness[];
  recommendedIncubators?: NearbyIncubator[];
  scrapingTelemetry?: {
    apisTriggered: string[];
    creditsSpent: number;
    creditsSaved: number;
  };
}

// Phase 3: Branding & Launch Types
export interface BrandTagline {
  style: string;
  text: string;
  meaning?: string;
}

export interface Phase3Result {
  brandName: string;
  taglineLanguage?: string;
  heroHeadline: string;
  taglines: BrandTagline[];
  palette: Array<{ name: string; hex: string; role: string }>;
  launchChecklist: Array<{ id: string; day: string; task: string; channel: string; done: boolean }>;
  scrapingTelemetry?: {
    apisTriggered: string[];
    creditsSpent: number;
    creditsSaved: number;
  };
}

// Phase 4: Social Marketing & Promotion Types
export interface Phase4Result {
  instagramCampaign: {
    reelHooks: string[];
    hashtags: string[];
    bestTimes: string;
  };
  twitterThread: string[];
  facebookCampaign: {
    adHeadline: string;
    adBody: string;
    cta: string;
    targetGroups: string;
  };
  budgetSplit: Array<{ channel: string; amountInr: number; color: string }>;
  scrapingTelemetry?: {
    apisTriggered: string[];
    creditsSpent: number;
    creditsSaved: number;
  };
}
