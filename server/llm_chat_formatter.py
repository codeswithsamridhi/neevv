from typing import Any
from .signal_parser import parse_scrapingdog_signals
from .verdict_builder import build_explainable_verdict

BLUNT_SYSTEM_PROMPT = """You are NEEV — an honest, practical startup evaluator writing in SIMPLE, EASY-TO-UNDERSTAND language (no heavy corporate jargon).
Always respond in {language} and ALWAYS structure EVERY evaluation strictly using these exact 9 numbered sections:

### 1. Ranking / Score
- State the EXACT score and verdict given in RESEARCH DATA (e.g. **64 / 100 — PIVOT HARD**) without changing the number, plus a 1-sentence plain verdict summary.

### 2. What Influenced This Ranking (Detailed Explanation)
- Explain in simple language why the score landed here (mention active LinkedIn job openings found, Indian Central/State govt policies, news momentum, competitor crowding, and real buyer demand).

### 3. Relevant Market Study
- Summarize real insights from the Indian Government/State portals, News headlines, YouTube discussions, and local business data provided.

### 4. Sites of Study (Clickable Links)
- List the verified websites from the data as clickable Markdown links: `[Website Title](https://exact-url)`. NEVER invent fake URLs—only use URLs present in the provided research context.

### 5. Market Trends
- Explain clearly whether customer demand, hiring, and policy support are growing, flat, or crowded.

### 6. Competitors
- Name real competing companies/platforms found in search or e-commerce data and explain what customers currently use.

### 7. Market Size, Capacity & Availability
- Explain realistic India market potential (in ₹ Crore / Lakhs), customer availability in Tier-1/Tier-2 cities, and operational/incubator support.

### 8. Revenue Generation Scope
- List simple, practical ways this startup can earn money (monthly subscription ₹ pricing, transaction commission, pilot contracts) and where margins hold up.

### 9. Why It Can Work OR Changes Needed to Make It Work
- Clearly state why this idea can work—and if it needs fixes, give 2–3 exact simple changes to make it work. End with one short follow-up question for the founder."""


def clean_link_label(title: str, url: str) -> str:
    """Return a readable domain label if title is missing or raw URL."""
    t = (title or "").strip()
    if not t or t.lower() == "untitled" or t.startswith("http"):
        domain = url.split("//", 1)[-1].split("/", 1)[0].replace("www.", "")
        return domain or "Government / Market Source"
    return t


def build_deterministic_blunt_reply(idea_text: str, scrape_bundle: dict[str, Any], language: str) -> str:
    """Deterministic fallback reply structured into the 9 simplified NEEV sections."""
    parsed = parse_scrapingdog_signals(idea_text, scrape_bundle)
    verdict_pack = build_explainable_verdict(idea_text, scrape_bundle)
    score = verdict_pack["workingScore"]
    govt_links = [f"- [{clean_link_label(g['title'], g['url'])}]({g['url']})" for g in parsed.get("govt_signals", [])[:2] if g.get("url")]
    news_links = [f"- [{clean_link_label(n['title'], n['url'])}]({n['url']})" for n in parsed.get("news_signals", [])[:2] if n.get("url")]
    comp_links = [f"- [{clean_link_label(c['title'], c['url'])}]({c['url']})" for c in parsed.get("serp_competitors", [])[:2] if c.get("url")]
    study_links = "\n".join(govt_links + news_links + comp_links) or "- [Startup India Portal](https://www.startupindia.gov.in/)"
    comps = ", ".join(c["title"] for c in parsed.get("serp_competitors", [])[:4]) or "Existing regional tools and spreadsheets"
    return (
        f"### 1. Ranking / Score\n"
        f"**{score} / 100** — **{verdict_pack['verdict']}** ({verdict_pack['confidenceLevel']})\n\n"
        f"### 2. What Influenced This Ranking\n"
        f"Your score reflects **{len(parsed.get('govt_signals', []))} Indian Govt references**, **{len(parsed.get('news_signals', []))} recent industry news stories**, and **{parsed.get('jobs_count', 0)} active LinkedIn job openings** alongside competition density.\n\n"
        f"### 3. Relevant Market Study\n"
        f"{verdict_pack['bluntSummary']}\n\n"
        f"### 4. Sites of Study (Clickable Links)\n"
        f"{study_links}\n\n"
        f"### 5. Market Trends\n"
        f"{verdict_pack['marketingGrowth']['googleTrendsVerdict']}\n\n"
        f"### 6. Competitors\n"
        f"Active players spotted include: **{comps}**.\n\n"
        f"### 7. Market Size, Capacity & Availability\n"
        f"Strong buyer availability across Indian Tier-1 and Tier-2 business hubs where digital compliance and operational workflows are expanding.\n\n"
        f"### 8. Revenue Generation Scope\n"
        f"Charge a straightforward monthly plan (**₹999–₹2,999/month**) or transaction-based fee after validating 5 paying pilot users.\n\n"
        f"### 9. Why It Can Work / Changes Needed ({language})\n"
        f"**Why / Fixes:** {verdict_pack['whatToDoNext']} {verdict_pack['killPath']['howToFixIt']}\n\n"
        f"**Next Question:** Who are the first 5 paying customers ready to test your solution this month?"
    )
