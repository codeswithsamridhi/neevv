import asyncio
from urllib.parse import quote_plus
from typing import Any
from .govt_research import (
    fetch_cached_endpoint,
    fetch_govt_and_state_bundle,
    fetch_youtube_startup_insights,
    fetch_linkedin_jobs_india,
    fetch_google_news_india,
    fetch_maps_reviews_and_incubators,
)


def _extract_core_keywords(idea_text: str) -> str:
    stop = {"app", "for", "with", "and", "the", "a", "an", "in", "of", "to", "10-minute", "ai", "ai-assisted", "saas", "platform", "b2b", "indian", "tier-2"}
    words = [w.strip(".,!?") for w in idea_text.replace("-", " ").split() if w.lower() not in stop and len(w) > 2]
    return " ".join(words[:3]) or " ".join(idea_text.split()[:3])


def _select_ecommerce_or_vertical(idea_text: str, core_kw: str) -> tuple[str, str, str, dict[str, Any]]:
    lower = idea_text.lower()
    encoded = quote_plus(core_kw)
    if any(w in lower for w in ["grocery", "blinkit", "zepto", "instamart", "10-minute", "10 min", "quick"]):
        return ("vertical_qcommerce", "Blinkit Quick-Commerce Scraper", "https://api.scrapingdog.com/blinkit/search", {"query": core_kw, "pincode": "302018"})
    if any(w in lower for w in ["fashion", "clothing", "kurta", "ethnic", "apparel", "myntra", "shoes"]):
        return ("vertical_flipkart", "Flipkart E-Commerce Scraper", "https://api.scrapingdog.com/flipkart/search", {"url": f"https://www.flipkart.com/search?q={encoded}"})
    if any(w in lower for w in ["ecommerce", "e-commerce", "amazon", "product", "d2c", "store", "shop"]):
        return ("vertical_amazon", "Amazon India E-Commerce Scraper", "https://api.scrapingdog.com/amazon/search", {"query": core_kw, "domain": "in", "country": "in", "page": "1"})
    if any(w in lower for w in ["mobile app", "android", "ios", "fitness", "tracker", "app"]):
        return ("vertical_play", "Google Play App Saturation", "https://api.scrapingdog.com/google_play", {"store": "apps", "query": core_kw, "country": "in", "language": "en"})
    return ("vertical_jobs", "LinkedIn Jobs Demand Proxy (/jobs)", "https://api.scrapingdog.com/jobs", {"field": core_kw, "geoid": "102713980", "page": 1})


def _wrap_result(key: str, res: dict[str, Any]) -> dict[str, Any]:
    return {
        "key": key,
        "source": res.get("source", key),
        "status": 200 if res.get("data") else 0,
        "cached": bool(res.get("cached")),
        "data": res.get("data") or {},
    }


async def _gather_with_budget(
    named_coros: list[tuple[str, Any]], budget_s: float
) -> dict[str, Any]:
    """Run all coroutines in parallel with an overall wall-clock budget so one slow endpoint never stalls Phase 1."""
    tasks = {name: asyncio.create_task(coro) for name, coro in named_coros}
    await asyncio.wait(tasks.values(), timeout=budget_s)
    results: dict[str, Any] = {}
    for name, task in tasks.items():
        if task.done() and not task.cancelled():
            try:
                results[name] = task.result()
            except Exception:
                results[name] = None
        else:
            task.cancel()
            results[name] = None
    return results


async def run_smart_phase1_scrapes(idea_text: str, include_trends_suite: bool = False) -> dict[str, Any]:
    """
    Time-bounded parallel Indian Govt/State, News, YouTube, LinkedIn Jobs, Maps & Vertical intelligence.
    Hard capped at ~4.8s (chat) and ~6.0s (finalize) wall clock while collecting every fast endpoint.
    """
    short_topic = " ".join(idea_text.split()[:6]) or "startup india"
    core_kw = _extract_core_keywords(idea_text)
    v_key, v_name, v_url, v_params = _select_ecommerce_or_vertical(idea_text, core_kw)

    coros: list[tuple[str, Any]] = [
        ("serp_main", fetch_cached_endpoint(
            "Google Search SERP (Competitors & Commercial Intent)",
            "https://api.scrapingdog.com/google",
            {"query": f"{short_topic} pricing software competitors alternative India", "country": "in", "advance_search": "true", "domain": "google.com", "language": "en", "results": 8},
            timeout_s=4.5,
        )),
        ("google_news", fetch_google_news_india(core_kw)),
        ("linkedin_jobs", fetch_linkedin_jobs_india(core_kw)),
    ]

    if not include_trends_suite:
        coros.append(("gov_bundle", fetch_govt_and_state_bundle(core_kw, include_scrape=False)))
        if v_key != "vertical_jobs":
            coros.append(("vertical", fetch_cached_endpoint(v_name, v_url, v_params, timeout_s=3.5)))
        done = await _gather_with_budget(coros, budget_s=3.8)
    else:
        coros.extend([
            ("gov_bundle", fetch_govt_and_state_bundle(core_kw, include_scrape=True)),
            ("yt_bundle", fetch_youtube_startup_insights(core_kw)),
            ("maps_bundle", fetch_maps_reviews_and_incubators(core_kw)),
            ("vertical", fetch_cached_endpoint(v_name, v_url, v_params, timeout_s=4.2)),
        ])
        done = await _gather_with_budget(coros, budget_s=4.5)

    wrapped: list[dict[str, Any]] = []
    raw_items: list[dict[str, Any]] = []

    for simple_key in ("serp_main", "google_news", "linkedin_jobs"):
        res = done.get(simple_key)
        if res:
            wrapped.append(_wrap_result(simple_key, res))
            raw_items.append(res)

    gov_bundle = done.get("gov_bundle")
    if isinstance(gov_bundle, dict):
        for sub, wkey in (("central", "govt_central"), ("state", "govt_state"), ("scraped_gov", "universal_gov_scrape")):
            if gov_bundle.get(sub):
                wrapped.append(_wrap_result(wkey, gov_bundle[sub]))
                raw_items.append(gov_bundle[sub])

    yt_bundle = done.get("yt_bundle")
    if isinstance(yt_bundle, dict):
        if yt_bundle.get("search"):
            wrapped.append(_wrap_result("youtube_search", yt_bundle["search"]))
            raw_items.append(yt_bundle["search"])
        if yt_bundle.get("detail"):
            wrapped.append(_wrap_result("youtube_video", yt_bundle["detail"]))
            raw_items.append(yt_bundle["detail"])

    maps_bundle = done.get("maps_bundle")
    if isinstance(maps_bundle, dict):
        for sub, wkey in (("businesses", "maps_business"), ("incubators", "maps_incubators")):
            if maps_bundle.get(sub):
                wrapped.append(_wrap_result(wkey, maps_bundle[sub]))
                raw_items.append(maps_bundle[sub])

    vert_res = done.get("vertical")
    if vert_res:
        wrapped.append(_wrap_result(v_key, vert_res))
        raw_items.append(vert_res)

    return {
        "mode": "live",
        "apisTriggered": [r["source"] for r in wrapped],
        "creditsSpent": sum(int(i.get("creditsSpent", 0)) for i in raw_items),
        "creditsSaved": sum(int(i.get("creditsSaved", 0)) for i in raw_items),
        "results": wrapped,
    }


async def scrape_specific_competitor_url(url: str) -> dict[str, Any]:
    res = await fetch_cached_endpoint(
        "Universal Data Scraper (/scrape)",
        "https://api.scrapingdog.com/scrape",
        {"url": url, "dynamic": "false", "formats": "summary"},
        timeout_s=6.0,
    )
    data = res.get("data") or {}
    if data.get("summary_text") or data.get("summary"):
        return {"summary": str(data.get("summary_text") or data.get("summary"))[:4000]}
    return {"summary": str(data)[:3500]} if data else {"error": "Unable to scrape target URL"}
