import json
import re
from typing import Any, Callable, Awaitable


def verdict_from_score(score: int) -> tuple[str, str]:
    if score < 52:
        return (
            "KILL IT",
            "Structurally broken unit economics or entrenched monopoly saturation. Do NOT build this as pitched.",
        )
    if score < 68:
        return (
            "PIVOT HARD",
            "Do NOT launch broadly. Pivot onto an underserved B2B/Tier-2 niche with proven upfront willingness to pay.",
        )
    return (
        "BUILD IT",
        "Strong underserved market fit, viable Indian unit economics, and a practical starting wedge. Ship MVP with 5 pilot customers.",
    )


def apply_structural_baseline(
    idea_text: str,
    slope: int,
    breadth: int,
    pain: int,
    comp: int,
    mon: int,
) -> tuple[int, int, int, int, int]:
    """Deterministic calibration when LLM is offline: distinguishes structural gaps from crowded/free-rail traps."""
    t = idea_text.lower()
    # Strong structural India fit (B2B, MSME, Tier-2/3, vernacular, agri, skilling, preventive/NBFC infra)
    if any(k in t for k in ("kirana", "regional language", "voice", "udhaar", "gst", "msme", "account aggregator", "nbfc", "b2b", "farmer", "blue-collar", "placement", "tier 2", "tier 3", "chronic")):
        slope = max(slope, 15)
        breadth = max(breadth, 14)
        pain = max(pain, 15)
        comp = max(comp, 13)
        mon = max(mon, 14)

    # Fatal structural unit-economics / monopoly traps
    if "upi" in t and any(k in t for k in ("fee", "charge", "subscription", "wallet")):
        return (8, 8, 6, 4, 4)
    if any(k in t for k in ("amazon", "flipkart", "clone", "general-purpose", "everything from electronics")):
        return (9, 7, 8, 4, 6)
    if ("10-minute" in t or "10 minute" in t or "dark store" in t) and any(k in t for k in ("metro", "blinkit", "zepto", "instamart")):
        return (9, 8, 7, 4, 5)
    if any(k in t for k in ("meditation", "fitness", "wellness")) and any(k in t for k in ("500", "1,000", "1000", "premium")):
        return (9, 9, 7, 7, 6)
    if any(k in t for k in ("test-prep", "competitive exam", "edtech")) and any(k in t for k in ("50,000", "50000", "aggressive", "sales team")):
        return (8, 8, 8, 5, 5)
    return (slope, breadth, pain, comp, mon)


async def calibrate_verdict_with_llm(
    idea_text: str,
    parsed_signals: dict[str, Any],
    base_verdict: dict[str, Any],
    call_gemini_fn: Callable[..., Awaitable[tuple[str | None, str]]],
    call_groq_fn: Callable[..., Awaitable[str | None]],
) -> dict[str, Any]:
    """
    Uses fast structured rubric evaluation over BOTH Scrapingdog market evidence AND venture economics
    to compute calibrated 5-pillar scores (0-20 each -> 10-95 total) and verdict (BUILD IT / PIVOT HARD / KILL IT).
    """
    comp_titles = [c.get("title", "")[:50] for c in parsed_signals.get("serp_competitors", [])[:5]]
    prompt = f"""Evaluate this startup thesis strictly as an honest Indian & global venture partner using ALL 5 pillars (score each integer 2 to 20).

STARTUP IDEA:
{idea_text}

LIVE MARKET SIGNALS (Scrapingdog):
- Indian Govt/State hits: {len(parsed_signals.get('govt_signals', []))}
- News hits: {len(parsed_signals.get('news_signals', []))}
- LinkedIn India job openings: {parsed_signals.get('jobs_count', 0)}
- Sample SERP pages: {comp_titles}

SCORING RUBRIC (DO NOT inflate scores just because a big sector has news/jobs; DO NOT penalize solvable operational execution challenges if unit economics and market gap are sound):
1. "demand_momentum" (2-20): Real underserved demand & policy/digital-infra tailwinds (Tier 2/3, MSMEs, regional/vernacular, GST/AA/UPI layer, blue-collar hiring, rural supply chain) -> 14-18. Saturated consumer commodity or fighting free user habits -> 6-10.
2. "demand_breadth" (2-20): Focused realistic starting wedge (1 trade/city/crop/NBFC/cluster) -> 14-18. Unfocused "sell everything / horizontal clone / brute-force metro" -> 5-10.
3. "pain_intensity" (2-20): Acute real-world bottleneck or financial loss where free substitutes fail -> 14-18. Nice-to-have consumer app or free alternatives (YouTube, WhatsApp, PhonePe/GPay, free content) already solve it -> 4-9.
4. "competition_weakness" (2-20): Fragmented offline/middleman/legacy incumbents failing on local language, Tier-2/3 ops, or credit/compliance -> 13-17 (even if startups exist in Google search). Head-to-head clone against funded zero-switching-cost giants (PhonePe/GPay/Paytm UPI, Amazon/Flipkart/Meesho, Blinkit/Zepto/Instamart metros, PW/free YouTube test-prep) -> 3-8.
5. "monetization_signal" (2-20): Viable Indian willingness-to-pay (B2B SaaS, NBFC spread, 8-15% trade margin, employer-paid placement, partner-led ₹300-1000 health care) -> 14-18. Broken economics (fees on free UPI rails, heavy dark-store/return burn, ₹500-1000/mo B2C wellness subscription vs free apps, ₹50,000+ high-CAC aggressive outbound sales edtech with refund/regulatory backlash) -> 3-8.

VERDICT THRESHOLDS ON SUM (total = sum of all 5):
- Sum >= 68 -> "BUILD IT"
- Sum 52-67 -> "PIVOT HARD"
- Sum < 52 -> "KILL IT"

Return STRICT JSON ONLY:
{{"demand_momentum": 15, "demand_breadth": 15, "pain_intensity": 15, "competition_weakness": 14, "monetization_signal": 14, "rationale": "<1 concise sentence explaining core economics & competition score>"}}"""

    raw, _ = await call_gemini_fn([{"role": "user", "content": prompt}], "Return pure JSON object only.", json_mode=True)
    if not raw:
        raw = await call_groq_fn([{"role": "user", "content": prompt}], "Return pure JSON object only.", json_mode=True)

    scores: dict[str, int] | None = None
    rationale = ""
    if raw:
        try:
            m = re.search(r"\{.*\}", raw, flags=re.DOTALL)
            parsed_json = json.loads(m.group(0) if m else raw.strip())
            keys = ("demand_momentum", "demand_breadth", "pain_intensity", "competition_weakness", "monetization_signal")
            if all(isinstance(parsed_json.get(k), (int, float)) for k in keys):
                scores = {k: max(2, min(20, int(round(parsed_json[k])))) for k in keys}
                rationale = str(parsed_json.get("rationale", "")).strip()
        except Exception:
            scores = None

    if scores:
        for sig in base_verdict.get("signalBreakdown", []):
            if sig["id"] in scores:
                sig["score"] = scores[sig["id"]]
        total_score = sum(scores.values())
        verdict_action, directive = verdict_from_score(total_score)
        agreeing = sum(1 for v in scores.values() if v >= 12)
        confidence_label = (
            f"High: {agreeing}/5 signals agree" if agreeing >= 4
            else f"Medium: {agreeing}/5 signals agree" if agreeing >= 3
            else f"Strong Risk Consensus: {5 - agreeing}/5 signals warn against launch"
        )
        base_verdict["workingScore"] = total_score
        base_verdict["verdict"] = verdict_action
        base_verdict["confidenceLevel"] = confidence_label
        base_verdict["whatToDoNext"] = rationale or directive
        base_verdict["bluntSummary"] = f"Opportunity Score: {total_score}/100 ({confidence_label}). {rationale or directive}"
    return base_verdict
