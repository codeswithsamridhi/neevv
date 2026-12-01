import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ChatMessage, CreditStats, Phase1Report, Phase2Result, Phase3Result, Phase4Result, RoadStepId, UserSession } from '@/types/neev';
import { DailyMarketIntel, DiscoveredOpportunity, FounderTabId, SavedIdeaRecord, MarketDeepDive, CompetitorsDeepResponse, DeepCaseStudyData } from '@/types/founder';

interface NeevState {
  serverBootId: string | null;
  user: UserSession | null;
  activeStep: RoadStepId;
  founderTab: FounderTabId;
  activeAssistantSubPhase: 'p2' | 'p3' | 'p4';
  tickedSteps: Record<RoadStepId, boolean>;
  selectedLanguage: string;
  voiceAutoSpeak: boolean;
  chatMessages: ChatMessage[];
  latestReport: Phase1Report | null;
  savedIdeas: SavedIdeaRecord[];
  activeIdeaId: string | null;
  assistantDiscussionMode: boolean;
  assistantSeedRecommendation: string | null;
  dailyIntel: DailyMarketIntel | null;
  discoveredOpportunities: DiscoveredOpportunity[];
  marketDeepDiveByIdea: Record<string, MarketDeepDive>;
  competitorsByIdea: Record<string, CompetitorsDeepResponse>;
  caseStudiesByKey: Record<string, DeepCaseStudyData>;
  phase2Result: Phase2Result | null;
  phase3Result: Phase3Result | null;
  phase4Result: Phase4Result | null;
  lockedBrandName: string;
  creditStats: CreditStats;
  unlockFeeInr: number;

  syncBootId: (bootId: string) => void;
  setUser: (user: UserSession | null) => void;
  logout: () => void;
  setActiveStep: (step: RoadStepId) => void;
  setFounderTab: (tab: FounderTabId) => void;
  setActiveAssistantSubPhase: (sub: 'p2' | 'p3' | 'p4') => void;
  openAssistantPhase: (ideaId: string | null, subPhase?: 'p2' | 'p3' | 'p4') => void;
  saveAssistantProgress: (subPhase?: 'p2' | 'p3' | 'p4') => void;
  tickStep: (step: RoadStepId, value?: boolean) => void;
  setLanguage: (lang: string) => void;
  setVoiceAutoSpeak: (val: boolean) => void;
  addChatMessage: (msg: ChatMessage) => void;
  clearChat: () => void;
  setLatestReport: (report: Phase1Report | null) => void;
  saveIdea: (idea: SavedIdeaRecord) => void;
  removeSavedIdea: (id: string) => void;
  selectSavedIdea: (id: string) => void;
  discussIdeaInPhase1: (id: string) => void;
  launchAssistantFromRecommendation: (seedSummary: string) => void;
  setAssistantDiscussionMode: (val: boolean) => void;
  setDailyIntel: (intel: DailyMarketIntel | null) => void;
  setDiscoveredOpportunities: (items: DiscoveredOpportunity[]) => void;
  setMarketDeepDiveCache: (ideaText: string, data: MarketDeepDive) => void;
  setCompetitorsCache: (ideaText: string, data: CompetitorsDeepResponse) => void;
  setCaseStudyCache: (key: string, data: DeepCaseStudyData) => void;
  setPhase2Result: (res: Phase2Result | null, silent?: boolean) => void;
  setPhase3Result: (res: Phase3Result | null, silent?: boolean) => void;
  setPhase4Result: (res: Phase4Result | null, silent?: boolean) => void;
  setLockedBrandName: (name: string) => void;
  setCreditStats: (stats: CreditStats) => void;
  unlockProLifetime: () => void;
  canAccessStep: (step: RoadStepId) => boolean;
}

const INITIAL_WELCOME: ChatMessage = {
  id: 'msg-welcome',
  role: 'assistant',
  content: "Tell me what you're building and who it's for. Voice or text both work. We'll check real search trends, active competitors, hiring signals, and past shutdowns in this space to see what actually holds up.",
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  provider: 'NEEV',
};

const FRESH_RESET_STATE = {
  user: null,
  activeStep: 'login' as RoadStepId,
  founderTab: 'dashboard' as FounderTabId,
  activeAssistantSubPhase: 'p2' as 'p2' | 'p3' | 'p4',
  tickedSteps: { login: false, phase1: false, unlock: false, founder: false, phase2: false, phase3: false, phase4: false },
  chatMessages: [INITIAL_WELCOME],
  latestReport: null,
  savedIdeas: [] as SavedIdeaRecord[],
  activeIdeaId: null,
  assistantDiscussionMode: false,
  assistantSeedRecommendation: null as string | null,
  dailyIntel: null,
  discoveredOpportunities: [] as DiscoveredOpportunity[],
  marketDeepDiveByIdea: {} as Record<string, MarketDeepDive>,
  competitorsByIdea: {} as Record<string, CompetitorsDeepResponse>,
  caseStudiesByKey: {} as Record<string, DeepCaseStudyData>,
  phase2Result: null,
  phase3Result: null,
  phase4Result: null,
  lockedBrandName: '',
};

function syncActiveIdeaField(state: NeevState, patch: Partial<SavedIdeaRecord>): SavedIdeaRecord[] {
  if (!state.activeIdeaId) return state.savedIdeas;
  return state.savedIdeas.map((item) => (item.id === state.activeIdeaId ? { ...item, ...patch } : item));
}

export const useNeevStore = create<NeevState>()(
  persist(
    (set, get) => ({
      serverBootId: null,
      ...FRESH_RESET_STATE,
      selectedLanguage: 'English',
      voiceAutoSpeak: true,
      creditStats: { totalCreditsUsed: 0, cacheHitsSaved: 0, totalCalls: 0 },
      unlockFeeInr: 599,

      syncBootId: (bootId) => {
        const current = get().serverBootId;
        if (current && current !== bootId) set({ ...FRESH_RESET_STATE, serverBootId: bootId });
        else if (!current) set({ serverBootId: bootId });
      },

      setUser: (user) =>
        set((state) => ({
          user,
          tickedSteps: { ...state.tickedSteps, login: Boolean(user), unlock: Boolean(user?.isPro) || state.tickedSteps.unlock },
          activeStep: user ? (user.isPro ? 'founder' : 'phase1') : 'login',
        })),

      logout: () => set({ ...FRESH_RESET_STATE }),
      setActiveStep: (step) => { if (get().canAccessStep(step)) set({ activeStep: step }); },
      setFounderTab: (tab) => set({ founderTab: tab, assistantDiscussionMode: false }),
      setActiveAssistantSubPhase: (sub) => set((state) => ({ activeAssistantSubPhase: sub, savedIdeas: syncActiveIdeaField(state, { lastAssistantPhase: sub }) })),
      openAssistantPhase: (ideaId, subPhase) => {
        const state = get();
        const found = ideaId ? state.savedIdeas.find((i) => i.id === ideaId) : state.savedIdeas.find((i) => i.id === state.activeIdeaId) || state.savedIdeas[0];
        const targetSub = subPhase || found?.lastAssistantPhase || (found?.phase4Result ? 'p4' : found?.phase3Result ? 'p3' : 'p2');
        set({
          ...(found ? {
            activeIdeaId: found.id,
            latestReport: found.report,
            lockedBrandName: found.lockedBrandName || '',
            phase2Result: found.phase2Result || null,
            phase3Result: found.phase3Result || null,
            phase4Result: found.phase4Result || null,
          } : {}),
          founderTab: 'assistant',
          assistantDiscussionMode: false,
          activeAssistantSubPhase: targetSub,
        });
      },
      saveAssistantProgress: (subPhase) =>
        set((state) => {
          const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const phase = subPhase || state.activeAssistantSubPhase;
          return { savedIdeas: syncActiveIdeaField(state, { lastAssistantPhase: phase, lastSavedAt: stamp, lockedBrandName: state.lockedBrandName, phase2Result: state.phase2Result, phase3Result: state.phase3Result, phase4Result: state.phase4Result }) };
        }),
      launchAssistantFromRecommendation: (seedSummary) => set({ founderTab: 'assistant', assistantDiscussionMode: true, assistantSeedRecommendation: seedSummary }),
      setAssistantDiscussionMode: (val) => set({ assistantDiscussionMode: val }),
      tickStep: (step, value = true) => set((state) => ({ tickedSteps: { ...state.tickedSteps, [step]: value } })),
      setLanguage: (lang) => set({ selectedLanguage: lang }),
      setVoiceAutoSpeak: (val) => set({ voiceAutoSpeak: val }),
      addChatMessage: (msg) => set((state) => ({ chatMessages: [...state.chatMessages, msg] })),
      clearChat: () => set((state) => ({ chatMessages: [INITIAL_WELCOME], latestReport: null, tickedSteps: { ...state.tickedSteps, phase1: false } })),
      setLatestReport: (report) => set({ latestReport: report }),

      saveIdea: (idea) =>
        set((state) => {
          const filtered = state.savedIdeas.filter((i) => i.id !== idea.id && i.ideaText !== idea.ideaText);
          return { savedIdeas: [idea, ...filtered], activeIdeaId: idea.id };
        }),

      removeSavedIdea: (id) =>
        set((state) => ({
          savedIdeas: state.savedIdeas.filter((i) => i.id !== id),
          activeIdeaId: state.activeIdeaId === id ? state.savedIdeas.find((i) => i.id !== id)?.id || null : state.activeIdeaId,
        })),

      selectSavedIdea: (id) => {
        const found = get().savedIdeas.find((i) => i.id === id);
        if (found) {
          set({
            activeIdeaId: found.id,
            latestReport: found.report,
            lockedBrandName: found.lockedBrandName || '',
            phase2Result: found.phase2Result || null,
            phase3Result: found.phase3Result || null,
            phase4Result: found.phase4Result || null,
          });
        }
      },

      discussIdeaInPhase1: (id) => {
        const found = get().savedIdeas.find((i) => i.id === id);
        if (!found) return;
        set({
          activeIdeaId: found.id,
          latestReport: found.report,
          activeStep: 'phase1',
          chatMessages: [
            INITIAL_WELCOME,
            { id: `u_${Date.now()}`, role: 'user', content: found.ideaText, timestamp: 'Saved Idea' },
            { id: `a_${Date.now() + 1}`, role: 'assistant', content: `**Loaded Saved Idea (${found.score}/100 • ${found.verdict}):**\n\n${found.report.whatToDoNext}\n\nWhat specific aspect (pricing, competitors, distribution, or pivot) do you want to stress-test further?`, timestamp: 'Saved Context', provider: 'NEEV Vault' },
          ],
        });
      },

      setDailyIntel: (intel) => set({ dailyIntel: intel }),
      setDiscoveredOpportunities: (items) => set({ discoveredOpportunities: items }),
      setMarketDeepDiveCache: (ideaText, data) => set((state) => ({ marketDeepDiveByIdea: { ...state.marketDeepDiveByIdea, [ideaText]: data } })),
      setCompetitorsCache: (ideaText, data) => set((state) => ({ competitorsByIdea: { ...state.competitorsByIdea, [ideaText]: data } })),
      setCaseStudyCache: (key, data) => set((state) => ({ caseStudiesByKey: { ...state.caseStudiesByKey, [key]: data } })),
      setPhase2Result: (res, silent) => set((state) => ({ phase2Result: res, savedIdeas: syncActiveIdeaField(state, { phase2Result: res, ...(silent ? {} : { lastAssistantPhase: 'p2', lastSavedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }) }) })),
      setPhase3Result: (res, silent) => set((state) => ({ phase3Result: res, savedIdeas: syncActiveIdeaField(state, { phase3Result: res, ...(silent ? {} : { lastAssistantPhase: 'p3', lastSavedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }) }) })),
      setPhase4Result: (res, silent) => set((state) => ({ phase4Result: res, savedIdeas: syncActiveIdeaField(state, { phase4Result: res, ...(silent ? {} : { lastAssistantPhase: 'p4', lastSavedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }) }) })),
      setLockedBrandName: (name) => set((state) => ({ lockedBrandName: name, savedIdeas: syncActiveIdeaField(state, { lockedBrandName: name }) })),
      setCreditStats: (stats) => set({ creditStats: stats }),

      unlockProLifetime: () =>
        set((state) => ({
          user: state.user ? { ...state.user, isPro: true } : null,
          tickedSteps: { ...state.tickedSteps, unlock: true, founder: true },
          activeStep: 'founder',
          founderTab: 'dashboard',
        })),

      canAccessStep: (step) => {
        const { tickedSteps, user } = get();
        if (step === 'login') return true;
        if (!user && !tickedSteps.login) return false;
        if (step === 'phase1') return tickedSteps.login;
        if (step === 'unlock') return tickedSteps.phase1;
        if (step === 'founder' || step === 'phase2' || step === 'phase3' || step === 'phase4') return tickedSteps.phase1 && tickedSteps.unlock;
        return false;
      },
    }),
    { name: 'neev-session-v2', storage: createJSONStorage(() => sessionStorage) }
  )
);
