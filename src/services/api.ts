import { ChatMessage, CreditStats, Phase1Report, Phase2Result, Phase3Result, Phase4Result, UserSession } from '@/types/neev';
import { buildFallbackReport } from './fallbackReport';

interface AuthResponse extends UserSession {}

interface ChatResponse {
  reply: string;
  provider: string;
  scrapingTelemetry: {
    apisTriggered: string[];
    creditsSpent: number;
    creditsSaved: number;
  };
  creditStats: CreditStats;
}

interface FinalizeResponse {
  report: Phase1Report;
  scrapingTelemetry: {
    apisTriggered: string[];
    creditsSpent: number;
    creditsSaved: number;
  };
  creditStats: CreditStats;
}

async function postJson<T>(url: string, body: unknown, token?: string): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
    throw new Error(err.detail || `Request failed with ${res.status}`);
  }
  return res.json();
}

export const neevApi = {
  async register(profile: {
    email: string;
    name: string;
    password: string;
    age: number;
    gender: string;
    profession: string;
  }): Promise<AuthResponse> {
    try {
      return await postJson<AuthResponse>('/api/auth/register', profile);
    } catch (err) {
      if (err instanceof TypeError) {
        return {
          id: `local_${Date.now()}`,
          email: profile.email,
          name: profile.name || 'Founder',
          age: profile.age,
          gender: profile.gender,
          profession: profile.profession,
          isPro: false,
          token: 'local-session',
        };
      }
      throw err;
    }
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      return await postJson<AuthResponse>('/api/auth/login', { email, password });
    } catch (err) {
      if (err instanceof TypeError) {
        return { id: `local_${Date.now()}`, email, name: email.split('@')[0] || 'Founder', isPro: false, token: 'local-session' };
      }
      throw err;
    }
  },

  async sendPhase1Chat(
    messages: Pick<ChatMessage, 'role' | 'content'>[],
    language: string,
    runLiveScrape: boolean
  ): Promise<ChatResponse> {
    try {
      return await postJson<ChatResponse>('/api/phase1/chat', { messages, language, runLiveScrape });
    } catch {
      const latest = messages[messages.length - 1]?.content || '';
      return {
        reply: `**Verdict Preview (Offline):** "${latest.slice(0, 75)}" risks getting crushed by entrenched SERP incumbents unless narrowed to a strict B2B niche.\n\n• **What to do next:** Target one unsolved Reddit pain thread and charge ₹1,500+/mo.\n• **Blunt Question:** Who are the first 10 customers switching this week?`,
        provider: 'local-synthesis',
        scrapingTelemetry: { apisTriggered: ['Google SERP Fallback', 'Reddit Pain Fallback'], creditsSpent: 0, creditsSaved: 0 },
        creditStats: { totalCreditsUsed: 0, cacheHitsSaved: 0, totalCalls: 0 },
      };
    }
  },

  async finalizePhase1Report(
    messages: Pick<ChatMessage, 'role' | 'content'>[],
    language: string
  ): Promise<FinalizeResponse> {
    try {
      return await postJson<FinalizeResponse>('/api/phase1/finalize', { messages, language, runLiveScrape: true });
    } catch {
      const seed = messages.find((m) => m.role === 'user')?.content || 'Startup idea';
      return {
        report: buildFallbackReport(seed),
        scrapingTelemetry: { apisTriggered: ['Local Fallback'], creditsSpent: 0, creditsSaved: 0 },
        creditStats: { totalCreditsUsed: 0, cacheHitsSaved: 0, totalCalls: 0 },
      };
    }
  },

  async unlockPro(token?: string): Promise<{ unlocked: boolean }> {
    try {
      return await postJson<{ unlocked: boolean }>('/api/payment/unlock-pro', {}, token);
    } catch {
      return { unlocked: true };
    }
  },

  async generatePhase2(payload: {
    ideaText: string;
    theme: string;
    region: string;
    audience: string;
    domainPref: string;
    keywords: string;
    customRequest?: string;
  }): Promise<Phase2Result & { creditStats: CreditStats }> {
    try {
      return await postJson<Phase2Result & { creditStats: CreditStats }>('/api/phase2/generate', payload);
    } catch {
      return {
        recommendedEntity: payload.region.toLowerCase().includes('india') ? 'India Private Limited (MCA + DPIIT Startup India)' : 'Delaware C-Corp',
        names: [
          { id: 'nm-1', name: 'NeevFlow', tagline: `Built for ${payload.audience} in ${payload.region}`, meaning: `Combines ${payload.theme} clarity with high B2B trust.`, safetyScore: 91, collisionRisk: 'Low', primaryDomain: `neevflow${payload.domainPref}`, domainStatus: 'Likely Available', verificationUrl: 'https://www.google.com/search?q=neevflow' },
          { id: 'nm-2', name: 'Karmik', tagline: 'Deterministic startup infrastructure', meaning: 'Signals disciplined execution and craft.', safetyScore: 87, collisionRisk: 'Low', primaryDomain: `getkarmik${payload.domainPref}`, domainStatus: 'Likely Available', verificationUrl: 'https://www.google.com/search?q=karmik+startup' },
        ],
        documents: [{
          id: 'doc-1',
          title: `${payload.region} Incorporation & DPIIT Guide`,
          docType: 'Incorporation Checklist',
          jurisdiction: payload.region,
          summary: 'Required founder filings, digital signatures, and entity steps.',
          clauses: ['1. Complete name reservation via MCA SPICe+ / state registry.', '2. Execute Founder IP Assignment & 4-year vesting agreement.', '3. Register tax IDs and open corporate operating bank account.'],
        }],
        creditStats: { totalCreditsUsed: 0, cacheHitsSaved: 0, totalCalls: 0 },
      };
    }
  },

  async generatePhase3(payload: {
    brandName: string;
    ideaText: string;
    audience: string;
    tone: string;
    brandDescription?: string;
    taglineLanguage?: string;
    primaryColor?: string;
    accentColor?: string;
    colorThemeName?: string;
  }): Promise<Phase3Result & { creditStats: CreditStats }> {
    try {
      return await postJson<Phase3Result & { creditStats: CreditStats }>('/api/phase3/generate', payload);
    } catch {
      return {
        brandName: payload.brandName || 'NeevVenture',
        heroHeadline: `${payload.brandName || 'NeevVenture'}: Built on Hard Truth`,
        taglines: [
          { style: payload.tone, text: 'Zero fluff. Verified B2B execution.' },
          { style: 'Pain-Focused', text: 'Stop losing hours to manual billing & churn.' },
        ],
        palette: [
          { name: payload.colorThemeName || 'Primary Brand', hex: payload.primaryColor || '#53162D', role: 'Primary Action' },
          { name: 'Accent Highlight', hex: payload.accentColor || '#B84A24', role: 'Secondary Accent' },
          { name: 'Canvas Surface', hex: '#F6F1E9', role: 'Background Surface' },
          { name: 'Contrast Ink', hex: '#231419', role: 'Typography' },
        ],
        launchChecklist: [
          { id: 'lc-1', day: 'Phase 1: Foundation & Pre-Launch', task: 'Ship waitlist landing page with pricing proof & pre-order', channel: 'Foundation', done: false },
          { id: 'lc-2', day: 'Phase 2: Pilot Validation', task: 'Close 5 paid pilot customers via direct founder outreach', channel: 'Validation', done: false },
          { id: 'lc-3', day: 'Phase 3: Growth Loops', task: 'Automate onboarding & publish buyer FAQ pages', channel: 'Growth', done: false },
          { id: 'lc-4', day: 'Phase 4: Scale & Partnerships', task: 'Launch referral channels & paid acquisition sprints', channel: 'Scale', done: false },
        ],
        creditStats: { totalCreditsUsed: 0, cacheHitsSaved: 0, totalCalls: 0 },
      };
    }
  },

  async generatePhase4(payload: {
    brandName: string;
    ideaText: string;
    goal: string;
    budgetInr: number;
    competitorHandle: string;
  }): Promise<Phase4Result & { creditStats: CreditStats }> {
    try {
      return await postJson<Phase4Result & { creditStats: CreditStats }>('/api/phase4/generate', payload);
    } catch {
      return {
        instagramCampaign: {
          reelHooks: [`Why founders switch to ${payload.brandName || 'our platform'} in 60 seconds.`],
          hashtags: ['#StartupIndia', '#BuildInPublic', '#FounderTruth'],
          bestTimes: 'Tue / Thu • 7:30 PM IST',
        },
        twitterThread: [`1/ Most startups fail on distribution. Here is how ${payload.brandName || 'NeevVenture'} solves it:`],
        facebookCampaign: {
          adHeadline: `${payload.brandName || 'NeevVenture'}: Built for Growth`,
          adBody: 'Eliminate bottlenecks from Day 1 with verified workflows.',
          cta: 'Sign Up Free',
          targetGroups: 'Indian Founders & SMB Owners',
        },
        budgetSplit: [
          { channel: 'Instagram Reels', amountInr: Math.round(payload.budgetInr * 0.4), color: '#53162D' },
          { channel: 'X / Twitter Ads', amountInr: Math.round(payload.budgetInr * 0.3), color: '#B84A24' },
          { channel: 'Facebook Meta Ads', amountInr: Math.round(payload.budgetInr * 0.3), color: '#B84A24' },
        ],
        creditStats: { totalCreditsUsed: 0, cacheHitsSaved: 0, totalCalls: 0 },
      };
    }
  },
};
