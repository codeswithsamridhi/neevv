import asyncio
import json
import re
from typing import Any
import httpx
from .config import SCRAPINGDOG_API_KEY, DATA_MODE
from .database import get_cached_scrape, set_cached_scrape, log_credit_event
from .llm_advisor import _call_gemini, _call_groq


async def _scrape_social_trends(idea_text: str, handle: str) -> dict[str, Any]:
    """
    Phase 4 Social Scrapingdog Engine:
    - Instagram Profile Scraper (/instagram/profile) if handle provided, else Google site:instagram.com trends
    - X/Twitter Profile Scraper (/x/profile) if handle provided, else Google site:x.com trends
    - Facebook Public Trends & Ads Scan (/google site:facebook.com)
    """
    short_kw = " ".join(idea_text.split()[:4]) or "startup"
    clean_handle = handle.strip().lstrip("@")

    routes: list[dict[str, Any]] = []
    if clean_handle:
        routes.append({
            "key": "ig_profile",
            "name": f"Instagram Scraper (/instagram/profile @{clean_handle})",
            "url": "https://api.scrapingdog.com/instagram/profile",
            "params": {"username": clean_handle},
        })
        routes.append({
            "key": "x_profile",
            "name": f"X / Twitter Scraper (/x/profile @{clean_handle})",
            "url": "https://api.scrapingdog.com/x/profile",
            "params": {"profileId": clean_handle},
        })
    else:
        routes.append({
            "key": "ig_trends",
            "name": "Instagram Trends Discovery (Scrapingdog SERP)",
            "url": "https://api.scrapingdog.com/google",
            "params": {"query": f"site:instagram.com {short_kw} reels trends india", "country": "in", "language": "en", "results": 5},
        })
        routes.append({
            "key": "x_trends",
            "name": "X / Twitter Viral Topics (Scrapingdog SERP)",
            "url": "https://api.scrapingdog.com/google",
            "params": {"query": f"site:x.com {short_kw} launch thread", "country": "in", "language": "en", "results": 5},
        })

    routes.append({
        "key": "fb_trends",
        "name": "Facebook Groups & Ad Angles (Scrapingdog SERP)",
        "url": "https://api.scrapingdog.com/google",
        "params": {"query": f"site:facebook.com {short_kw} india community", "country": "in", "language": "en", "results": 5},
    })

    if not SCRAPINGDOG_API_KEY or DATA_MODE != "live":
        return {"apisTriggered": [r["name"] for r in routes], "creditsSpent": 0, "creditsSaved": len(routes), "snippets": []}

    snippets: list[str] = []
    pending = []
    credits_spent = 0
    credits_saved = 0

    for r in routes:
        cache_key = f"p4:{r['key']}:{clean_handle}:{short_kw}".lower()
        cached = get_cached_scrape(cache_key)
        if cached is not None:
            credits_saved += 1
            log_credit_event(r["name"], short_kw, 0, True, 200)
            snippets.append(f"[{r['name']}] {str(cached)[:320]}")
        else:
            pending.append((r, cache_key))

    if pending:
        async with httpx.AsyncClient(timeout=10.0) as client:
            async def fetch(route: dict[str, Any]):
                try:
                    resp = await client.get(route["url"], params={**route["params"], "api_key": SCRAPINGDOG_API_KEY})
                    return resp.status_code, (resp.json() if resp.status_code == 200 else {})
                except Exception:
                    return 0, {}

            responses = await asyncio.gather(*[fetch(r) for r, _ in pending])
            for (r, cache_key), (status, data) in zip(pending, responses):
                if status == 200 and data:
                    set_cached_scrape(cache_key, r["url"], r["params"], data)
                    credits_spent += 1
                    log_credit_event(r["name"], short_kw, 1, False, 200)
                    snippets.append(f"[{r['name']}] {str(data)[:320]}")
                else:
                    log_credit_event(r["name"], short_kw, 0, False, status)

    return {
        "apisTriggered": [r["name"] for r in routes],
        "creditsSpent": credits_spent,
        "creditsSaved": credits_saved,
        "snippets": snippets,
    }


def _fallback_phase4(brand_name: str, idea_text: str, goal: str, budget_inr: int) -> dict[str, Any]:
    brand = brand_name or "NeevVenture"
    return {
        "instagramCampaign": {
            "reelHooks": [
                f"POV: Why 80% of founders waste 6 months before seeing what {brand} shows in 60 seconds.",
                f"Stop burning ₹50,000 on ads — watch how {brand} solves { ' '.join(idea_text.split()[:4]) }.",
            ],
            "hashtags": ["#StartupIndia", "#BuildInPublic", "#FounderTruth", "#SaaSIndia", "#Entrepreneurship"],
            "bestTimes": "Tue / Thu / Sun • 7:30 PM IST",
        },
        "twitterThread": [
            f"1/ Most teams building in { ' '.join(idea_text.split()[:4]) } fail on distribution, not code. That's why we launched {brand}.",
            f"2/ Traditional tools ignore India-first pricing & real competitor gaps. Here is how we designed {brand} for {goal}:",
            "3/ Try the live wedge today and reply with your honest feedback below.",
        ],
        "facebookCampaign": {
            "adHeadline": f"{brand}: Built to Win {goal}",
            "adBody": f"Tired of broken workarounds? Switch to {brand} and cut friction from Day 1. Limited early-access pricing live now.",
            "cta": "Sign Up Free",
            "targetGroups": "Startup Founders India, SMB Owners & Ecommerce Builders",
        },
        "budgetSplit": [
            {"channel": "Instagram Reels & Creators", "amountInr": round(budget_inr * 0.40), "color": "#53162D"},
            {"channel": "X / Twitter Founder Ads", "amountInr": round(budget_inr * 0.25), "color": "#B84A24"},
            {"channel": "Facebook & Meta Retargeting", "amountInr": round(budget_inr * 0.25), "color": "#1B5E3A"},
            {"channel": "Community & Product Hunt", "amountInr": round(budget_inr * 0.10), "color": "#5E4B51"},
        ],
    }


async def generate_phase4_pack(
    brand_name: str, idea_text: str, goal: str, budget_inr: int, competitor_handle: str
) -> dict[str, Any]:
    scrape_info = await _scrape_social_trends(idea_text, competitor_handle)
    fallback = _fallback_phase4(brand_name, idea_text, goal, budget_inr)

    prompt = f"""You are NEEV Phase 4 Social Growth Engine.
Brand: {brand_name or 'NeevVenture'}
Idea: {idea_text}
Goal: {goal}
Monthly Budget: ₹{budget_inr} INR
Live Scraped Social Signals (Instagram, X/Twitter, Facebook):
{chr(10).join(scrape_info['snippets'][:4])}

Return STRICT JSON matching this schema:
{{
  "instagramCampaign": {{
    "reelHooks": ["<hook 1>", "<hook 2>"],
    "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4"],
    "bestTimes": "<string IST>"
  }},
  "twitterThread": ["<tweet 1/3>", "<tweet 2/3>", "<tweet 3/3>"],
  "facebookCampaign": {{
    "adHeadline": "<max 40 chars>",
    "adBody": "<max 125 chars>",
    "cta": "<button text>",
    "targetGroups": "<audience>"
  }},
  "budgetSplit": [
    {{"channel": "Instagram Reels & Creators", "amountInr": {round(budget_inr * 0.4)}, "color": "#53162D"}},
    {{"channel": "X / Twitter Threads & Ads", "amountInr": {round(budget_inr * 0.25)}, "color": "#B84A24"}},
    {{"channel": "Facebook & Meta Ads", "amountInr": {round(budget_inr * 0.25)}, "color": "#1B5E3A"}},
    {{"channel": "Community Launches", "amountInr": {round(budget_inr * 0.1)}, "color": "#5E4B51"}}
  ]
}}"""

    raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)
    if not raw:
        raw = await _call_groq([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)

    result = fallback
    if raw:
        try:
            match = re.search(r"\{.*\}", raw, flags=re.DOTALL)
            parsed = json.loads(match.group(0) if match else raw.strip())
            for k in ("instagramCampaign", "twitterThread", "facebookCampaign", "budgetSplit"):
                if parsed.get(k):
                    result[k] = parsed[k]
        except Exception:
            pass

    return {
        **result,
        "scrapingTelemetry": {
            "apisTriggered": scrape_info["apisTriggered"],
            "creditsSpent": scrape_info["creditsSpent"],
            "creditsSaved": scrape_info["creditsSaved"],
        },
    }
