import asyncio
import json
import re
from typing import Any
import httpx
from .config import SCRAPINGDOG_API_KEY, DATA_MODE
from .database import get_cached_scrape, set_cached_scrape, log_credit_event
from .llm_advisor import _call_gemini, _call_groq


async def _scrape_brand_launch_signals(idea_text: str, brand_name: str, audience: str) -> dict[str, Any]:
    short_kw = " ".join(idea_text.split()[:4]) or "startup"
    route = {
        "key": "launch_serp",
        "name": "Google SERP Product Hunt & Brand Positioning Scan",
        "url": "https://api.scrapingdog.com/google",
        "params": {
            "query": f"site:producthunt.com OR brand positioning {short_kw} launch tagline",
            "country": "in",
            "advance_search": "true",
            "domain": "google.com",
            "language": "en",
            "results": 6,
        },
    }

    if not SCRAPINGDOG_API_KEY or DATA_MODE != "live":
        return {"apisTriggered": [route["name"]], "creditsSpent": 0, "creditsSaved": 1, "snippets": []}

    cache_key = f"p3:launch:{brand_name}:{short_kw}".lower()
    cached = get_cached_scrape(cache_key)
    snippets: list[str] = []
    if cached is not None:
        log_credit_event(route["name"], brand_name, 0, True, 200)
        for item in (cached.get("organic_results") or [])[:4]:
            snippets.append(f"{item.get('title', '')}: {item.get('snippet', '')[:120]}")
        return {"apisTriggered": [route["name"]], "creditsSpent": 0, "creditsSaved": 1, "snippets": snippets}

    credits_spent = 0
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            resp = await client.get(route["url"], params={**route["params"], "api_key": SCRAPINGDOG_API_KEY})
            if resp.status_code == 200:
                data = resp.json()
                set_cached_scrape(cache_key, route["url"], route["params"], data)
                credits_spent = 1
                log_credit_event(route["name"], brand_name, 1, False, 200)
                for item in (data.get("organic_results") or [])[:4]:
                    snippets.append(f"{item.get('title', '')}: {item.get('snippet', '')[:120]}")
            else:
                log_credit_event(route["name"], brand_name, 0, False, resp.status_code)
        except Exception:
            log_credit_event(route["name"], brand_name, 0, False, 0)

    return {"apisTriggered": [route["name"]], "creditsSpent": credits_spent, "creditsSaved": 0, "snippets": snippets}


def _fallback_phase3(
    brand_name: str,
    idea_text: str,
    tone: str,
    primary_color: str = "#53162D",
    accent_color: str = "#B84A24",
    color_theme_name: str = "Custom Brand Theme",
) -> dict[str, Any]:
    display_brand = brand_name or "NeevVenture"
    p_hex = primary_color if re.match(r"^#[0-9A-Fa-f]{6}$", primary_color or "") else "#53162D"
    a_hex = accent_color if re.match(r"^#[0-9A-Fa-f]{6}$", accent_color or "") else "#B84A24"
    return {
        "brandName": display_brand,
        "heroHeadline": f"{display_brand}: Built on Hard Market Truth",
        "taglines": [
            {"style": tone, "text": f"{display_brand} — Zero fluff, verified execution."},
            {"style": "Outcome-Driven", "text": f"Solve { ' '.join(idea_text.split()[:4]) } 5x faster."},
            {"style": "Challenger", "text": "Stop guessing. Ship what buyers already pay for."},
        ],
        "palette": [
            {"name": f"{color_theme_name} Primary", "hex": p_hex, "role": "Primary Action & Brand Anchor"},
            {"name": "Secondary Accent", "hex": a_hex, "role": "Highlights, CTAs & Badges"},
            {"name": "Soft Neutral Canvas", "hex": "#F8FAFC" if p_hex != "#53162D" else "#F6F1E9", "role": "Clean Canvas Background"},
            {"name": "Deep Contrast Ink", "hex": "#18181B", "role": "High-Contrast Typography"},
        ],
        "fontPairing": {"heading": "Fraunces Bold", "body": "Plus Jakarta Sans", "mono": "JetBrains Mono"},
        "launchChecklist": [
            {"id": "lc-1", "day": "Phase 1: Foundation & Setup", "task": "Deploy landing page with clear positioning, pricing proof & waitlist/UPI pre-order", "channel": "Foundation", "done": False},
            {"id": "lc-2", "day": "Phase 2: Pilot Validation", "task": "Recruit 10 paid design partners via direct founder outreach & feedback loops", "channel": "Validation", "done": False},
            {"id": "lc-3", "day": "Phase 3: Growth & Conversion", "task": "Publish product demo walkthrough, SEO FAQ pages & automated onboarding", "channel": "Growth", "done": False},
            {"id": "lc-4", "day": "Phase 4: Scale & Partnerships", "task": "Launch partner/CA channel referrals & multi-channel social campaigns", "channel": "Scale", "done": False},
        ],
    }


async def generate_phase3_pack(
    brand_name: str,
    idea_text: str,
    audience: str,
    tone: str,
    brand_description: str = "",
    tagline_language: str = "English",
    primary_color: str = "#53162D",
    accent_color: str = "#B84A24",
    color_theme_name: str = "Custom Brand Theme",
) -> dict[str, Any]:
    scrape_info = await _scrape_brand_launch_signals(idea_text, brand_name, audience)
    p_hex = primary_color if re.match(r"^#[0-9A-Fa-f]{6}$", primary_color or "") else "#53162D"
    a_hex = accent_color if re.match(r"^#[0-9A-Fa-f]{6}$", accent_color or "") else "#B84A24"
    fallback = _fallback_phase3(brand_name, idea_text, tone, p_hex, a_hex, color_theme_name)
    lang = tagline_language.strip() or "English"
    lang_note = (
        f"Write 'heroHeadline' and all 'taglines[].text' natively in {lang} (using natural idiomatic {lang} script/phrasing, plus a short English meaning in 'meaning' if non-English)."
        if lang.lower() != "english"
        else "Write crisp modern English copy."
    )

    prompt = f"""You are NEEV Phase 3 Brand & Launch Director.
Locked Brand Name: {brand_name or 'NeevVenture'}
Startup Idea: {idea_text}
Founder Brand Description / Uploaded Brief: {brand_description or 'None provided'}
Target Audience: {audience}
Desired Tone: {tone}
Chosen Color Theme: {color_theme_name} (Primary Color: {p_hex}, Accent Color: {a_hex})
Requested Tagline Language: {lang}
Language Rule: {lang_note}
Live Market Benchmarks:
{chr(10).join(scrape_info['snippets'][:4])}

Return STRICT JSON matching this schema:
{{
  "heroHeadline": "<bold conversion headline in {lang}>",
  "taglines": [
    {{"style": "{tone}", "text": "<crisp 5-8 word tagline in {lang}>", "meaning": "<short English meaning>"}},
    {{"style": "Pain-Focused", "text": "<direct tagline naming buyer pain in {lang}>", "meaning": "<short English meaning>"}},
    {{"style": "Authority", "text": "<blunt trust-building tagline in {lang}>", "meaning": "<short English meaning>"}}
  ],
  "palette": [
    {{"name": "<Primary Name>", "hex": "{p_hex}", "role": "Primary Brand Color"}},
    {{"name": "<Accent Name>", "hex": "{a_hex}", "role": "Secondary Highlight Color"}},
    {{"name": "<Harmonious Surface>", "hex": "<harmonious light hex matching {p_hex}>", "role": "Canvas Surface"}},
    {{"name": "<Contrast Typography>", "hex": "<harmonious dark hex>", "role": "Body & Headings Ink"}}
  ],
  "launchChecklist": [
    {{"id": "lc-1", "day": "Phase 1: Foundation", "task": "<action>", "channel": "Setup", "done": false}},
    {{"id": "lc-2", "day": "Phase 2: Pilot Validation", "task": "<action>", "channel": "Pilots", "done": false}},
    {{"id": "lc-3", "day": "Phase 3: Growth Loops", "task": "<action>", "channel": "Conversion", "done": false}},
    {{"id": "lc-4", "day": "Phase 4: Scale", "task": "<action>", "channel": "Expansion", "done": false}}
  ]
}}"""

    raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)
    if not raw:
        raw = await _call_groq([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)

    result = fallback
    result["taglineLanguage"] = lang
    if raw:
        try:
            match = re.search(r"\{.*\}", raw, flags=re.DOTALL)
            parsed = json.loads(match.group(0) if match else raw.strip())
            for k in ("heroHeadline", "taglines", "palette", "launchChecklist"):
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


async def generate_regional_taglines(
    brand_name: str,
    idea_text: str,
    tone: str,
    language: str,
    brand_description: str = "",
) -> dict[str, Any]:
    """Generates brand taglines & hero headline specifically in the chosen regional language."""
    brand = brand_name or "NeevVenture"
    lang = language.strip() or "Hindi"
    fallback_tags = [
        {"style": tone, "text": f"{brand} — Har vyapar ki nayi taqat.", "meaning": f"{brand} — New strength for every business."},
        {"style": "Outcome-Driven", "text": f"{brand}: Samay bachaye, munafa badhaye.", "meaning": "Save time, grow profit."},
        {"style": "Trust", "text": f"{brand} ke saath bharosemand shuruat.", "meaning": f"A trustworthy start with {brand}."},
    ]
    prompt = f"""Write 4 punchy startup taglines and 1 hero headline for '{brand}' ({idea_text}) strictly in {lang}.
Brand Tone: {tone}
Brand Brief: {brand_description or 'Indian market startup'}
Return STRICT JSON:
{{
  "taglineLanguage": "{lang}",
  "heroHeadline": "<bold conversion headline in {lang}>",
  "taglines": [
    {{"style": "{tone}", "text": "<5-8 word tagline in native {lang}>", "meaning": "<short English translation/meaning>"}},
    {{"style": "Emotional Hook", "text": "<native {lang} tagline>", "meaning": "<short English meaning>"}},
    {{"style": "Value-Focused", "text": "<native {lang} tagline>", "meaning": "<short English meaning>"}},
    {{"style": "Short & Punchy", "text": "<native {lang} tagline>", "meaning": "<short English meaning>"}}
  ]
}}"""
    raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)
    if not raw:
        raw = await _call_groq([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)

    out = {"taglineLanguage": lang, "heroHeadline": f"{brand}: {lang}", "taglines": fallback_tags}
    if raw:
        try:
            parsed = json.loads(re.search(r"\{.*\}", raw, flags=re.DOTALL).group(0))
            if parsed.get("heroHeadline"):
                out["heroHeadline"] = str(parsed["heroHeadline"])
            if isinstance(parsed.get("taglines"), list) and parsed["taglines"]:
                out["taglines"] = parsed["taglines"]
        except Exception:
            pass
    return out
