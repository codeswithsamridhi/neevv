# Neev AI — Complete System Architecture & API Integration Guide

> **Platform:** Neev Venture Truth Engine & Founder Launch Suite  
> **Frontend:** React 18 + TypeScript + Vite 5 + Tailwind CSS + Zustand + Recharts + Framer Motion + jsPDF  
> **Backend:** Python FastAPI + SQLite (`server/neev.db`) + Async `httpx` Pooling  
> **External AI & Data APIs:** Google Gemini (`google-genai`), Groq (`llama-3.3-70b-versatile`), Scrapingdog (9 Endpoints), HuggingFace `FLUX.1-schnell` Gradio SSE, Pollinations AI `FLUX`, Browser Web Speech API

---

## 1. High-Level System Architecture

Neev AI uses a **decoupled SPA + FastAPI BFF (Backend-for-Frontend)** architecture. The React client manages multi-phase founder workflow state in a persisted Zustand store (`useNeevStore.ts`) and forwards all `/api/*` requests through the Vite reverse proxy (`vite.config.ts`) to FastAPI on `127.0.0.1:8000`.

```mermaid
flowchart LR
    U["Browser SPA<br/>React 18 + Zustand + Recharts + jsPDF + Web Speech API<br/>(http://localhost:5173)"] -->|/api/* Vite Proxy 60s timeout| API["FastAPI Backend<br/>server/main.py + founder_routes.py<br/>(http://127.0.0.1:8000)"]

    API --> DB[("SQLite DB<br/>server/neev.db<br/>users, scrape_cache,<br/>credit_log, road_progress")]

    API -->|Primary LLM & Vision| GEM["Google Gemini API<br/>gemini-3.5-flash-lite -> 3.1-flash-lite -> 3.5-flash"]
    API -->|Fallback LLM| GROQ["Groq API<br/>llama-3.3-70b-versatile"]
    API -->|72h Cached Market Data| SD["Scrapingdog API Suite<br/>SERP, News, Jobs, YouTube, Maps,<br/>Patents, Universal Scrape, IG/X"]
    API -->|Free Image Gen x3| HF["HuggingFace Spaces<br/>FLUX.1-schnell Gradio SSE"]
    API -->|Free Image Gen x1| POL["Pollinations AI<br/>image.pollinations.ai FLUX"]
```

### Boot Synchronization (`bootId`)
When FastAPI starts (`server/main.py`), it generates a 12-character hex `SERVER_BOOT_ID = uuid.uuid4().hex[:12]`. On app mount (`src/App.tsx`), the SPA calls `GET /api/health` and invokes `syncBootId(data.bootId)` in `useNeevStore.ts`. If the backend restarts with a new `bootId`, stale client `localStorage` session state automatically resets cleanly.

---

## 2. Repository & Module Map

### Backend (`server/`)
| Module | Responsibility |
|---|---|
| `server/main.py` | FastAPI app initialization, CORS, `/api/health`, Auth (`/api/auth/*`), Pro Unlock, Phase 1–4 core routes |
| `server/founder_routes.py` | `APIRouter(prefix="/api/founder")` for Dashboard Intel, Market Deep Dive, 16+ Competitors, Case Studies, Logo AI, Taglines, Social Scripts |
| `server/config.py` | Loads `.env` secrets (`SCRAPINGDOG_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `JWT_SECRET`, `CACHE_TTL_HOURS=72`, `DATA_MODE=live`) |
| `server/database.py` | SQLite connection & schema (`users`, `scrape_cache`, `credit_log`, `road_progress`), 72h TTL lookup, credit audit stats |
| `server/auth.py` | Password hashing (salted SHA-256) and custom HMAC-SHA256 signed bearer tokens (`create_token`, `verify_token`) |
| `server/scrapingdog_router.py` | Time-bounded parallel orchestrator (`run_smart_phase1_scrapes`) dispatching Phase 1 scrapes within `3.8s–4.5s` wall-clock budgets |
| `server/govt_research.py` | Shared `httpx.AsyncClient` connection pool (`max_connections=30`), 72h SHA-256 `fetch_cached_endpoint`, Central/State Govt, YouTube, News, LinkedIn Jobs, Maps helpers |
| `server/signal_parser.py` | Normalizes heterogeneous Scrapingdog JSON schemas into structured competitor, govt, job, YouTube, review, and commercial metrics |
| `server/verdict_builder.py` | Computes 5-pillar explainable score (`0–100`) and verdict (`BUILD IT >= 68`, `PIVOT HARD 52–67`, `KILL IT < 52`) |
| `server/llm_advisor.py` | Gemini (`google-genai`) + Groq (`llama-3.3-70b-versatile`) orchestrator, chat score extraction (`_extract_chat_score_and_verdict`), score reconciliation (`_reconcile_signal_scores`) |
| `server/llm_chat_formatter.py` | Strict 9-section Markdown evaluation prompt (`BLUNT_SYSTEM_PROMPT`) & deterministic offline synthesis fallback |
| `server/founder_intel.py` | Daily Founder Intel, Market Deep Dive (India ₹ TAM/SAM/SOM + regional/global funding), Opportunity Discovery, Deep URL Scrape |
| `server/competitor_deep.py` | Multi-query SERP + News + LLM compiler returning 16 real active competitors and 6 historical failed startups |
| `server/case_study_engine.py` | Generates 1,100+ word deep case studies with 6 milestone points and 5 strategic pillar scores + word-count completeness guarantee |
| `server/phase2_engine.py` & `server/phase2_intel.py` | Brand Name generation, domain/legal templates, Google Patents prior-art filtering, Google Maps local collisions & nearby incubators |
| `server/phase3_engine.py` & `server/phase3_extras.py` | Brand Strategy pack, localized regional taglines (`generate_regional_taglines`), custom color theme binding, zlib PDF brief parser |
| `server/phase3_logo_gen.py` | Multi-provider free AI logo studio (Gemini Vision style extraction + 3× HuggingFace `FLUX.1-schnell` + 1× Pollinations `FLUX` + SVG fallback) |
| `server/phase4_engine.py` & `server/phase4_extras.py` | Multi-channel GTM generator (Instagram, X/Twitter, Facebook, ₹ budget allocation) + on-demand Reel/Meta ad script generator |

### Frontend (`src/`)
- **`src/services/api.ts`** & **`src/services/founderApi.ts`**: Typed fetch wrappers for every backend endpoint with offline/network graceful fallbacks.
- **`src/store/useNeevStore.ts`**: Persisted Zustand store holding `user`, `activeStep` (`login | phase1 | unlock | founder | phase2 | phase3 | phase4`), `chatMessages`, `latestReport`, `savedIdeas`, `phase2Result`, `phase3Result`, `phase4Result`, and `creditStats`.
- **`src/features/*`**: Feature modules (`auth/LoginPage.tsx`, `phase1/`, `paywall/UnlockRoadPass.tsx`, `founder/`, `phase2/`, `phase3/`, `phase4/`).

---

## 3. Database Schema & Caching Architecture (`server/database.py`)

FastAPI persists all state in `server/neev.db` with 4 tables:

1. **`users`**: Stores `id` (`usr_<hex>`), unique `email`, `name`, `age`, `gender`, `profession`, `password_hash`, `is_pro` (`0` or `1`), and `created_at`.
2. **`scrape_cache`**: Stores `cache_key` (SHA-256 of URL + sorted params without API key, or prefixed keys for structured studies), `endpoint`, `query_params`, `response_json`, and `created_at`. Every lookup checks `time.time() - created_at <= CACHE_TTL_HOURS * 3600` (**72 hours by default**). Cache hits return stored JSON immediately at `0` Scrapingdog credits.
3. **`credit_log`**: Records every upstream data call (`endpoint`, `query_summary`, `credits_used`, `cache_hit`, `status_code`, `created_at`). Aggregated by `GET /api/phase1/credits` and returned in `creditStats` across API responses so the UI telemetry badge reflects real credit usage vs cache savings.
4. **`road_progress`**: Stores per-user serialized progression state (`ticked_steps_json`, `active_step`, `latest_report_json`, `updated_at`).

---

## 4. Detailed Connection & Working of Every External API

### 4.1 Google Gemini API (`google-genai` SDK)
- **Files:** `server/llm_advisor.py`, `server/phase3_logo_gen.py`, `server/phase3_extras.py`
- **Initialization:** Single module client `_GENAI_CLIENT = genai.Client(api_key=GEMINI_API_KEY, http_options=genai_types.HttpOptions(timeout=12000))`.
- **How It Connects & Works:**
  1. **Async Isolation:** Because `google-genai` synchronous `.models.generate_content()` blocks its thread, `_call_gemini` executes `_sync_call_gemini` via `asyncio.to_thread(...)` inside `asyncio.wait_for(..., timeout=15.0)` so FastAPI event workers remain responsive.
  2. **Model Cascade (`GEMINI_MODELS`):** Iterates through `["models/gemini-3.5-flash-lite", "models/gemini-3.1-flash-lite", "models/gemini-3.5-flash"]`, returning the first non-empty response and recording the winning model in `provider`.
  3. **Two Operating Modes:**
     - **Structured Chat (`json_mode=False`):** Uses `BLUNT_SYSTEM_PROMPT` (`temperature=0.3`, `max_output_tokens=2400`) to return the exact 9-section Markdown evaluation locked to the computed score and verified study URLs.
     - **Strict JSON (`json_mode=True`):** Sets `response_mime_type="application/json"` (`max_output_tokens=1800`) across Final Reports, Phase 2–4 packs, Competitors, and Case Studies.
  4. **Multimodal Vision (`phase3_logo_gen.py`):** When a founder uploads reference logo images, `_sync_extract_ref_prompt` decodes the base64 payload and passes `genai_types.Part.from_bytes(data=..., mime_type=...)` to `models/gemini-3.5-flash-lite` (`max_output_tokens=40`) to extract 6 concise visual keywords (shape, line weight, minimal style) to condition image prompts.

### 4.2 Groq API (Secondary LLM Failover)
- **File:** `server/llm_advisor.py` (`_call_groq`)
- **Endpoint:** `POST https://api.groq.com/openai/v1/chat/completions`
- **Model:** `llama-3.3-70b-versatile` (`temperature=0.35`, `20.0s` timeout via `httpx.AsyncClient`)
- **How It Connects & Works:** Whenever `_call_gemini` returns `None` (missing `GEMINI_API_KEY`, rate limit, or timeout), every AI feature seamlessly retries via Bearer `GROQ_API_KEY`. When `json_mode=True`, it passes `"response_format": {"type": "json_object"}`. If Groq also fails, deterministic Python templates (`build_deterministic_blunt_reply`, `_fallback_phase2`, `_fallback_phase3`, `_fallback_phase4`) ensure zero UI crashes.

### 4.3 Scrapingdog API Suite (9 Live Data Endpoints)
- **Core Client (`server/govt_research.py`):** Uses a shared pooled `httpx.AsyncClient(limits=Limits(max_connections=30, max_keepalive_connections=15), timeout=6.0)` so parallel scrapes reuse TLS connections. Every request goes through `fetch_cached_endpoint(...)`, checks SQLite `scrape_cache` (72h TTL), appends `api_key=SCRAPINGDOG_API_KEY`, writes cache on HTTP `200`, and logs credits in `credit_log`.

| Scrapingdog Endpoint | Backend Caller | Purpose & Query Logic |
|---|---|---|
| `GET /google` (Google SERP) | `scrapingdog_router.py`, `govt_research.py`, `phase2_engine.py`, `phase3_engine.py`, `phase4_engine.py`, `competitor_deep.py`, `founder_intel.py` | Searches commercial competitors (`country="in"`), Indian Central & State Govt portals (`site:gov.in`, `site:startupindia.gov.in`, `investindia.gov.in`, `msme.gov.in`), company incorporation rules, Product Hunt positioning, funded startups, post-mortems, and social site indexes (`site:instagram.com`, `site:x.com`, `site:facebook.com`). |
| `GET /scrape` (Universal Scraper) | `govt_research.py`, `scrapingdog_router.py` | Extracts clean Markdown/summary text (`dynamic="false"`, `formats="summary"`) from top `.gov.in` pages during Phase 1 finalize and from founder-pasted competitor URLs (`POST /api/phase1/scrape-url` & `POST /api/founder/competitor-deep-dive`). |
| `GET /google_news` | `govt_research.py`, `competitor_deep.py`, `founder_intel.py` | Fetches recent Indian startup & sector news articles (`country="in"`) for market momentum scoring and Daily Intel. |
| `GET /jobs` (LinkedIn Jobs) | `govt_research.py`, `founder_intel.py` | Queries active India job openings (`geoid="102713980"`, `page=1`) as a hiring-velocity demand proxy in Phase 1 scoring and Opportunity Discovery. |
| `GET /youtube/search` & `/youtube/video` | `govt_research.py` (`fetch_youtube_startup_insights`) | Finds Indian startup market analysis videos and pulls descriptions + viewer comments for buyer pain discourse in `/api/phase1/finalize`. |
| `GET /google_maps` | `govt_research.py`, `phase2_intel.py` (`fetch_maps_names_and_incubators`) | In Phase 1 fetches local business reviews and incubator centers; in Phase 2 detects existing similar business names in the founder's city (`domain="google.co.in"`) and surfaces nearby incubation centers. |
| `GET /blinkit/search`, `/flipkart/search`, `/amazon/search`, `/google_play` | `scrapingdog_router.py` (`_select_ecommerce_or_vertical`) | Dynamically chooses one vertical scraper by scanning keywords in the founder's idea (`grocery/10-min` → Blinkit pincode `302018`; `fashion/apparel` → Flipkart; `ecommerce/d2c` → Amazon India; `mobile app/fitness` → Google Play). |
| `GET /google_patents` & `/google_patents/details` | `phase2_intel.py` (`fetch_patent_details_intel`, `filter_non_patented_names`) | Searches prior-art patents (`num=8`), ranks and filters strictly for domain relevance (`hits >= min_hits`), fetches full patent details (`assignee`, `abstract`, `pdfUrl`), and blocks generated startup names that collide with patented product/assignee names. |
| `GET /instagram/profile` & `/x/profile` | `phase4_engine.py` (`_scrape_social_trends`) | When a founder supplies `@competitorHandle` in Phase 4, scrapes live IG/X profile signals; otherwise gracefully uses SERP `site:instagram.com` / `site:x.com` discovery. |

### 4.4 Free AI Image Generation APIs (`server/phase3_logo_gen.py`)
Used by Phase 3 Logo Generator Studio (`POST /api/founder/phase3/logo-images`). Generates up to **4 bespoke logo concepts per round** concurrently via `asyncio.gather`, honoring the selected brand name, color-wheel `primaryColor` + `accentColor`, style preset, round variation (`ROUND_STYLES`), and optional Gemini Vision reference keywords:

1. **HuggingFace Spaces `FLUX.1-schnell` Gradio SSE API (Slots 1–3):**
   - Step 1: `POST https://black-forest-labs-flux-1-schnell.hf.space/gradio_api/call/infer` with `[prompt_text, seed, False, 512, 512, 4]`, receiving an `event_id` (`timeout=10.0s`).
   - Step 2: `GET .../gradio_api/call/infer/{event_id}` (`timeout=16.0s`), waiting for `event: complete` and parsing the `data:` JSON output image URL.
   - Step 3: Downloads the generated `.webp`/`.png` bytes (`>2000` bytes) and converts to an embedded `data:<mime>;base64,...` URI so CORS or temporary URL expiry never breaks downloads in the browser.
2. **Pollinations AI `FLUX` API (Slot 4):**
   - `GET https://image.pollinations.ai/prompt/{encoded}?model=flux&width=512&height=512&nologo=true&seed={seed}` (`timeout=10.0s`), validates `content-type: image/*`, and base64-encodes to a `data:` URI.
3. **Offline Vector Fallback (`_build_fallback_svg_logos`):** If all remote spaces time out or error, generates a clean vector SVG logo data URI themed with `primaryColor` and `accentColor`.

### 4.5 Browser-Native & Client-Side APIs
- **Web Speech API (`VoiceControlsBar.tsx`):** Wraps `SpeechRecognition` / `webkitSpeechRecognition` (`interimResults: true`, `continuous: true`) with an automatic silence-flush timer and `window.speechSynthesis` readout across 8 languages (`en-IN`, `hi-IN`, `es-ES`, `fr-FR`, `de-DE`, `ta-IN`, `bn-IN`).
- **jsPDF (`pdfExport.ts`, `pdfDocExport.ts`, `competitorPdfExport.ts`):** Builds multi-page downloadable PDF dossiers directly in memory on the client without an extra server round-trip.

---

## 5. End-to-End Request Workflows

### Workflow A: Phase 1 Validation, Scoring & Report Synchronization
1. **Live Chat (`POST /api/phase1/chat`):**
   - `scrapingdog_router.run_smart_phase1_scrapes(idea, include_trends_suite=False)` dispatches SERP, Google News, LinkedIn Jobs, Central/State Govt SERP, and optional vertical APIs in parallel with a `3.8s` wall-clock cap.
   - `verdict_builder.build_explainable_verdict` computes the 5-pillar score (`demand_momentum`, `demand_breadth`, `pain_intensity`, `competition_weakness`, `monetization_signal`, each `/20`, total `/100`) and locks the verdict (`BUILD IT` ≥ 68, `PIVOT HARD` 52–67, `KILL IT` < 52).
   - `llm_advisor.generate_blunt_chat_response` injects the locked score, LinkedIn job count, and verified URLs into `BLUNT_SYSTEM_PROMPT` and asks Gemini (or Groq fallback) for the 9-section structured assessment.
2. **Finalize & Scoreboard Sync (`POST /api/phase1/finalize`):**
   - Runs the extended `4.5s` scraping suite (adding `/scrape` on top `.gov.in` page, `/youtube/search` + `/youtube/video`, and `/google_maps`).
   - `_extract_chat_score_and_verdict` parses the exact score and verdict previously delivered in the assistant's Section 1 chat reply.
   - After Gemini/Groq enriches qualitative fields (`killPath`, `graveyard`, `marketTrendsData`, `whatToDoNext`), `_reconcile_signal_scores` proportionally scales the 5 breakdown bars so their sum **mathematically equals** the exact chat score (`workingScore`), ensuring the chatbot message, 5-signal scoreboard, and downloaded PDF match identically.

### Workflow B: Auth, Pro Unlock & Post-Payment Founder Suite
1. `LoginPage.tsx` calls `/api/auth/register` or `/api/auth/login`; FastAPI hashes credentials and returns an HMAC token stored in Zustand (`useNeevStore`).
2. After Phase 1, `UnlockRoadPass` calls `POST /api/payment/unlock-pro` with `Authorization: Bearer <token>`, updating `is_pro = 1` in SQLite and transitioning `activeStep` to `'founder'` (`FounderWorkspaceShell`).
3. Inside `FounderWorkspaceShell`, the founder has access to:
   - **Dashboard / Market Research / Competitor Analysis (16+ Live Competitors & 6 Failures) / Deep 1,100+ Word Case Studies / Discover Opportunities / Saved Ideas Vault**
   - **Startup Assistant (Phase 2 → Phase 3 → Phase 4)** for Patent-Checked Naming & Legal Docs, Color-Wheel Branding + Regional Taglines + AI Logo Studio, and Social GTM Scripts.

---

## 6. Complete Backend REST Endpoint Reference

### Core Router (`server/main.py`)
| Method & Path | Handler | Upstream APIs Used | Response Highlights |
|---|---|---|---|
| `GET /api/health` | `health_check` | None | `status`, `bootId`, `scrapingdogConfigured`, `llmProvider`, `maxScrapesPerAnalysis` |
| `POST /api/auth/register` | `api_register` | SQLite `users` | User object + `isPro: false` + HMAC `token` |
| `POST /api/auth/login` | `api_login` | SQLite `users` | User object + `isPro` + HMAC `token` |
| `POST /api/payment/unlock-pro` | `api_unlock_pro` | SQLite `users` | `unlocked: true`, `pricePaidInr: 599` |
| `GET /api/phase1/credits` | `api_credit_stats` | SQLite `credit_log` | `totalCreditsUsed`, `cacheHitsSaved`, `totalCalls`, recent call log |
| `POST /api/phase1/scrape-url` | `api_scrape_url` | Scrapingdog `/scrape` | `{summary}` (`<= 4000` chars) |
| `POST /api/phase1/chat` | `api_phase1_chat` | Scrapingdog (`3.8s` cap) + Gemini/Groq | 9-section Markdown `reply`, `provider`, `scrapingTelemetry`, `creditStats` |
| `POST /api/phase1/finalize` | `api_phase1_finalize` | Scrapingdog (`4.5s` cap) + Gemini/Groq | Reconciled `report` (`workingScore`, 5 signals, trends, graveyard), telemetry |
| `POST /api/phase2/generate` | `api_phase2_generate` | Scrapingdog SERP + Patents + Maps + Gemini/Groq | Patent-filtered `names`, `recommendedEntity`, `documents`, `patentInsights`, `mapsSimilarNames`, `recommendedIncubators` |
| `POST /api/phase3/generate` | `api_phase3_generate` | Scrapingdog Product Hunt SERP + Gemini/Groq | `heroHeadline`, localized `taglines`, `palette`, `fontPairing`, `launchChecklist` |
| `POST /api/phase4/generate` | `api_phase4_generate` | Scrapingdog IG/X Profiles or SERP + Gemini/Groq | `instagramCampaign`, `twitterThread`, `facebookCampaign`, `budgetSplit` |

### Founder Suite Router (`server/founder_routes.py`, prefix `/api/founder`)
| Method & Path | Handler | Upstream APIs Used | Response Highlights |
|---|---|---|---|
| `POST /api/founder/daily-intel` | `api_founder_daily_intel` | Scrapingdog News + LinkedIn Jobs + Gemini/Groq | `dailySummary`, KPIs, ₹ budget breakdown, vertical demand chart, recommendations |
| `POST /api/founder/market-deep-dive` | `api_founder_market_deep_dive` | Govt/State SERP + News + Jobs + Funded SERP + Gemini/Groq | `marketSizeInr` (TAM/SAM/SOM), CAGR, DPIIT/SISFS info, India & global funded lists |
| `POST /api/founder/competitors-deep` | `api_founder_competitors_deep` | 3× SERP (`in`, `us`, `fail`) + News + Gemini/Groq | 16 real `competitors` + 6 real `failedCaseStudies` |
| `POST /api/founder/discover` | `api_founder_discover` | Opportunity SERP + LinkedIn Jobs + Gemini/Groq | Sector-personalized startup opportunities & job proof |
| `POST /api/founder/competitor-deep-dive` | `api_competitor_deep_dive` | Scrapingdog `/scrape` + Gemini/Groq | Competitor pricing, strengths, weaknesses, winning wedge |
| `POST /api/founder/ask` | `api_founder_ask` | Gemini/Groq (+ context) | Direct contextual founder Q&A answer |
| `POST /api/founder/deep-case-study` | `api_deep_case_study` | SERP + Gemini/Groq + `_pad_to_1050_words` | 6 analytical chapters (`>= 1,100` words), `timelineMetrics`, `pillarScores` |
| `POST /api/founder/phase3/extract-pdf` | `api_extract_brand_pdf` | Pure Python `zlib` stream parser | Extracted plain text (`<= 1800` chars) from uploaded brand brief PDF |
| `POST /api/founder/phase3/logo-images` | `api_phase3_logo_images` | Gemini Vision + HF `FLUX.1-schnell` + Pollinations `FLUX` | 4 base64 AI logo images (`imageUrl`) matching brand name & hex palette |
| `POST /api/founder/phase3/regional-taglines` | `api_phase3_regional_taglines` | Gemini/Groq | Native regional-language `heroHeadline` + 4 `taglines` with English meanings |
| `POST /api/founder/phase4/generate-script` | `api_phase4_generate_script` | Gemini/Groq | Complete 30s Instagram Reel or 45s Meta/Facebook script (`hook`, `bodyScript`, `cta`, `hashtags`) |
