# NEEV Venture Intelligence Platform — Core Problem Statement, Architecture & Test Case Specification

> **Purpose:** This document captures the core problem statement behind **NEEV**, maps every implemented capability across the frontend and FastAPI backend, and provides an actionable, traceability-linked **Test Case Suite** for QA, automated API testing, and end-to-end UI verification.

---

## 1. Core Idea & Problem Statement

### 1.1 The Founder Problem
Early-stage startup founders—especially first-time and regional founders in India—lose months of capital and effort due to four structural gaps:

1. **Confirmation Bias Before Validation:** Founders jump straight into branding and development without empirical demand data, competitor unit-economics checks, or historical failure analysis.
2. **US-Centric & Static Tooling:** Generic pitch generators fabricate startups, quote USD-only assumptions, and miss Indian realities such as **₹ Crore TAM/SAM/SOM sizing**, **DPIIT Startup India / Union Budget schemes**, MCA incorporation documents, and vernacular SMB workflows.
3. **Disconnected Execution Workflows:** Idea stress-testing, legal entity naming/documentation, visual brand kits, social launch planning, and ongoing market monitoring live in separate, unlinked tools with no shared project memory.
4. **Slow & Fragile Research Loops:** Founders repeat the same web searches without structured historical case studies showing *why* predecessors failed and *how* to avoid those mistakes.

### 1.2 The NEEV Solution
**NEEV** (*"Every great company starts with a hard truth"*) resolves this through a two-stage venture validation and execution system powered exclusively by live **Scrapingdog** search/scraping APIs, **Google Gemini** reasoning (`gemini-3.1-flash-lite` with Groq/synthesis fallback), and a **72-hour SQLite cache** (`server/neev.db`):

1. **Pre-Unlock Truth Gate (Login → Phase 01 Idea Analyzer → ₹599 Pro Pass):**
   - Founders pitch an idea via text or voice. NEEV cross-examines it against live Scrapingdog SERP, competitor, and user-pain signals to deliver a direct verdict (**`KILL IT` / `PIVOT HARD` / `BUILD IT`**), a transparent 5-signal score (`0–100`), a Failure/Fix reality path, and an exportable PDF dossier (`Neev-Hard-Truth-Verdict.pdf`).
   - Clicking **Save Idea** before unlocking explains via a paywall modal that saved ideas and phase vaults require the one-time **₹599 Pro Pass**.
2. **Post-Unlock Founder Intelligence Dashboard (`FounderWorkspaceShell`):**
   - Upon unlocking, background prefetching immediately hydrates **Daily Market Intel**, **India INR Market Research**, **15+ Real Competitors + 5–7 Failed Startup Case Studies**, and **Personalized Opportunities** so navigating between sidebar modules renders rapidly from store cache.
   - **7 Integrated Modules:** `Dashboard`, `Current Idea (Vault)`, `Startup Assistant (Phases 2–4)`, `My Saved Ideas`, `Market Research`, `Competitor Analysis`, and `Discover Opportunities`.

---

## 2. What We Built (System Inventory)

### 2.1 Technology Stack
| Layer | Stack & Libraries (`package.json`, `server/requirements.txt`) |
| :--- | :--- |
| **Frontend UI** | React 18 (`react`, `react-dom`), TypeScript (`typescript`), Vite (`vite`), Tailwind CSS (`tailwindcss`), Framer Motion (`framer-motion`), Lucide Icons (`lucide-react`) |
| **State & Persistence** | Zustand (`zustand/middleware` with `sessionStorage` + boot-ID synchronization in `src/store/useNeevStore.ts`) |
| **Charts & PDF Export** | Recharts (`AreaChart`, `BarChart`, `PieChart`), jsPDF (`jspdf`) |
| **Backend API** | Python FastAPI (`server/main.py`, `server/founder_routes.py`), Uvicorn, HTTPX |
| **External Intelligence** | Scrapingdog (`/google`, `/google/ai_mode`, `/google_autocomplete`, `/scrape`) & Google Gemini (`google-genai`) |
| **Caching & Auth Store** | SQLite (`server/database.py` -> `server/neev.db`), 72-hour scrape/case-study cache & API credit telemetry |
| **Testing & Quality** | ESLint (`eslint src`), TypeScript (`tsc`), Vitest + Testing Library (`vitest run`, `src/test/neev.test.ts`) |

### 2.2 Backend API Surface (`server/main.py` & `server/founder_routes.py`)
| Endpoint | Purpose | Primary Handler Module |
| :--- | :--- | :--- |
| `GET /api/health` | Health status, LLM provider detection, `bootId` generation | `server/main.py` |
| `POST /api/auth/register`, `/login`, `/demo` | User authentication & hackathon demo login | `server/auth.py` |
| `POST /api/payment/unlock-pro` | Activates one-time ₹599 Pro pass on user profile | `server/auth.py` |
| `GET /api/phase1/credits` | Scrapingdog credits used vs. cache hits saved telemetry | `server/database.py` |
| `POST /api/phase1/chat`, `/finalize`, `/scrape-url` | Interactive truth-engine chat, 5-signal final verdict, live URL scrape | `server/scrapingdog_router.py`, `server/llm_advisor.py`, `server/verdict_builder.py` |
| `POST /api/phase2/generate` | Company naming, availability signals & localized legal docs | `server/phase2_engine.py` |
| `POST /api/phase3/generate` | Brand palette, positioning matrix & 14-day launch checklist | `server/phase3_engine.py` |
| `POST /api/phase4/generate` | Instagram, X (Twitter) & Facebook trend scraping + budget split | `server/phase4_engine.py` |
| `POST /api/founder/daily-intel` | Daily summary, `requiredBudget`, `budgetBreakdown`, `painDetails`, trends & AI wedge/pricing advice | `server/founder_intel.py` |
| `POST /api/founder/market-deep-dive` | India INR TAM/SAM/SOM, market area, CAGR growth, DPIIT/Union Budget schemes, **6 India + 6 Global funded startups** | `server/founder_intel.py` |
| `POST /api/founder/competitors-deep` | **15–18 real similar businesses** (MVP, known-for, differentiation, business model, playbook) + **5–7 real failed startup case studies** | `server/competitor_deep.py` |
| `POST /api/founder/deep-case-study` | Generates & caches **1,000+ word multi-chapter study** + `timelineMetrics` & `pillarScores` charts for any similar or failed startup | `server/case_study_engine.py` |
| `POST /api/founder/discover` | Personalized opportunities matched to `savedIdeas` + attached **LinkedIn startup job links** (`site:linkedin.com/jobs`) | `server/founder_intel.py` |
| `POST /api/founder/ask` | Live Scrapingdog + Gemini Q&A powering Market Research "Ask Your Question" and Startup Assistant Step 0 Discussion | `server/founder_intel.py` |

### 2.3 Frontend Architecture (`src/`)
- **Stage Gating & Pre-Unlock Flow:** `src/App.tsx`, `src/features/auth/LoginPage.tsx`, `src/features/phase1/*`, `src/features/paywall/UnlockRoadPass.tsx`, `src/components/SaveIdeaPaywallModal.tsx`.
- **Founder Workspace Shell & Prefetching:** `src/features/founder/FounderWorkspaceShell.tsx`, `src/features/founder/FounderSidebar.tsx`.
- **Dashboard & Interactive KPIs:** `src/features/founder/FounderDashboardHome.tsx`, `src/features/founder/DashboardKpiSection.tsx`, `src/features/founder/DashboardBottomGrid.tsx`.
- **Current Idea Vault & Saved Projects:** `src/features/founder/CurrentIdeaView.tsx`, `src/features/founder/SavedIdeasView.tsx`.
- **Startup Assistant (Pre-Naming Step 0 + Phases 2–4):** `src/features/founder/StartupAssistantView.tsx`, `src/features/founder/AssistantDiscussionStage.tsx`, `src/features/phase2/*`, `src/features/phase3/Phase3Workspace.tsx`, `src/features/phase4/*`.
- **Market Research:** `src/features/founder/MarketResearchView.tsx`, `src/features/founder/MarketDeepDivePanel.tsx`, `src/features/founder/MarketChartsAndFaqSection.tsx`.
- **Competitor Analysis & Deep PDF Studies:** `src/features/founder/CompetitorAnalysisView.tsx`, `src/features/founder/CompetitorDeepSections.tsx`, `src/features/founder/CompetitorStudyModal.tsx`, `src/features/founder/competitorPdfExport.ts`.
- **Opportunity & LinkedIn Job Discovery:** `src/features/founder/DiscoverOpportunitiesView.tsx`.

---

## 3. Problem-to-Feature Traceability Matrix

| Requirement / Core Problem Area | Implemented Capability | Code Locations |
| :--- | :--- | :--- |
| **Gated Freemium Progression & Save Idea Lock** | Sequential stage gating (`login` → `phase1` → `unlock` → `founder`); **Save Idea** buttons trigger `SaveIdeaPaywallModal` prior to ₹599 payment | `src/store/useNeevStore.ts`, `src/features/phase1/AnalyticsDashboard.tsx`, `src/features/paywall/UnlockRoadPass.tsx`, `src/components/SaveIdeaPaywallModal.tsx` |
| **Interactive Founder KPIs & Budget Clarity** | Removed "Launch Readiness"; added clickable **Validated Pain Points**, **Top Opportunity Score**, and **Required Project Budget** buttons expanding line-item INR cost tables | `src/features/founder/DashboardKpiSection.tsx`, `server/founder_intel.py` |
| **Contextual AI Strategy Before Naming** | Clicking **Apply in Startup Assistant** from AI Recommendations opens **Step 0: AI Strategy Discussion** (`assistantDiscussionMode: true`) before Phase 02 Naming | `src/features/founder/DashboardBottomGrid.tsx`, `src/features/founder/StartupAssistantView.tsx`, `src/features/founder/AssistantDiscussionStage.tsx` |
| **India-Grounded Market Research & Q&A** | INR TAM/SAM/SOM, market area, CAGR, DPIIT/Union Budget scheme, **6 Regional + 6 Global funded startups**, Demand Slope explanation, clickable Risk/Monetization pie slices, **Similar Startup FAQs**, and **Ask Your Question** AI box | `src/features/founder/MarketDeepDivePanel.tsx`, `src/features/founder/MarketChartsAndFaqSection.tsx`, `server/founder_intel.py` |
| **Deep Competitor & Post-Mortem Intelligence** | **15+ real businesses** + **5–7 real failed startups**; each opens a **1,000+ word deep study modal** with **2 Recharts visualizations** and **multi-page PDF export** + live `/scrape` URL teardown | `server/competitor_deep.py`, `server/case_study_engine.py`, `src/features/founder/CompetitorDeepSections.tsx`, `src/features/founder/CompetitorStudyModal.tsx`, `src/features/founder/competitorPdfExport.ts` |
| **Idea-Adapted Discovery + Startup Jobs** | Opportunities adapt dynamically to `savedIdeas`; each card attaches a clickable **LinkedIn Startup Job Post** scraped via Scrapingdog | `src/features/founder/DiscoverOpportunitiesView.tsx`, `server/founder_intel.py` |
| **Clean Vault UI, Save/Resume & Prefetch** | Spacious Current Idea & Saved Projects layout, clickable Phase 01–04 cards, `Save Progress` & `Resume Project`, plus parallel dashboard prefetching | `src/features/founder/CurrentIdeaView.tsx`, `src/features/founder/SavedIdeasView.tsx`, `src/features/founder/FounderWorkspaceShell.tsx` |

---

## 4. Test Case Suite (Generated from Specification)

Use these test cases to expand `src/test/` (Vitest / React Testing Library), add FastAPI `TestClient` / Pytest integration tests, or execute end-to-end Playwright browser QA.

### Suite A: Authentication, Boot Reset & Sequential Stage Gating
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-AUTH-01** | Fresh session starts locked at Login | Clean `sessionStorage` | Inspect `useNeevStore.getState()` or visit `/` | `activeStep === 'login'`, `unlockFeeInr === 599`, `canAccessStep('phase1') === false`, `canAccessStep('founder') === false`. | Unit / E2E |
| **TC-AUTH-02** | Login grants Phase 1 access only | User on Login page | Click Demo Login / submit `POST /api/auth/login` | `activeStep` moves to `'phase1'` (unless `isPro: true`), `canAccessStep('unlock') === false` until `phase1` report finalizes. | Unit / Integration |
| **TC-AUTH-03** | Backend restart resets stale client session | Active client session with `bootId = A` | Backend restarts generating `bootId = B`; frontend calls `/api/health` -> `syncBootId(B)` | Store resets cleanly to `FRESH_RESET_STATE` at `'login'` without stale ghost state. | Unit / E2E |

### Suite B: Phase 1 Idea Analyzer, PDF & Save-Idea Paywall Modal
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-P1-01** | Pitch analysis & 5-signal report generation | Logged in on Phase 1 | Enter pitch -> send chat -> click **Deliver Final Verdict** (`POST /api/phase1/finalize`) | Renders Score (`0–100`), Verdict badge, 5 signal cards with source links, Demand Slope, Failure Risk Pie, Similar Startup FAQs & Graveyard card; `tickedSteps.phase1 === true`. | Integration / E2E |
| **TC-P1-02** | Save Idea button shows Pro-fee popup before payment | Non-Pro user with finalized Phase 1 report | Click **Save Idea** beside **Next: ₹599 Pass** in `AnalyticsDashboard` (or in `UnlockRoadPass`) | `SaveIdeaPaywallModal` opens stating saved ideas are stored only after paying ₹599 Pro fees and unlocking Founder Dashboard. No unauthorized save occurs. | Component / E2E |
| **TC-P1-03** | Save Idea popup redirects to Payment / Unlocks | `SaveIdeaPaywallModal` open | Click **Pay ₹599 Pro Fee & Unlock** | Routes to payment step / executes `unlockProLifetime()`, setting `activeStep === 'founder'`, `founderTab === 'dashboard'`. | E2E |
| **TC-P1-04** | Phase 1 Verdict PDF Dossier export | Finalized `Phase1Report` present | Click **PDF Dossier** | `exportPhase1ReportToPdf` completes without error and triggers download of `Neev-Hard-Truth-Verdict.pdf`. | Unit / E2E |

### Suite C: Pro Unlock, Background Prefetch & Interactive Dashboard KPIs
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-DASH-01** | Parallel background pre-fetching on Dashboard mount | User enters `founder` workspace with active idea | Spy on `founderApi` calls upon mounting `FounderWorkspaceShell` | Parallel requests initiate automatically for `fetchDailyIntel`, `fetchMarketDeepDive`, `fetch15PlusCompetitors`, and `discoverOpportunities`; results hydrate `marketDeepDiveByIdea` and `competitorsByIdea`. | Component / E2E |
| **TC-DASH-02** | Required Project Budget replaces Launch Readiness | Dashboard Home rendered | Inspect the 4 KPI cards inside `DashboardKpiSection` | **Launch Readiness** is absent; **Required Project Budget** card is present displaying `requiredBudget` (e.g., `₹4L – ₹8L`) and defaults/expands to show INR cost breakdown rows. | Component |
| **TC-DASH-03** | Interactive Validated Pain Points & Opportunity Score buttons | Dashboard Home rendered | Click **Validated Pain Points** card, then click **Top Opportunity Score** card | Pain Points opens detailed `painDetails` narrative + link to Market Research; Opportunity Score opens `scoreDetails` narrative + 5-signal weight cards. | Component |

### Suite D: Conditional Pre-Naming AI Discussion & Startup Assistant (Phases 2–4)
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-ASST-01** | Direct Startup Assistant entry skips Pre-Naming Discussion | User on Dashboard | Click **Startup Assistant** in `FounderSidebar` or **Open Startup Assistant** header button | `assistantDiscussionMode === false`; workspace opens directly to Phase 02–04 tabs (`Phase2Workspace`, `Phase3Workspace`, `Phase4Workspace`) with no Step 0 tab. | Component / E2E |
| **TC-ASST-02** | AI Recommendation entry triggers Pre-Naming Discussion (Step 0) | User on Dashboard with `dailyIntel.aiRecommendations` | Click **Apply in Startup Assistant** inside **AI Recommendations** card | `launchAssistantFromRecommendation` sets `assistantDiscussionMode: true`; Startup Assistant opens on **0. AI Strategy Discussion** (`AssistantDiscussionStage`) BEFORE Naming Phase 02. | E2E |
| **TC-ASST-03** | Interactive AI Discussion & transition to Naming | Inside Step 0 (`AssistantDiscussionStage`) | Submit a prompt / click quick prompt (`POST /api/founder/ask`), then click **Proceed to Naming Phase (Phase 02)** | Gemini response renders in conversation; clicking Proceed clears `assistantDiscussionMode` and activates `p2` (`Phase2Workspace`). | Integration / E2E |
| **TC-ASST-04** | Phase 2 -> 3 -> 4 completion stays inside Startup Assistant & saves | Inside Startup Assistant `p2` | Generate Phase 2 -> click Complete Phase 02 (`onNextPhase`) -> click **Save Assistant Progress** | Transitions smoothly from `p2` to `p3` (without leaving `founder` workspace) and updates `lastAssistantPhase` + `lastSavedAt` on active `SavedIdeaRecord`. | Component / E2E |

### Suite E: Current Idea Progress Vault, Clickable Phases & Saved Projects Resume
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-VAULT-01** | Uncrowded Current Idea card & Save Progress | Active saved idea selected | Navigate to **Current Idea** via top bar or sidebar | Title, status pills, **Startup Thesis Description** box, and action buttons render cleanly without text clipping; **Save Progress** updates button state to **Progress Saved**. | Component |
| **TC-VAULT-02** | All 4 Phase Progress cards are clickable & route accurately | Inside `CurrentIdeaView` | Click Phase 01, Phase 02, Phase 03, and Phase 04 cards | Phase 01 calls `discussIdeaInPhase1`; Phases 02/03/04 call `openAssistantPhase(..., 'p2'|'p3'|'p4')` and land directly on that phase tab. | Component / E2E |
| **TC-VAULT-03** | Saved Projects Save Progress & Resume Project | Saved project has `phase2Result` completed (`lastAssistantPhase: 'p3'`) | Open **My Saved Ideas**, click **Save Progress**, then click **Resume Project** | `Save Progress` shows confirmation; `Resume Project` loads that project's brand name/results into store and opens Startup Assistant directly on `'p3'`. | E2E |

### Suite F: Market Research (INR Sizing, 6+6 Funded Startups, Slope, Pie Chart, FAQs & AI Q&A)
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-MKT-01** | INR Market Sizing, Budget Recognition & 6+6 Funded Startups | On Market Research tab (`POST /api/founder/market-deep-dive`) | Inspect `MarketDeepDivePanel` | Displays `tamInr`, `samInr`, `somInr` in `₹ Crore`, `marketArea`, `chanceOfGrowth`, India Union Budget / DPIIT scheme, and **>= 5 (target 6)** startups each in Regional (India) and Global lists. | API / E2E |
| **TC-MKT-02** | Demand Slope detailed text & clickable Risk Pie slices | On Market Research tab | Read Demand Slope interpretation box; click different slices & legend buttons on **Risk & Monetization Distribution** pie | Detailed multi-sentence explanation renders below Demand Slope; clicking any Pie slice/legend updates the **Slice Explanation** panel with matching slice name, percentage, and tactical advice. | Component |
| **TC-MKT-03** | Similar Startup FAQs & Ask Your Question AI Box | On Market Research tab | Verify header reads **Similar Startup FAQs & Live Founder Q&A**; type a custom question and click **Ask AI** (`POST /api/founder/ask`) | Old "Google Autocomplete Long-Tail Queries" title is replaced by Similar Startup FAQs; submitting a question appends Q & AI-generated ₹-grounded answer below the input. | API / E2E |

### Suite G: Competitor Analysis (15+ Competitors, 5–7 Failures, 1,000+ Word Studies, Charts & PDFs)
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-COMP-01** | Minimum 15 real competitors & 5 failed startups | `POST /api/founder/competitors-deep` | Assert payload array counts and open Competitor Analysis tab | `competitors.length >= 15` (real entities) and `failedCaseStudies.length >= 5`; every competitor exposes `mvp`, `knownFor`, `howDifferent`, `hq`, `url`. | API / Component |
| **TC-COMP-02** | Clicking Similar Startup loads 1,000+ word study + 2 Charts | Competitor grid visible | Click any startup card -> opens `CompetitorStudyModal` (`POST /api/founder/deep-case-study`) | Modal renders `wordCount >= 1000`, 6 structured chapters, Growth vs Efficiency `AreaChart`, and 5-Pillar `BarChart` without overflow. | API / E2E |
| **TC-COMP-03** | Clicking Failed Startup loads 1,000+ word post-mortem + 2 Charts | Failed startups section visible | Click any failed startup card (`isFailed: true`) | Modal renders **Failure Post-Mortem Study**, `wordCount >= 1000`, Burn vs Viability `AreaChart`, Pillar `BarChart`, root causes, and guardrails. | API / E2E |
| **TC-COMP-04** | Multi-page Study PDF export for both Similar & Failed Startups | Inside modal or inline card | Click **Download Full 1000+ Word PDF** / **PDF** | `exportCompetitorStudyPdf` / `exportFailedStartupPdf` paginates across A4 pages without text clipping and saves a `.pdf` file. | Unit / E2E |

### Suite H: Personalized Discovery & LinkedIn Startup Jobs
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-DISC-01** | Opportunities adapt to founder's discussed ideas | `savedIdeas` contains 1+ founder pitches | Navigate to **Discover Opportunities** (`POST /api/founder/discover`) | `founderIdeas` list is passed automatically; banner reflects discussed ideas and opportunities adapt to that thesis. | API / E2E |
| **TC-DISC-02** | LinkedIn Startup Job post attached per opportunity | Opportunity cards rendered | Inspect each card's LinkedIn Startup Hiring box & click **View & Apply on LinkedIn** | Every opportunity has a `linkedinJob` (`roleTitle`, `company`, `location`, valid `https://...` `jobUrl` opening in a new tab). | API / Component |

### Suite I: Credit Protection, Resilience & Fallbacks
| ID | Title | Preconditions | Test Steps | Expected Result | Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-SYS-01** | 72-hour SQLite cache eliminates repeat Scrapingdog charges | First call executed for a query/case study | Execute identical query a second time | Response returns from SQLite cache (`server/neev.db`); `creditsSaved` increments while `creditsSpent` remains `0`. | API / Unit |
| **TC-SYS-02** | Graceful frontend fallback on offline/degraded API | Mock HTTP 500 or network failure on `/api/founder/*` | Load Dashboard KPIs, Market Research, Discovery & Ask AI | `src/services/founderApi.ts` catches errors cleanly and returns structured fallback datasets with zero unhandled UI crashes. | Unit |

---

## 5. Current Automated Verification Baseline & Next Test Automation Steps

### Verified Baseline (Run Against Current Codebase)
- **Existing Automated Unit Tests (`src/test/neev.test.ts`):** `vitest run` passes **3/3** tests verifying initial login lock, `₹599` unlock fee, Phase 1 gating, and sequential Pro unlock into `founder` / `dashboard` (`activeStep === 'founder'`, `founderTab === 'dashboard'`).
- **Static Checks:** `eslint src` (`0` errors, `0` warnings) and `tsc && vite build` succeed cleanly.
- **API Endpoint Verification:** Verified live against `uvicorn server.main:app` for `/api/health`, `/api/founder/daily-intel`, `/api/founder/market-deep-dive` (6 regional + 6 global funded startups), `/api/founder/competitors-deep` (16 real competitors + 6 failed case studies), `/api/founder/deep-case-study` (1,173 words active / 1,278 words failed + chart datasets), `/api/founder/discover` (4 opportunities with `linkedinJob.jobUrl`), and `/api/founder/ask`.

### Recommended Automated Test Expansion
1. **Frontend Unit & Component Tests (Vitest + `@testing-library/react`):** Implement `TC-P1-02`, `TC-DASH-02`, `TC-DASH-03`, `TC-ASST-01`, `TC-ASST-02`, `TC-VAULT-02`, `TC-MKT-02`, and `TC-SYS-02` under `src/test/`.
2. **Backend API Contract Suite (`pytest` + `fastapi.testclient`):** Implement `TC-MKT-01`, `TC-MKT-03`, `TC-COMP-01`, `TC-COMP-02`, `TC-COMP-03`, `TC-DISC-01`, `TC-DISC-02`, and `TC-SYS-01` under `server/tests/` using mocked Scrapingdog/Gemini HTTP fixtures so CI runs offline with deterministic assertions.
3. **End-to-End Smoke Flow (`Playwright`):** Automate Login → Phase 1 Verdict → Paywall Modal → ₹599 Unlock → Dashboard Budget Click → AI Recommendation Discussion → Market Research Q&A → 1,000+ Word Competitor Study Modal + PDF download.
