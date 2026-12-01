import asyncio
import json
import re
from typing import Any
from urllib.parse import quote_plus
from .govt_research import fetch_cached_endpoint
from .llm_advisor import _call_gemini, _call_groq
from .phase2_intel import fetch_patent_details_intel, fetch_maps_names_and_incubators, filter_non_patented_names


def _resolve_country_code(region: str) -> str:
    r = region.lower()
    if any(k in r for k in ("india", "jaipur", "bengaluru", "mumbai", "delhi", "hyderabad", "chennai", "rajasthan", "maharashtra", "karnataka", "gujarat")):
        return "in"
    for key, code in (("united kingdom", "uk"), ("uk", "uk"), ("singapore", "sg"), ("uae", "ae"), ("dubai", "ae"), ("germany", "de"), ("canada", "ca"), ("australia", "au")):
        if key in r:
            return code
    return "us"


async def _scrape_phase2_signals(
    idea_text: str, region: str, theme: str, audience: str, keywords: str = ""
) -> dict[str, Any]:
    """
    Combines Google SERP (naming/legal rules), Google Patent Details API (/google_patents/details),
    and Google Maps API (/google_maps) for similar business names & nearby best-fit incubators.
    """
    short_kw = " ".join(idea_text.split()[:4]) or "startup"
    country_code = _resolve_country_code(region)

    serp_name_task = fetch_cached_endpoint(
        f"Google SERP Name Collision Scan ({region})",
        "https://api.scrapingdog.com/google",
        {"query": f"{short_kw} startup brand names {theme} {region}", "country": country_code, "advance_search": "true", "domain": "google.com", "language": "en", "results": 6},
        timeout_s=5.0,
    )
    serp_legal_task = fetch_cached_endpoint(
        f"Google SERP Incorporation & Legal Rules ({region})",
        "https://api.scrapingdog.com/google",
        {"query": f"startup company registration legal documents required {region} incorporation fees", "country": country_code, "advance_search": "true", "domain": "google.com", "language": "en", "results": 5},
        timeout_s=5.0,
    )
    patent_task = fetch_patent_details_intel(idea_text)
    maps_task = fetch_maps_names_and_incubators(idea_text, region, keywords, country_code)

    serp_name, serp_legal, (patents, patent_raw), (similar_names, incubators, maps_raw) = await asyncio.gather(
        serp_name_task, serp_legal_task, patent_task, maps_task
    )

    snippets: list[str] = []
    for res in (serp_name, serp_legal):
        for item in ((res.get("data") or {}).get("organic_results") or [])[:3]:
            snippets.append(f"[{res.get('source')}] {item.get('title', '')}: {item.get('snippet', '')[:110]}")
    for pat in patents[:2]:
        snippets.append(f"[Google Patent Details {pat['publicationNumber']}] {pat['title']} ({pat['assignee']}) — Keywords: {pat['priorArtKeywords']}")
    for m in similar_names[:3]:
        snippets.append(f"[Google Maps Similar Business] {m['name']} ({m['category']}, {m['address']})")
    for inc in incubators[:2]:
        snippets.append(f"[Google Maps Nearby Incubator] {inc['name']} ({inc['address']})")

    all_raw = [serp_name, serp_legal, *patent_raw, *maps_raw]
    return {
        "apisTriggered": [r.get("source", "Scrapingdog") for r in all_raw if r],
        "creditsSpent": sum(int(r.get("creditsSpent", 0)) for r in all_raw if r),
        "creditsSaved": sum(int(r.get("creditsSaved", 0)) for r in all_raw if r),
        "snippets": snippets,
        "patentInsights": patents,
        "mapsSimilarNames": similar_names,
        "recommendedIncubators": incubators,
    }


def _fallback_phase2(idea_text: str, theme: str, region: str, audience: str, domain_pref: str) -> dict[str, Any]:
    names = [
        {"id": "nm-1", "name": "NeevFlow", "tagline": f"Built for {audience} in {region}", "meaning": f"Blends {theme} clarity with effortless execution.", "safetyScore": 91, "collisionRisk": "Low", "primaryDomain": f"neevflow{domain_pref}", "domainStatus": "Likely Available", "verificationUrl": f"https://www.google.com/search?q={quote_plus('neevflow ' + region)}"},
        {"id": "nm-2", "name": "Karmik", "tagline": "Actionable workflows, zero friction", "meaning": "Rooted in purposeful execution tailored for regional trust.", "safetyScore": 86, "collisionRisk": "Low", "primaryDomain": f"getkarmik{domain_pref}", "domainStatus": "Likely Available", "verificationUrl": f"https://www.google.com/search?q={quote_plus('karmik startup')}"},
        {"id": "nm-3", "name": "SetuHQ", "tagline": f"Bridging {audience} bottlenecks", "meaning": "'Setu' (bridge) conveys instant B2B reliability.", "safetyScore": 82, "collisionRisk": "Medium", "primaryDomain": f"setuhq{domain_pref}", "domainStatus": "Check Trademark", "verificationUrl": f"https://www.google.com/search?q={quote_plus('setuhq ' + region)}"},
        {"id": "nm-4", "name": "Pramanik", "tagline": "Verified intelligence on every step", "meaning": "Means authentic & verifiable — aligns with hard truth positioning.", "safetyScore": 89, "collisionRisk": "Low", "primaryDomain": f"pramanik{domain_pref}", "domainStatus": "Likely Available", "verificationUrl": f"https://www.google.com/search?q={quote_plus('pramanik startup')}"},
    ]
    is_india = "india" in region.lower() or "jaipur" in region.lower()
    entity_rec = "Private Limited (MCA + DPIIT Startup India)" if is_india else "Delaware C-Corp (83b + EIN)"
    docs = [
        {
            "id": "doc-incorp",
            "title": f"{entity_rec} Registration Blueprint",
            "docType": "Incorporation Checklist",
            "jurisdiction": region,
            "summary": f"Step-by-step registration checklist & statutory fee schedule for {audience} in {region}.",
            "clauses": [
                "1. Reserve unique entity name via RUN / SPICe+ (India MCA) or Division of Corporations.",
                f"2. Core Business Object tailored to: {idea_text[:120]}.",
                "3. File DPIIT Startup India recognition for 3-year tax holiday & faster IP filing (if India)." if is_india else "3. File Section 83(b) election within strictly 30 days of founder share issuance.",
                "4. Open dedicated zero-balance startup current account & GST/PAN compliance.",
            ],
        },
        {
            "id": "doc-cofounder",
            "title": "Co-Founder Equity & 4-Year Vesting Agreement",
            "docType": "Founders Agreement",
            "jurisdiction": region,
            "summary": "Protects the startup if a co-founder exits early with a 1-year cliff and 48-month vesting.",
            "clauses": [
                "1. Equity Split & Vesting: 4-year monthly vesting schedule with strict 12-month initial cliff.",
                "2. IP Assignment: All prior source code, brand assets, and customer lists belong solely to Company.",
                "3. Good Leaver / Bad Leaver Buyback: Unvested shares automatically revert at par value.",
            ],
        },
        {
            "id": "doc-nda",
            "title": "Mutual Non-Disclosure Agreement (Bilateral MNDA)",
            "docType": "Commercial Confidentiality",
            "jurisdiction": region,
            "summary": "Safe bilateral NDA for enterprise pilot demos, vendor onboarding, and early hires.",
            "clauses": [
                "1. Confidential Scope: Covers proprietary pricing, scraped data pipelines, and customer lists.",
                "2. Survival Term: Confidentiality obligations remain enforceable for 24 months post-termination.",
                "3. Standard Carve-Outs: Excludes publicly available data or independently developed tech.",
            ],
        },
        {
            "id": "doc-privacy",
            "title": "DPDP Act / GDPR Compliant Terms & Privacy Policy",
            "docType": "Product Compliance",
            "jurisdiction": region,
            "summary": "Launch-ready data consent notice compliant with India DPDP Act 2023 & global standards.",
            "clauses": [
                "1. Minimal Data Collection: Collects only explicit user-submitted fields with revocable consent.",
                "2. Data Grievance Officer & Deletion SLA: 72-hour automated account & vector purge upon request.",
            ],
        },
    ]
    return {"names": names, "recommendedEntity": entity_rec, "documents": docs}


async def generate_phase2_pack(
    idea_text: str,
    theme: str,
    region: str,
    audience: str,
    domain_pref: str,
    keywords: str,
    custom_request: str = "",
) -> dict[str, Any]:
    scrape_info = await _scrape_phase2_signals(idea_text, region, theme, audience, keywords)
    fallback = _fallback_phase2(idea_text, theme, region, audience, domain_pref)

    prompt = f"""You are NEEV Phase 2 Brand, Patent IP & Legal Architect.
Founder Idea & Description: {idea_text}
Requested Theme: {theme}
Target Region: {region}
Target Audience: {audience}
Preferred Domain TLD: {domain_pref}
Extra Keywords: {keywords or 'None'}
Specific Founder Instruction / Generate More Request: {custom_request or 'None'}
Live Patent Details, Google Maps Similar Business Names & Incubator Evidence (DO NOT suggest any patented names, assignee names, or Maps businesses below):
{chr(10).join(scrape_info['snippets'][:10])}

Return STRICT JSON matching this exact schema:
{{
  "recommendedEntity": "<best legal structure for {region}, e.g. India Private Limited + DPIIT or Delaware C-Corp>",
  "names": [
    {{
      "id": "nm-1",
      "name": "<distinctive coined startup name NOT in any patent or trademark database>",
      "tagline": "<crisp 5-7 word tagline for {audience}>",
      "meaning": "<1 sentence why it resonates in {region}>",
      "safetyScore": <int 75-96>,
      "collisionRisk": "Low",
      "primaryDomain": "<lowercase_name>{domain_pref}",
      "domainStatus": "Likely Available",
      "verificationUrl": "https://www.google.com/search?q=<name>"
    }}
  ],
  "documents": [
    {{
      "id": "doc-1",
      "title": "<document title tailored to {region}>",
      "docType": "<Incorporation Checklist | Founders Agreement | Commercial NDA | Privacy Compliance>",
      "jurisdiction": "{region}",
      "summary": "<1 sentence>",
      "clauses": ["<clause 1>", "<clause 2>", "<clause 3>"]
    }}
  ]
}}
Generate 7 unique coined brand names (avoiding generic real words and patented terms) and 4 legal documents tailored specifically to '{idea_text}' in '{region}'."""

    raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)
    if not raw:
        raw = await _call_groq([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)

    result = fallback
    if raw:
        try:
            match = re.search(r"\{.*\}", raw, flags=re.DOTALL)
            parsed = json.loads(match.group(0) if match else raw.strip())
            if isinstance(parsed.get("names"), list) and len(parsed["names"]) >= 3:
                for idx, n in enumerate(parsed["names"]):
                    n.setdefault("id", f"nm-{idx+1}")
                    n["verificationUrl"] = f"https://www.google.com/search?q={quote_plus(str(n.get('name', '')) + ' ' + region)}"
                result["names"] = parsed["names"]
            if isinstance(parsed.get("documents"), list) and parsed["documents"]:
                result["documents"] = parsed["documents"]
            if parsed.get("recommendedEntity"):
                result["recommendedEntity"] = parsed["recommendedEntity"]
        except Exception:
            pass

    clear_names, blocked_names, pat_screen_raw = await filter_non_patented_names(result["names"])
    final_names = clear_names[:5] if clear_names else result["names"][:4]
    all_apis = scrape_info["apisTriggered"] + [r.get("source", "Patent Name Screen") for r in pat_screen_raw]
    extra_spent = sum(int(r.get("creditsSpent", 0)) for r in pat_screen_raw)
    extra_saved = sum(int(r.get("creditsSaved", 0)) for r in pat_screen_raw)

    return {
        "recommendedEntity": result["recommendedEntity"],
        "names": final_names,
        "documents": result["documents"],
        "patentInsights": scrape_info.get("patentInsights", []),
        "patentBlockedNames": blocked_names,
        "mapsSimilarNames": scrape_info.get("mapsSimilarNames", []),
        "recommendedIncubators": scrape_info.get("recommendedIncubators", []),
        "scrapingTelemetry": {
            "apisTriggered": all_apis,
            "creditsSpent": scrape_info["creditsSpent"] + extra_spent,
            "creditsSaved": scrape_info["creditsSaved"] + extra_saved,
        },
    }
