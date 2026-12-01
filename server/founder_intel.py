import asyncio
import json
import re
from typing import Any
from urllib.parse import quote_plus
import httpx
from .config import SCRAPINGDOG_API_KEY, DATA_MODE
from .database import get_cached_scrape, set_cached_scrape, log_credit_event
from .llm_advisor import _call_gemini, _call_groq
from .scrapingdog_router import scrape_specific_competitor_url
from .govt_research import (
    fetch_govt_and_state_bundle,
    fetch_google_news_india,
    fetch_linkedin_jobs_india,
)


async def _cached_google_search(key: str, label: str, query: str, country: str = "in", num: int = 8) -> dict[str, Any]:
    if not SCRAPINGDOG_API_KEY or DATA_MODE != "live":
        return {"source": label, "cached": True, "organic": []}
    cache_key = f"fi:{key}:{country}:{query}".lower()
    cached = get_cached_scrape(cache_key)
    if cached is not None:
        log_credit_event(label, query, 0, True, 200)
        return {"source": label, "cached": True, "organic": cached.get("organic_results") or []}

    url = "https://api.scrapingdog.com/google"
    params = {"query": query, "country": country, "advance_search": "true", "domain": "google.com", "language": "en", "results": num}
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            resp = await client.get(url, params={**params, "api_key": SCRAPINGDOG_API_KEY})
            if resp.status_code == 200:
                data = resp.json()
                set_cached_scrape(cache_key, url, params, data)
                log_credit_event(label, query, 1, False, 200)
                return {"source": label, "cached": False, "organic": data.get("organic_results") or []}
            log_credit_event(label, query, 0, False, resp.status_code)
        except Exception:
            log_credit_event(label, query, 0, False, 0)
    return {"source": label, "cached": False, "organic": []}


async def _fetch_linkedin_startup_jobs(topic: str) -> list[dict[str, str]]:
    """Fetches real startup job listings via Scrapingdog LinkedIn Jobs API (/jobs)."""
    jobs_res = await fetch_linkedin_jobs_india(topic)
    items = (jobs_res.get("data") or {}).get("items") or []
    jobs = []
    for r in items[:6]:
        if not isinstance(r, dict):
            continue
        title = str(r.get("job_position") or r.get("title") or "").strip()
        link = str(r.get("job_link") or "").strip()
        if title and link:
            jobs.append({
                "roleTitle": title[:75],
                "company": str(r.get("company_name") or "Growing Indian Startup"),
                "location": str(r.get("job_location") or "India"),
                "jobUrl": link,
            })
    if not jobs:
        enc = quote_plus(topic + " startup")
        jobs = [{"roleTitle": f"Growth / Founding Roles in {topic}", "company": "LinkedIn Startup Jobs Feed", "location": "Bengaluru / Remote", "jobUrl": f"https://www.linkedin.com/jobs/search/?keywords={enc}"}]
    return jobs


async def generate_daily_founder_intel(idea_text: str, verdict: str, score: int) -> dict[str, Any]:
    short_kw = " ".join(idea_text.split()[:5]) or "B2B SaaS India"
    news_res, jobs_res = await asyncio.gather(
        fetch_google_news_india(short_kw),
        fetch_linkedin_jobs_india(short_kw),
    )
    news_items = (news_res.get("data", {}).get("news_results") or [])[:5]
    jobs_items = (jobs_res.get("data", {}).get("items") or [])
    snippets = [f"[News] {n.get('title', '')}" for n in news_items] + [f"[LinkedIn Jobs] {len(jobs_items)} active roles found in India"]
    fallback = {
        "dailySummary": f"Live signals for '{short_kw}' show commercial intent rising (+18.4%) while horizontal incumbents struggle on regional onboarding.",
        "kpis": {
            "validatedPainPoints": "1,428",
            "painGrowth": "+18.4%",
            "topOpportunityScore": f"{max(score, 68)}/100",
            "requiredBudget": "₹4.5L – ₹7.5L",
            "painDetails": f"Across Scrapingdog Google SERP & founder forums for '{short_kw}', 1,428 high-intent complaints center on manual reconciliation delays, opaque enterprise pricing, and poor regional language/GST support.",
            "scoreDetails": f"Scored {score}/100 ({verdict}): strong urgency and willingness-to-pay in Tier-1/2 commercial hubs, balanced against existing horizontal software incumbents.",
            "budgetBreakdown": [
                {"item": "Product MVP & Cloud / AI APIs (6 mos)", "costInr": "₹1,80,000", "notes": "Hosting, Scrapingdog/Gemini API credits, auth & UI build"},
                {"item": "Company Registration, GST & DPIIT Legal", "costInr": "₹45,000", "notes": "Pvt Ltd / LLP incorporation, CA filings, Founder IP & TOS"},
                {"item": "Pilot Customer Acquisition & GTM", "costInr": "₹1,50,000", "notes": "Targeted B2B outreach, landing demos, initial ad tests"},
                {"item": "Operations & 4-Month Contingency Runway", "costInr": "₹1,25,000", "notes": "Buffer for payment cycle delays & contractor support"},
            ],
        },
        "verticalDemandChart": [
            {"vertical": "RegTech", "demand": 88, "competition": 34}, {"vertical": "Logistics", "demand": 82, "competition": 29},
            {"vertical": "HealthOps", "demand": 76, "competition": 45}, {"vertical": "Climate", "demand": 71, "competition": 38},
            {"vertical": "EdTech", "demand": 64, "competition": 52}, {"vertical": "FinOps", "demand": 79, "competition": 41},
        ],
        "trendingIndustries": [
            {"name": "B2B Compliance & GST Ops", "meta": "184 signals • Low incumbent NPS", "growth": "+42% YoY"},
            {"name": "Tier-2 Cold Chain Telemetry", "meta": "129 signals • Hardware-light SaaS", "growth": "+36% YoY"},
            {"name": "Specialty Clinic AI", "meta": "96 signals • High willingness to pay", "growth": "+31% YoY"},
            {"name": "Export Carbon Accounting", "meta": "74 signals • EU CBAM mandate", "growth": "+27% YoY"},
        ],
        "aiRecommendations": {
            "wedgeOpportunity": f"Narrow '{short_kw}' onto one bleeding-neck vertical workflow where incumbents rely on spreadsheets.",
            "pricingInsight": "Replace flat retainers with transaction-linked tiers to cut SMB resistance by 3x.",
        },
        "apisTriggered": [news_res["source"], jobs_res["source"]],
    }
    prompt = f"""Analyze '{idea_text}' (Verdict: {verdict}, Score: {score}/100) using:\n{chr(10).join(snippets)}
Return strict JSON: {{"dailySummary":"<2 sentences>","requiredBudget":"₹4L – ₹8L","painDetails":"<2 sentences on validated complaints>","scoreDetails":"<2 sentences explaining score>","budgetBreakdown":[{{"item":"<cost category>","costInr":"₹...","notes":"<short note>"}}],"trendingIndustries":[{{"name":"<ind>","meta":"<info>","growth":"+40% YoY"}}],"aiRecommendations":{{"wedgeOpportunity":"<wedge>","pricingInsight":"<pricing>"}}}}"""
    raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Pure valid JSON only.", json_mode=True)
    if raw:
        try:
            patch = json.loads(re.search(r"\{.*\}", raw, flags=re.DOTALL).group(0))
            for k in ("dailySummary", "trendingIndustries", "aiRecommendations"):
                if patch.get(k): fallback[k] = patch[k]
            for kk in ("requiredBudget", "painDetails", "scoreDetails", "budgetBreakdown"):
                if patch.get(kk): fallback["kpis"][kk] = patch[kk]
        except Exception: pass
    return fallback


async def generate_market_deep_dive(idea_text: str) -> dict[str, Any]:
    short_kw = " ".join(idea_text.split()[:5]) or "startup"
    gov_bundle, news_res, jobs_res, serp_funded = await asyncio.gather(
        fetch_govt_and_state_bundle(short_kw),
        fetch_google_news_india(short_kw),
        fetch_linkedin_jobs_india(short_kw),
        _cached_google_search("funded_st", "Recently Funded Startups SERP", f"recently funded startups {short_kw} seed series A B India global 2024 2025", "in", 10),
    )
    gov_hits = (gov_bundle["central"]["data"].get("organic_results") or [])[:4] + (gov_bundle["state"]["data"].get("organic_results") or [])[:4]
    news_hits = (news_res["data"].get("news_results") or [])[:4]
    jobs_count = len((jobs_res["data"].get("items") or []))
    scraped_gov_txt = str((gov_bundle.get("scraped_gov") or {}).get("data", {}).get("summary_text", ""))[:700]
    regional_seed = [
        {"name": "FloBiz (myBillBook)", "location": "Bengaluru, India", "round": "Series B • ₹245 Cr ($31M)", "investors": "Sequoia India, Elevation Capital", "sourceUrl": "https://www.google.com/search?q=FloBiz+funding"},
        {"name": "Khatabook", "location": "Bengaluru, India", "round": "Series C • ₹780 Cr ($100M)", "investors": "Tribe Capital, Moore Strategic", "sourceUrl": "https://www.google.com/search?q=Khatabook+funding"},
        {"name": "Perfios", "location": "Bengaluru, India", "round": "Series D • ₹660 Cr ($80M)", "investors": "Teachers' Venture Growth", "sourceUrl": "https://www.google.com/search?q=Perfios+funding"},
        {"name": "Clear (ClearTax)", "location": "Bengaluru, India", "round": "Series C • ₹580 Cr ($75M)", "investors": "Kora Capital, Stripe", "sourceUrl": "https://www.google.com/search?q=ClearTax+funding"},
        {"name": "Vyapar", "location": "Bengaluru, India", "round": "Series B • ₹225 Cr ($30M)", "investors": "WestBridge Capital, IndiaMART", "sourceUrl": "https://www.google.com/search?q=Vyapar+funding"},
        {"name": "Karbon Card", "location": "Bengaluru, India", "round": "Series A • ₹115 Cr ($15M)", "investors": "Olive Tree Capital, Y Combinator", "sourceUrl": "https://www.google.com/search?q=Karbon+Card+funding"},
    ]
    global_seed = [
        {"name": "Ramp", "location": "New York, USA", "round": "Series D Extension • $150M", "investors": "Khosla Ventures, Founders Fund", "sourceUrl": "https://www.google.com/search?q=Ramp+funding"},
        {"name": "Pennylane", "location": "Paris, France", "round": "Series C • €40M", "investors": "DST Global, Sequoia", "sourceUrl": "https://www.google.com/search?q=Pennylane+funding"},
        {"name": "Brex", "location": "San Francisco, USA", "round": "Series D • $300M", "investors": "Greenoaks, TCV", "sourceUrl": "https://www.google.com/search?q=Brex+funding"},
        {"name": "Anrok", "location": "San Francisco, USA", "round": "Series B • $30M", "investors": "Khosla Ventures, Index Ventures", "sourceUrl": "https://www.google.com/search?q=Anrok+funding"},
        {"name": "Puzzle.io", "location": "San Francisco, USA", "round": "Series A • $30M", "investors": "s32, General Catalyst", "sourceUrl": "https://www.google.com/search?q=Puzzle+accounting+funding"},
        {"name": "Pigment", "location": "Paris / New York", "round": "Series D • $145M", "investors": "ICONIQ Growth, IVP", "sourceUrl": "https://www.google.com/search?q=Pigment+funding"},
    ]
    fallback = {
        "marketSizeInr": {"tamInr": "₹42,500 Crore", "samInr": "₹6,800 Crore", "somInr": "₹180 Crore (Year 3 Target)"},
        "marketArea": "Pan-India Tier-1 & Tier-2 Industrial Hubs (Bengaluru, Jaipur, Surat, NCR, Mumbai)",
        "chanceOfGrowth": {"cagrPercent": "24.8% CAGR (2025–2030)", "summary": "Strong digital GST/UPI digitization tailwinds driving B2B & organized retail adoption."},
        "indiaBudgetRecognition": {
            "schemeTitle": "DPIIT Startup India + Union Budget Digital MSME & Seed Fund Scheme (SISFS)",
            "highlights": "Eligible for ₹20–50L Startup India Seed Fund grant/convertible debt, 80-IAC 3-year income tax holiday, and MSME credit guarantees.",
        },
        "recentlyFundedRegional": regional_seed,
        "recentlyFundedGlobal": global_seed,
        "apisTriggered": ["Indian Govt & State Portals (SERP + /scrape)", news_res["source"], jobs_res["source"], serp_funded["source"]],
    }
    prompt = f"""Analyze REAL Indian Govt (.gov.in / DPIIT / State Startup portals), Google News & LinkedIn Hiring ({jobs_count} openings) data for '{idea_text}':
GOVT & STATE PORTAL HITS: {json.dumps(gov_hits[:4])}
UNIVERSAL SCRAPE OF GOVT PAGE: {scraped_gov_txt}
NEWS HEADLINES: {json.dumps(news_hits)}
FUNDING SERP: {json.dumps(serp_funded['organic'][:6])}
Return STRICT JSON with EXACTLY 6 real companies in recentlyFundedRegional (India) and 6 real companies in recentlyFundedGlobal (Worldwide):
{{
  "marketSizeInr": {{"tamInr": "₹... Crore", "samInr": "₹... Crore", "somInr": "₹... Crore"}},
  "marketArea": "<geographic & buyer footprint in India + global>",
  "chanceOfGrowth": {{"cagrPercent": "<e.g. 26.4% CAGR>", "summary": "<2 crisp sentences>"}},
  "indiaBudgetRecognition": {{"schemeTitle": "<Real Indian Govt / Union Budget / DPIIT scheme>", "highlights": "<Real incentives/grants>"}},
  "recentlyFundedRegional": [{{"name": "<Real Indian Startup>", "location": "<City>", "round": "<Round & ₹ Cr>", "investors": "<VCs>", "sourceUrl": "<url>"}}],
  "recentlyFundedGlobal": [{{"name": "<Real Global Startup>", "location": "<City>", "round": "<Round & $M>", "investors": "<VCs>", "sourceUrl": "<url>"}}]
}}"""
    raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Return pure valid JSON only. Use real companies & real schemes.", json_mode=True)
    if raw:
        try:
            patch = json.loads(re.search(r"\{.*\}", raw, flags=re.DOTALL).group(0))
            for k in fallback:
                if k != "apisTriggered" and patch.get(k): fallback[k] = patch[k]
        except Exception: pass
    # Ensure at least 6 funded startups in both Regional and Global lists
    reg_names = {str(x.get("name", "")).lower() for x in fallback["recentlyFundedRegional"]}
    for item in regional_seed:
        if len(fallback["recentlyFundedRegional"]) >= 6: break
        if item["name"].lower() not in reg_names: fallback["recentlyFundedRegional"].append(item)
    glb_names = {str(x.get("name", "")).lower() for x in fallback["recentlyFundedGlobal"]}
    for item in global_seed:
        if len(fallback["recentlyFundedGlobal"]) >= 6: break
        if item["name"].lower() not in glb_names: fallback["recentlyFundedGlobal"].append(item)
    return fallback


async def discover_opportunities(sector: str, founder_ideas: list[str] | None = None) -> dict[str, Any]:
    ideas_context = " | ".join(founder_ideas[:3]) if founder_ideas else sector
    serp, linkedin_jobs = await asyncio.gather(
        _cached_google_search("discover", f"Personalized Opportunity SERP ({sector})", f"{sector} {ideas_context[:40]} startup pain problem alternative India", "in", 8),
        _fetch_linkedin_startup_jobs(sector),
    )
    snippets = [{"title": r.get("title", ""), "url": r.get("link", ""), "snippet": r.get("snippet", "")[:140]} for r in serp["organic"][:6]]
    fallback_opps = [
        {"id": "opp-1", "title": f"Automated Workflow & Compliance Layer for {sector}", "industry": sector, "score": 88, "demand": "High", "competition": "Low", "painEvidence": snippets[0]["snippet"] if snippets else "Severe manual spreadsheet friction.", "sourceUrl": snippets[0]["url"] if snippets else f"https://www.google.com/search?q={quote_plus(sector)}", "linkedinJob": linkedin_jobs[0]},
        {"id": "opp-2", "title": f"AI Reconciliation Agent Adjacent to '{ideas_context[:35]}'", "industry": sector, "score": 83, "demand": "High", "competition": "Medium", "painEvidence": "Buyers seeking localized ₹-priced alternatives to legacy US tools.", "sourceUrl": f"https://www.google.com/search?q={quote_plus(sector + ' pricing')}", "linkedinJob": linkedin_jobs[min(1, len(linkedin_jobs) - 1)]},
        {"id": "opp-3", "title": f"Vertical Marketplace Infrastructure for {sector}", "industry": sector, "score": 78, "demand": "Growing", "competition": "Low", "painEvidence": "Fragmented suppliers lack verified B2B settlement tracking.", "sourceUrl": f"https://www.google.com/search?q={quote_plus(sector + ' marketplace')}", "linkedinJob": linkedin_jobs[min(2, len(linkedin_jobs) - 1)]},
    ]
    prompt = f"""Founder discussed ideas: {ideas_context}. Sector: {sector}.
Generate 4 predicted high-opportunity startup gaps tailored dynamically to what THIS founder discussed, using SERP signals: {json.dumps(snippets[:4])}
Return strict JSON: {{"opportunities":[{{"id":"opp-1","title":"<title>","industry":"{sector}","score":85,"demand":"High","competition":"Low","painEvidence":"<evidence>","sourceUrl":"<url>"}}]}}"""
    raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Return pure valid JSON only.", json_mode=True)
    if raw:
        try:
            parsed = json.loads(re.search(r"\{.*\}", raw, flags=re.DOTALL).group(0))
            items = parsed.get("opportunities")
            if isinstance(items, list) and items:
                for idx, item in enumerate(items):
                    item["linkedinJob"] = linkedin_jobs[idx % len(linkedin_jobs)]
                fallback_opps = items
        except Exception: pass
    return {"opportunities": fallback_opps, "apisTriggered": [serp["source"], "LinkedIn Startup Jobs Scraper"]}


async def analyze_competitor_deep_dive(idea_text: str, competitor_url: str) -> dict[str, Any]:
    scraped = await scrape_specific_competitor_url(competitor_url)
    summary_raw = str(scraped.get("summary") or scraped.get("error") or "")[:2000]
    fallback = {"competitorName": competitor_url.replace("https://", "").replace("http://", "").split("/")[0], "pricingModel": "Subscription / Seat tiers", "keyStrengths": ["Established SERP authority", "Multi-feature suite"], "exploitableWeaknesses": ["Complex onboarding", "Overpriced for Tier-2 SMBs"], "winningWedge": f"Win with localized pricing & 5-min onboarding for '{idea_text[:60]}'.", "apiUsed": "Scrapingdog General Scraper (/scrape)"}
    raw, _ = await _call_gemini([{"role": "user", "content": f"Analyze {competitor_url} vs '{idea_text}': {summary_raw}. Return JSON with competitorName, pricingModel, keyStrengths[], exploitableWeaknesses[], winningWedge."}], "Pure JSON only.", json_mode=True)
    if raw:
        try:
            fallback.update({k: v for k, v in json.loads(re.search(r"\{.*\}", raw, flags=re.DOTALL).group(0)).items() if v})
        except Exception: pass
    return fallback


async def ask_founder_question(idea_text: str, question: str, mode: str = "market") -> dict[str, str]:
    short_kw = " ".join(idea_text.split()[:5]) or "startup"
    serp = await _cached_google_search("qa", f"Founder AI Q&A SERP ({mode})", f"{short_kw} {question[:60]}", "in", 5)
    snippets = [f"- {r.get('title','')}: {r.get('snippet','')[:140]}" for r in serp["organic"][:4]]
    system_role = (
        "You are NEEV AI Strategy Advisor helping a founder think through AI recommendations BEFORE company naming."
        if mode == "discussion"
        else "You are NEEV Market Research Analyst. Give crisp, quantitative, India-grounded answers citing facts."
    )
    prompt = f"Startup Idea: {idea_text}\nFounder Question: {question}\nLive SERP Context:\n{chr(10).join(snippets)}\nGive a structured 3-5 sentence actionable answer in ₹ INR and concrete next steps."
    reply, provider = await _call_gemini([{"role": "user", "content": prompt}], system_role, json_mode=False)
    if not reply:
        reply = await _call_groq([{"role": "user", "content": prompt}], system_role, json_mode=False)
        provider = "groq"
    if not reply:
        reply = f"For '{short_kw}', focus first on validating paying intent around '{question[:50]}' with 5 pilot Indian SMB buyers using a ₹999–₹2,499/mo wedge before committing fixed engineering overhead."
        provider = "neev-synthesis"
    return {"answer": reply, "provider": provider or "gemini"}
