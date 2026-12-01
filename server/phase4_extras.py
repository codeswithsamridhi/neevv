import json
import re
from typing import Any
from .llm_advisor import _call_gemini, _call_groq


async def generate_social_script(
    platform: str,
    brand_name: str,
    idea_text: str,
    topic: str,
    tone: str = "Direct & Authentic",
) -> dict[str, Any]:
    brand = brand_name or "NeevVenture"
    short_kw = topic.strip() or " ".join(idea_text.split()[:5]) or "startup workflow"

    if platform == "instagram":
        fallback = {
            "platform": "instagram",
            "title": f"Instagram Reel Script: {short_kw}",
            "hook": f"0–3s Hook: \"Stop wasting 6 hours a week on {short_kw} — here is how {brand} fixes it in 30 seconds.\"",
            "bodyScript": (
                f"Scene 1 (0–4s): Hold phone showing messy spreadsheet/bill. Speak directly to camera: '{short_kw} breaks every week because manual tools aren't built for Indian speed.'\n"
                f"Scene 2 (4–18s): Screen recording of {brand} completing the workflow in 2 taps.\n"
                f"Scene 3 (18–26s): Show verified time & ₹ saved side-by-side with founder commentary."
            ),
            "cta": f"Comment 'DEMO' or check our bio link to test {brand} free on your first workflow.",
            "hashtags": "#StartupIndia #FounderLife #BusinessAutomation #GrowthReels",
        }
        prompt = f"""Create a high-retention 30-second Instagram Reel Script for '{brand}' ({idea_text}).
Topic: {short_kw} | Tone: {tone}.
Return STRICT JSON: {{"platform":"instagram","title":"<title>","hook":"<0-3s hook>","bodyScript":"<scene-by-scene spoken + visual script>","cta":"<comment/DM CTA>","hashtags":"<hashtags>"}}"""
    else:
        fallback = {
            "platform": "meta",
            "title": f"Meta / Facebook Post & Video Script: {short_kw}",
            "hook": f"Why smart teams in India are switching away from manual {short_kw}",
            "bodyScript": (
                f"[Facebook / Meta Post Copy]\n"
                f"Most business owners don't realize how much silent margin leaks through manual {short_kw}. With {brand}, you automate the entire cycle in minutes without complex setup.\n\n"
                f"[45s Meta Video Script]\n"
                f"Intro: Start with the exact buyer frustration.\n"
                f"Proof: Walk through one real before/after calculation in ₹ INR.\n"
                f"Close: Invite comments or message for pilot access."
            ),
            "cta": f"Drop your biggest bottleneck with {short_kw} in the comments below — happy to share our template.",
            "hashtags": "#IndianFounders #SMBToolkit #BusinessGrowth",
        }
        prompt = f"""Create a Meta / Facebook Community Post + 45s Video Script for '{brand}' ({idea_text}).
Topic: {short_kw} | Tone: {tone}. Do NOT use 'Book Now'.
Return STRICT JSON: {{"platform":"meta","title":"<title>","hook":"<scroll-stop headline>","bodyScript":"<Meta post copy + 45s video script>","cta":"<discussion prompt or organic CTA>","hashtags":"<tags>"}}"""

    raw, _ = await _call_gemini([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)
    if not raw:
        raw = await _call_groq([{"role": "user", "content": prompt}], "Return pure valid JSON object only.", json_mode=True)

    if raw:
        try:
            parsed = json.loads(re.search(r"\{.*\}", raw, flags=re.DOTALL).group(0))
            for k in ("title", "hook", "bodyScript", "cta", "hashtags"):
                if parsed.get(k):
                    fallback[k] = str(parsed[k])
        except Exception:
            pass
    return fallback
