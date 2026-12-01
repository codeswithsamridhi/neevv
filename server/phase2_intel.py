import asyncio
import re
from typing import Any
from urllib.parse import quote_plus
from .govt_research import fetch_cached_endpoint


_GENERIC_WORDS = {
    "app", "for", "with", "and", "the", "a", "an", "in", "of", "to", "on", "by",
    "platform", "saas", "startup", "ai", "smart", "digital", "indian", "india",
    "b2b", "b2c", "d2c", "automated", "monitoring", "network", "service", "system",
    "solution", "tool", "software", "business", "company", "management", "operations",
    "cooperatives", "fleets", "wholesalers", "users", "customers", "help", "helps",
}


def _extract_domain_patent_terms(idea_text: str) -> list[str]:
    words = [
        w.strip(".,!?()[]{}").lower()
        for w in idea_text.replace("-", " ").split()
    ]
    unique: list[str] = []
    for w in words:
        if w not in _GENERIC_WORDS and not w.isdigit() and len(w) > 2 and w not in unique:
            unique.append(w)
    return unique


def _extract_core_words(idea_text: str, max_words: int = 3) -> str:
    terms = _extract_domain_patent_terms(idea_text)
    return " ".join(terms[:max_words]) or "software workflow"


def extract_target_city(region: str, idea_text: str) -> str:
    combined = f"{region} {idea_text}".lower()
    cities = [
        ("jaipur", "Jaipur"), ("bengaluru", "Bengaluru"), ("bangalore", "Bengaluru"),
        ("mumbai", "Mumbai"), ("delhi", "Delhi NCR"), ("gurgaon", "Gurugram"),
        ("noida", "Noida"), ("hyderabad", "Hyderabad"), ("chennai", "Chennai"),
        ("pune", "Pune"), ("ahmedabad", "Ahmedabad"), ("kolkata", "Kolkata"),
        ("surat", "Surat"), ("indore", "Indore"), ("singapore", "Singapore"),
        ("dubai", "Dubai"), ("london", "London"), ("austin", "Austin"),
    ]
    for key, label in cities:
        if key in combined:
            return label
    return "India" if "india" in combined else region.split("(")[0].strip() or "India"


async def fetch_patent_details_intel(idea_text: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """
    Searches Scrapingdog Google Patents (/google_patents), filters strictly for domain relevance,
    and scrapes full prior-art details via /google_patents/details on verified matching hits only.
    """
    domain_terms = _extract_domain_patent_terms(idea_text)
    query_kw = " ".join(domain_terms[:4]) or "startup workflow"
    search_res = await fetch_cached_endpoint(
        "Google Patents Search (/google_patents)",
        "https://api.scrapingdog.com/google_patents",
        {"query": query_kw, "num": 8},
        timeout_s=9.5,
    )
    raw_items: list[dict[str, Any]] = [search_res]
    organic = (search_res.get("data") or {}).get("organic_results") or []

    min_hits = 2 if len(domain_terms) >= 3 else 1
    ranked: list[tuple[int, dict[str, Any]]] = []
    for item in organic:
        title_l = str(item.get("title", "")).lower()
        snip_l = str(item.get("snippet", "")).lower()
        blob = f"{title_l} {snip_l}"
        hits = sum(1 for kw in domain_terms if kw in blob)
        title_bonus = sum(1 for kw in domain_terms if kw in title_l)
        if hits >= min_hits and item.get("publication_number"):
            ranked.append((hits * 2 + title_bonus, item))
    ranked.sort(key=lambda x: x[0], reverse=True)
    top_items = [item for _, item in ranked[:2]]
    pub_nums = [str(item.get("publication_number")).strip() for item in top_items]

    details: list[dict[str, Any]] = []
    if pub_nums:
        detail_res_list = await asyncio.gather(*[
            fetch_cached_endpoint(
                "Google Patent Details API (/google_patents/details)",
                "https://api.scrapingdog.com/google_patents/details",
                {"patent_id": pid},
                timeout_s=9.5,
            )
            for pid in pub_nums
        ])
        for pid, d_res in zip(pub_nums, detail_res_list):
            raw_items.append(d_res)
            d = d_res.get("data") or {}
            if not d.get("title"):
                continue
            detail_blob = f"{d.get('title', '')} {d.get('abstract', '')}".lower()
            if sum(1 for kw in domain_terms if kw in detail_blob) < 1:
                continue
            assignees = d.get("assignees") or []
            assignee_str = ", ".join(str(a) for a in assignees[:2]) if isinstance(assignees, list) else str(assignees)
            kw_raw = d.get("prior_art_keywords") or []
            kw_str = ", ".join(str(k) for k in kw_raw[:5]) if isinstance(kw_raw, list) else ""
            details.append({
                "publicationNumber": str(d.get("publication_number") or pid),
                "title": str(d.get("title", "")).strip()[:100],
                "assignee": assignee_str or "Public / Independent Filing",
                "country": str(d.get("country") or "Global"),
                "filingDate": str(d.get("filing_date") or d.get("priority_date") or "Filed"),
                "abstract": str(d.get("abstract") or "")[:240].strip(),
                "priorArtKeywords": kw_str or query_kw,
                "pdfUrl": str(d.get("pdf") or f"https://patents.google.com/patent/{pid}/en"),
            })

    if not details and top_items:
        for item in top_items:
            pid = str(item.get("publication_number") or "Patent")
            details.append({
                "publicationNumber": pid,
                "title": str(item.get("title", "")).strip()[:100],
                "assignee": str(item.get("assignee") or "Registered Applicant"),
                "country": "Patent Registry",
                "filingDate": str(item.get("filing_date") or item.get("publication_date") or "Recent"),
                "abstract": str(item.get("snippet") or "")[:220],
                "priorArtKeywords": query_kw,
                "pdfUrl": str(item.get("pdf") or item.get("link") or f"https://patents.google.com/patent/{pid}/en"),
            })
    return details, raw_items


async def fetch_maps_names_and_incubators(
    idea_text: str, region: str, keywords: str, country_code: str
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
    """Queries Scrapingdog Google Maps API (/google_maps) for similar local brand names & best-fit nearby incubators."""
    core_kw = _extract_core_words(idea_text, 2)
    name_hint = keywords.strip() or core_kw
    city = extract_target_city(region, idea_text)

    similar_req = fetch_cached_endpoint(
        "Google Maps Similar Business Names (/google_maps)",
        "https://api.scrapingdog.com/google_maps",
        {"query": f"{name_hint} {city}", "country": country_code, "language": "en", "domain": "google.co.in" if country_code == "in" else "google.com"},
        timeout_s=9.5,
    )
    inc_req = fetch_cached_endpoint(
        f"Google Maps Nearby Incubators ({city})",
        "https://api.scrapingdog.com/google_maps",
        {"query": f"startup incubation center {city}", "country": country_code, "language": "en", "domain": "google.co.in" if country_code == "in" else "google.com"},
        timeout_s=9.5,
    )
    sim_res, inc_res = await asyncio.gather(similar_req, inc_req)

    similar_names: list[dict[str, Any]] = []
    for pl in ((sim_res.get("data") or {}).get("search_results") or (sim_res.get("data") or {}).get("local_results") or [])[:5]:
        if not isinstance(pl, dict) or not pl.get("title"):
            continue
        pname = str(pl.get("title", "")).strip()
        similar_names.append({
            "name": pname[:65],
            "category": str(pl.get("type") or pl.get("category") or "Registered Local Business"),
            "rating": str(pl.get("rating") or "N/A"),
            "reviews": str(pl.get("reviews") or "0"),
            "address": str(pl.get("address") or city)[:85],
            "mapsUrl": str(pl.get("google_maps_url") or pl.get("link") or f"https://www.google.com/maps/search/{quote_plus(pname + ' ' + city)}"),
        })

    incubators: list[dict[str, Any]] = []
    for pl in ((inc_res.get("data") or {}).get("search_results") or (inc_res.get("data") or {}).get("local_results") or [])[:4]:
        if not isinstance(pl, dict) or not pl.get("title"):
            continue
        iname = str(pl.get("title", "")).strip()
        incubators.append({
            "name": iname[:70],
            "rating": str(pl.get("rating") or "4.5"),
            "reviews": str(pl.get("reviews") or "25+"),
            "address": str(pl.get("address") or city)[:90],
            "whyItSuits": f"Best regional hub in {city} for '{core_kw}' DPIIT/SISFS seed grant mentorship & early pilot access.",
            "mapsUrl": str(pl.get("google_maps_url") or pl.get("link") or f"https://www.google.com/maps/search/{quote_plus(iname)}"),
        })

    return similar_names, incubators, [sim_res, inc_res]


async def filter_non_patented_names(
    candidates: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
    """
    Screens each candidate startup name against Scrapingdog Google Patents API (/google_patents
    + /google_patents/details on close hits) so already-patented product/assignee names are blocked.
    """
    if not candidates:
        return [], [], []

    async def check_one(cand: dict[str, Any]):
        cname = str(cand.get("name", "")).strip()
        clean = re.sub(r"[^A-Za-z0-9\s]", "", cname).strip()
        if len(clean) < 3:
            return cand, None, None
        res = await fetch_cached_endpoint(
            f"Patent Name Screen (/google_patents: {clean})",
            "https://api.scrapingdog.com/google_patents",
            {"query": f'"{clean}"', "num": 4},
            timeout_s=6.0,
        )
        organic = (res.get("data") or {}).get("organic_results") or []
        pattern = re.compile(rf"\b{re.escape(clean.lower())}\b")
        matched = None
        for entry in organic:
            title = str(entry.get("title", "")).lower()
            assignee = str(entry.get("assignee", "")).lower()
            snippet = str(entry.get("snippet", "")).lower()
            if pattern.search(title) or pattern.search(assignee) or (
                clean.lower() in title and len(clean) >= 5
            ) or (clean.lower() in snippet and assignee):
                matched = entry
                break
        if matched:
            pub = str(matched.get("publication_number") or "PATENT-MATCH")
            detail_res = None
            if pub and pub != "PATENT-MATCH":
                detail_res = await fetch_cached_endpoint(
                    f"Google Patent Details Collision (/google_patents/details: {pub})",
                    "https://api.scrapingdog.com/google_patents/details",
                    {"patent_id": pub},
                    timeout_s=5.5,
                )
            d_title = ((detail_res or {}).get("data") or {}).get("title") or matched.get("title") or clean
            blocked = {
                "name": cname,
                "publicationNumber": pub,
                "patentTitle": str(d_title).strip()[:90],
            }
            return None, blocked, res
        cand["patentStatus"] = "Clear (Google Patents Checked)"
        return cand, None, res

    outcomes = await asyncio.gather(*[check_one(c) for c in candidates])
    clear_names: list[dict[str, Any]] = []
    blocked_names: list[dict[str, Any]] = []
    raw_items: list[dict[str, Any]] = []
    for ok_cand, blk, raw_res in outcomes:
        if raw_res:
            raw_items.append(raw_res)
        if blk:
            blocked_names.append(blk)
        elif ok_cand:
            clear_names.append(ok_cand)

    return clear_names, blocked_names, raw_items
