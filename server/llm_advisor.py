import asyncio
import json
import re
import httpx
from typing import Any
from google import genai
from google.genai import types as genai_types
from .config import GEMINI_API_KEY, GROQ_API_KEY
from .llm_chat_formatter import BLUNT_SYSTEM_PROMPT, build_deterministic_blunt_reply, clean_link_label
from .signal_parser import parse_scrapingdog_signals
from .verdict_builder import build_explainable_verdict
from .venture_rubric import calibrate_verdict_with_llm

GEMINI_MODELS = ["models/gemini-3.5-flash-lite", "models/gemini-3.1-flash-lite", "models/gemini-3.5-flash"]
_GENAI_CLIENT = (
    genai.Client(api_key=GEMINI_API_KEY, http_options=genai_types.HttpOptions(timeout=12000))
    if GEMINI_API_KEY
    else None
)


def _sync_call_gemini(
    messages: list[dict[str, str]], system_prompt: str, json_mode: bool = False
) -> tuple[str | None, str]:
    if not _GENAI_CLIENT:
        return None, ""
    transcript = "\n\n".join(
        f"{'Founder' if m['role'] == 'user' else 'NEEV'}: {m['content']}" for m in messages[-6:]
    )
    for model_name in GEMINI_MODELS:
        try:
            config_kwargs: dict[str, Any] = {
                "system_instruction": system_prompt,
                "temperature": 0.3,
                "max_output_tokens": 1800 if json_mode else 2400,
            }
            if json_mode and "gemini" in model_name:
                config_kwargs["response_mime_type"] = "application/json"
            resp = _GENAI_CLIENT.models.generate_content(
                model=model_name,
                contents=transcript,
                config=genai_types.GenerateContentConfig(**config_kwargs),
            )
            if resp and resp.text:
                return resp.text, model_name.replace("models/", "")
        except Exception:
            continue
    return None, ""


async def _call_gemini(messages: list[dict[str, str]], system_prompt: str, json_mode: bool = False) -> tuple[str | None, str]:
    try:
        return await asyncio.wait_for(
            asyncio.to_thread(_sync_call_gemini, messages, system_prompt, json_mode),
            timeout=15.0,
        )
    except Exception:
        return None, ""


async def _call_groq(messages: list[dict[str, str]], system_prompt: str, json_mode: bool = False) -> str | None:
    if not GROQ_API_KEY:
        return None
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"}
    payload: dict[str, Any] = {
        "model": "llama-3.3-70b-versatile",
        "messages": [{"role": "system", "content": system_prompt}] + messages,
        "temperature": 0.35,
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code == 200:
            return resp.json()["choices"][0]["message"]["content"]
    return None


async def generate_blunt_chat_response(
    messages: list[dict[str, str]], scrape_bundle: dict[str, Any], language: str
) -> dict[str, Any]:
    latest_idea = messages[-1]["content"] if messages else ""
    parsed = parse_scrapingdog_signals(latest_idea, scrape_bundle)
    verdict_pack = build_explainable_verdict(latest_idea, scrape_bundle)
    verdict_pack = await calibrate_verdict_with_llm(latest_idea, parsed, verdict_pack, _call_gemini, _call_groq)
    source_urls = (
        [{"label": clean_link_label(g["title"], g["url"]), "url": g["url"]} for g in parsed.get("govt_signals", [])[:3] if g.get("url")]
        + [{"label": clean_link_label(n["title"], n["url"]), "url": n["url"]} for n in parsed.get("news_signals", [])[:3] if n.get("url")]
        + [{"label": clean_link_label(c["title"], c["url"]), "url": c["url"]} for c in parsed.get("serp_competitors", [])[:3] if c.get("url")]
        + [{"label": clean_link_label(j["title"] + " @ " + j["company"], j["url"]), "url": j["url"]} for j in parsed.get("linkedin_jobs", [])[:2] if j.get("url")]
    )
    rich_notes = (
        parsed["vertical_highlights"]
        + parsed["highlights"][:6]
        + parsed.get("youtube_insights", [])[:2]
        + parsed.get("incubator_reports", [])[:2]
    )
    context_block = (
        f"EXACT LOCKED SCORE (USE THIS EXACT NUMBER & STATUS IN SECTION 1): **{verdict_pack['workingScore']} / 100 — {verdict_pack['verdict']}**\n"
        f"Active LinkedIn Jobs Count: {parsed.get('jobs_count', 0)}\n"
        f"Verified Study URLs (USE THESE EXACT LINKS IN SECTION 4): {json.dumps(source_urls)}\n"
        f"Market Evidence Notes:\n" + ("\n".join(rich_notes) or "Use simple Indian SMB unit economics.")
    )
    system_prompt = BLUNT_SYSTEM_PROMPT.format(language=language) + f"\n\nRESEARCH DATA:\n{context_block}"

    reply_text, model_used = await _call_gemini(messages, system_prompt, json_mode=False)
    provider = model_used or "gemini"
    if not reply_text:
        reply_text = await _call_groq(messages, system_prompt, json_mode=False)
        provider = "groq-llama-3.3-70b"
    if not reply_text:
        reply_text = build_deterministic_blunt_reply(latest_idea, scrape_bundle, language)
        provider = "neev-5signal-synthesis"
    return {"reply": reply_text, "provider": provider}


def _extract_chat_score_and_verdict(messages: list[dict[str, str]]) -> tuple[int | None, str | None]:
    last_assistant = next((m["content"] for m in reversed(messages) if m["role"] == "assistant"), "")
    if not last_assistant:
        return None, None
    section_one = last_assistant.split("### 2.")[0]
    score_match = re.search(r"(\d{1,3})\s*/\s*100", section_one) or re.search(r"(\d{1,3})\s*/\s*100", last_assistant)
    chat_score = int(score_match.group(1)) if score_match else None
    if chat_score is not None:
        chat_score = max(10, min(98, chat_score))
    lower = section_one.lower()
    chat_verdict = (
        "KILL IT" if ("kill it" in lower or "high risk" in lower)
        else "BUILD IT" if ("build it" in lower or "strong opportunity" in lower)
        else "PIVOT HARD" if ("pivot hard" in lower or "needs focused changes" in lower or "pivot" in lower)
        else None
    )
    if not chat_verdict and chat_score is not None:
        chat_verdict = "KILL IT" if chat_score < 52 else "PIVOT HARD" if chat_score < 68 else "BUILD IT"
    return chat_score, chat_verdict


def _reconcile_signal_scores(signals: list[dict[str, Any]], target_score: int) -> None:
    if not signals:
        return
    target = max(10, min(98, int(target_score)))
    cur_total = max(1, sum(int(s["score"]) for s in signals))
    for sig in signals:
        sig["score"] = max(2, min(20, int(round(int(sig["score"]) * target / cur_total))))
    diff = target - sum(int(s["score"]) for s in signals)
    idx = 0
    while diff != 0 and idx < 40:
        sig = signals[idx % len(signals)]
        if diff > 0 and sig["score"] < 20:
            sig["score"] += 1
            diff -= 1
        elif diff < 0 and sig["score"] > 2:
            sig["score"] -= 1
            diff += 1
        idx += 1


async def generate_final_report(
    messages: list[dict[str, str]], scrape_bundle: dict[str, Any], language: str
) -> dict[str, Any]:
    idea_seed = next((m["content"] for m in messages if m["role"] == "user"), "Startup Concept")
    base_verdict = build_explainable_verdict(idea_seed, scrape_bundle)
    chat_score, chat_verdict = _extract_chat_score_and_verdict(messages)
    if chat_score is None:
        parsed_init = parse_scrapingdog_signals(idea_seed, scrape_bundle)
        base_verdict = await calibrate_verdict_with_llm(idea_seed, parsed_init, base_verdict, _call_gemini, _call_groq)

    patch: dict[str, Any] | None = None
    if GEMINI_API_KEY or GROQ_API_KEY:
        parsed_sig = parse_scrapingdog_signals(idea_seed, scrape_bundle)
        research_dossier = {
            "lockedScore": chat_score or base_verdict["workingScore"],
            "lockedVerdict": chat_verdict or base_verdict["verdict"],
            "indianGovtAndStateHits": parsed_sig.get("govt_signals", [])[:5],
            "googleNewsMarketHeadlines": parsed_sig.get("news_signals", [])[:5],
            "linkedinJobOpeningsCount": parsed_sig.get("jobs_count", 0),
            "youtubeMarketComments": parsed_sig.get("youtube_insights", [])[:3],
            "mapsIncubators": parsed_sig.get("incubator_reports", [])[:3],
            "competitors": parsed_sig.get("serp_competitors", [])[:5],
        }
        transcript = "\n".join([f"{m['role'].upper()}: {m['content'][:500]}" for m in messages[-6:]])
        prompt = f"""Analyze BOTH the Indian Govt/State/News/LinkedInJobs/YouTube/Maps dataset AND chat transcript for '{idea_seed}' in {language}.
HARDCORE RESEARCH DATA (MUST MATCH lockedScore={research_dossier['lockedScore']} and lockedVerdict={research_dossier['lockedVerdict']}):
{json.dumps(research_dossier)}
Return strict JSON:
{{
  "verdict": "{research_dossier['lockedVerdict']}",
  "signalScores": {{"demand_momentum": 12, "demand_breadth": 12, "pain_intensity": 12, "competition_weakness": 10, "monetization_signal": 12}},
  "whatToDoNext": "Direct 1-2 sentence directive matching the chat conclusion and Govt/News/LinkedIn hiring reality.",
  "killPath": {{"whyItWillFail": "Specific failure mechanism", "howToFixIt": "Concrete pivot/fix"}},
  "bluntSummary": "2 sharp sentences grounded in Govt/State policy, LinkedIn job count, and competitor reality.",
  "marketTrendsData": [{{"month": "FY22", "searchInterest": 35, "marketMaturity": 42}}, {{"month": "FY23", "searchInterest": 48, "marketMaturity": 52}}, {{"month": "FY24", "searchInterest": 62, "marketMaturity": 63}}, {{"month": "FY25", "searchInterest": 76, "marketMaturity": 72}}, {{"month": "Now", "searchInterest": 84, "marketMaturity": 78}}],
  "graveyard": [{{"name": "Failed startup", "year": "2023", "whereFailed": "Market", "whyFailed": "Exact cause", "lessonForYou": "Actionable lesson"}}]
}}
TRANSCRIPT:\n{transcript}"""
        raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Pure valid JSON object only.", json_mode=True)
        if not raw:
            raw = await _call_groq([{"role": "user", "content": prompt}], "Pure valid JSON object only.", json_mode=True)
        if raw:
            try:
                match = re.search(r"\{.*\}", raw, flags=re.DOTALL)
                patch = json.loads(match.group(0) if match else raw.strip())
                for field in ("verdict", "whatToDoNext", "killPath", "bluntSummary", "graveyard", "marketTrendsData"):
                    if patch.get(field):
                        base_verdict[field] = patch[field]
                scores_map = patch.get("signalScores")
                if isinstance(scores_map, dict):
                    for sig in base_verdict["signalBreakdown"]:
                        sid = sig["id"]
                        if isinstance(scores_map.get(sid), (int, float)):
                            sig["score"] = max(2, min(20, int(scores_map[sid])))
            except Exception:
                patch = None

    if chat_verdict:
        base_verdict["verdict"] = chat_verdict
    target_score = chat_score if chat_score is not None else sum(int(sig["score"]) for sig in base_verdict["signalBreakdown"])
    _reconcile_signal_scores(base_verdict["signalBreakdown"], target_score)

    final_total = sum(int(sig["score"]) for sig in base_verdict["signalBreakdown"])
    agreeing = sum(1 for sig in base_verdict["signalBreakdown"] if sig["score"] >= 11)
    base_verdict["workingScore"] = final_total
    base_verdict["confidenceLevel"] = (
        f"High: {agreeing}/5 signals agree" if agreeing >= 4
        else f"Medium: {agreeing}/5 signals agree" if agreeing >= 3
        else f"Strong Risk Consensus: {5 - agreeing}/5 signals warn against launch"
    )
    return base_verdict
