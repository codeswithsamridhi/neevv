import asyncio
import hashlib
from typing import Any, Optional
import httpx
from .config import SCRAPINGDOG_API_KEY, DATA_MODE
from .database import get_cached_scrape, set_cached_scrape, log_credit_event

_SHARED_CLIENT: Optional[httpx.AsyncClient] = None


def get_http_client() -> httpx.AsyncClient:
    """Reuse a single pooled AsyncClient to avoid per-request TLS handshake overhead."""
    global _SHARED_CLIENT
    if _SHARED_CLIENT is None or _SHARED_CLIENT.is_closed:
        _SHARED_CLIENT = httpx.AsyncClient(
            limits=httpx.Limits(max_connections=30, max_keepalive_connections=15),
            timeout=6.0,
        )
    return _SHARED_CLIENT


async def fetch_cached_endpoint(
    label: str,
    url: str,
    params: dict[str, Any],
    timeout_s: float = 5.0,
) -> dict[str, Any]:
    """Unified 72h-cached Scrapingdog fetcher with connection pooling and tight timeout."""
    safe_params = {k: v for k, v in params.items() if k != "api_key"}
    raw_key = f"govv2:{url}:{sorted(safe_params.items())}".encode("utf-8")
    cache_key = hashlib.sha256(raw_key).hexdigest()

    if not SCRAPINGDOG_API_KEY or DATA_MODE != "live":
        return {"source": label, "cached": True, "creditsSpent": 0, "creditsSaved": 1, "data": {}}

    cached = get_cached_scrape(cache_key)
    if cached is not None:
        log_credit_event(label, str(safe_params)[:80], 0, True, 200)
        return {"source": label, "cached": True, "creditsSpent": 0, "creditsSaved": 1, "data": cached}

    client = get_http_client()
    try:
        resp = await client.get(url, params={**params, "api_key": SCRAPINGDOG_API_KEY}, timeout=timeout_s)
        if resp.status_code == 200:
            try:
                payload = resp.json()
            except Exception:
                payload = {"summary_text": resp.text[:4000]}
            wrap = {"items": payload} if isinstance(payload, list) else (payload if isinstance(payload, dict) else {"raw": str(payload)})
            set_cached_scrape(cache_key, url, safe_params, wrap)
            log_credit_event(label, str(safe_params)[:80], 1, False, 200)
            return {"source": label, "cached": False, "creditsSpent": 1, "creditsSaved": 0, "data": wrap}
        log_credit_event(label, str(safe_params)[:80], 0, False, resp.status_code)
        return {"source": label, "cached": False, "creditsSpent": 0, "creditsSaved": 0, "data": {"status": resp.status_code}}
    except Exception as exc:
        log_credit_event(label, str(safe_params)[:80], 0, False, 0)
        return {"source": label, "cached": False, "creditsSpent": 0, "creditsSaved": 0, "data": {"error": str(exc)}}


def _domain_keywords(topic: str, max_words: int = 3) -> str:
    noise = {
        "ai", "assisted", "powered", "smart", "enabled", "based", "digital",
        "saas", "platform", "app", "for", "and", "or", "in", "of", "to",
        "the", "a", "an", "with", "tier", "indian", "india", "b2b", "b2c", "d2c",
    }
    words = [w.strip(".,!?()[]{}") for w in topic.replace("-", " ").split() if w.lower() not in noise and not w.isdigit() and len(w) > 2]
    return " ".join(words[:max_words]) or "startup business"


async def fetch_govt_and_state_bundle(topic: str, include_scrape: bool = True) -> dict[str, Any]:
    """
    Fetches Indian Central Govt (gov.in, DPIIT, PIB, MSME) and State Startup portal signals,
    plus optional bounded /scrape on the top official page.
    """
    clean_kw = _domain_keywords(topic, 3)
    topic_2 = _domain_keywords(topic, 2)
    central_req = fetch_cached_endpoint(
        "Indian Govt & Ministry Portals (SERP)",
        "https://api.scrapingdog.com/google",
        {
            "query": f"site:gov.in {clean_kw} scheme",
            "country": "in",
            "advance_search": "true",
            "domain": "google.com",
            "language": "en",
            "results": 6,
        },
        timeout_s=4.5,
    )
    state_req = fetch_cached_endpoint(
        "Startup India & State Govt Ecosystem (SERP)",
        "https://api.scrapingdog.com/google",
        {
            "query": f"(site:startupindia.gov.in OR site:investindia.gov.in OR site:msme.gov.in) {topic_2}",
            "country": "in",
            "advance_search": "true",
            "domain": "google.com",
            "language": "en",
            "results": 6,
        },
        timeout_s=4.5,
    )
    central_res, state_res = await asyncio.gather(central_req, state_req)

    gov_urls = [
        str(r.get("link", ""))
        for r in (central_res["data"].get("organic_results") or []) + (state_res["data"].get("organic_results") or [])
        if any(dom in str(r.get("link", "")).lower() for dom in (".gov.in", "startupindia.gov.in", "investindia.gov.in", "startuptn.in"))
        and "google.com/url" not in str(r.get("link", "")).lower()
        and not str(r.get("link", "")).lower().endswith(".pdf")
    ]
    scraped_gov = None
    if include_scrape and gov_urls:
        scraped_gov = await fetch_cached_endpoint(
            "Universal Scraper (Indian Govt Portal)",
            "https://api.scrapingdog.com/scrape",
            {"url": gov_urls[0], "dynamic": "false", "formats": "summary"},
            timeout_s=3.5,
        )

    return {
        "central": central_res,
        "state": state_res,
        "scraped_gov": scraped_gov,
        "gov_urls": gov_urls[:4],
    }


async def fetch_youtube_startup_insights(topic: str) -> dict[str, Any]:
    """Searches startup/market YouTube videos and extracts details/comments with strict latency bounds."""
    short_kw = " ".join(topic.split()[:4]) or "startup"
    search_res = await fetch_cached_endpoint(
        "YouTube Startup & Market Videos (/youtube/search)",
        "https://api.scrapingdog.com/youtube/search",
        {"search_query": f"{short_kw} Indian startup market size business analysis"},
        timeout_s=4.5,
    )
    videos = (search_res["data"].get("video_results") or [])[:3]
    video_detail = None
    for v in videos:
        link = str(v.get("link", ""))
        if "v=" in link:
            vid_id = link.split("v=", 1)[1].split("&", 1)[0]
            if vid_id:
                video_detail = await fetch_cached_endpoint(
                    "YouTube Video Comments & Insights (/youtube/video)",
                    "https://api.scrapingdog.com/youtube/video",
                    {"v": vid_id},
                    timeout_s=3.5,
                )
                break
    return {"search": search_res, "videos": videos, "detail": video_detail}


async def fetch_linkedin_jobs_india(topic: str) -> dict[str, Any]:
    """Calls Scrapingdog LinkedIn Jobs API (/jobs) with tight timeout."""
    short_kw = " ".join(topic.split()[:3]) or "software SaaS"
    return await fetch_cached_endpoint(
        "LinkedIn Jobs API (/jobs)",
        "https://api.scrapingdog.com/jobs",
        {"field": short_kw, "geoid": "102713980", "page": 1},
        timeout_s=4.5,
    )


async def fetch_google_news_india(topic: str) -> dict[str, Any]:
    clean_kw = _domain_keywords(topic, 2)
    return await fetch_cached_endpoint(
        "Google News Market Signals (/google_news)",
        "https://api.scrapingdog.com/google_news",
        {"query": f"{clean_kw} India market startup", "country": "in"},
        timeout_s=4.5,
    )


async def fetch_maps_reviews_and_incubators(topic: str) -> dict[str, Any]:
    """Calls Google Maps API (/google_maps) for local business reviews & local incubator center reports."""
    clean_kw = _domain_keywords(topic, 2)
    biz_req = fetch_cached_endpoint(
        "Google Maps Local Business Reviews (/google_maps)",
        "https://api.scrapingdog.com/google_maps",
        {"query": f"{clean_kw} India", "country": "in", "language": "en", "domain": "google.co.in"},
        timeout_s=4.5,
    )
    inc_req = fetch_cached_endpoint(
        "Google Maps Startup Incubator Centers (/google_maps)",
        "https://api.scrapingdog.com/google_maps",
        {"query": "startup incubator center India", "country": "in", "language": "en", "domain": "google.co.in"},
        timeout_s=4.5,
    )
    biz_res, inc_res = await asyncio.gather(biz_req, inc_req)
    return {"businesses": biz_res, "incubators": inc_res}
