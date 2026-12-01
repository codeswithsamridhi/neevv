import asyncio
import base64
import json
import random
import re
from typing import Any
from urllib.parse import quote
from google.genai import types as genai_types
from .govt_research import get_http_client
from .llm_advisor import _GENAI_CLIENT

HF_FLUX_URL = "https://black-forest-labs-flux-1-schnell.hf.space/gradio_api/call/infer"

ROUND_STYLES = [
    ["minimalist geometric monogram crest", "flat modern vector emblem icon", "abstract minimalist tech badge", "clean modern wordmark icon"],
    ["circular stamp emblem logo", "dynamic gradient ribbon symbol", "bold negative-space monogram", "futuristic hexagonal app icon"],
    ["origami geometric polygon mark", "smooth fluid infinity symbol", "swiss minimalist grid icon", "layered architectural badge"],
    ["sleek circular seal logo", "modern minimal emblem shield", "clean geometric line-art logo", "isometric cube icon mark"],
]


def _build_fallback_svg_logos(brand: str, primary: str, accent: str, round_num: int) -> list[dict[str, Any]]:
    initial = (brand[:1] or "N").upper()
    svg = (
        f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 320'>"
        f"<rect width='320' height='320' rx='28' fill='#FFFFFF'/>"
        f"<rect x='88' y='46' width='144' height='144' rx='36' fill='{primary}'/>"
        f"<circle cx='160' cy='118' r='42' fill='none' stroke='{accent}' stroke-width='12'/>"
        f"<text x='160' y='132' text-anchor='middle' fill='#FFFFFF' font-family='sans-serif' font-weight='800' font-size='44'>{initial}</text>"
        f"<text x='160' y='258' text-anchor='middle' fill='#1B1418' font-family='sans-serif' font-weight='800' font-size='28'>{brand}</text>"
        f"</svg>"
    )
    url = f"data:image/svg+xml;base64,{base64.b64encode(svg.encode('utf-8')).decode('ascii')}"
    return [{"id": f"fallback-r{round_num}-1", "title": f"{brand} — Minimalist Mark", "imageUrl": url, "originalUrl": url, "source": "Offline Vector Fallback"}]


def _sync_extract_ref_prompt(ref_images: list[str], ref_note: str) -> str:
    if not _GENAI_CLIENT or not ref_images:
        return ref_note[:80]
    try:
        raw = ref_images[0]
        b64_part = raw.split(",", 1)[1] if "," in raw else raw
        mime = raw.split("data:", 1)[1].split(";", 1)[0] if "data:" in raw else "image/jpeg"
        prompt = "Summarize this reference logo visual style in 6 short design keywords (shape, geometry, minimal style, line weight). Keywords only."
        if ref_note:
            prompt += f" Hint: {ref_note[:80]}"
        resp = _GENAI_CLIENT.models.generate_content(
            model="models/gemini-3.5-flash-lite",
            contents=[genai_types.Part.from_bytes(data=base64.b64decode(b64_part), mime_type=mime), prompt],
            config=genai_types.GenerateContentConfig(temperature=0.2, max_output_tokens=40),
        )
        cleaned = re.sub(r"[^A-Za-z0-9,\s-]", "", (resp.text or "")).strip()[:90]
        return cleaned or ref_note[:80]
    except Exception:
        return ref_note[:80]


async def _fetch_hf_flux_logo(
    idx: int,
    brand: str,
    style_tag: str,
    prompt_text: str,
    seed: int,
    round_num: int,
) -> dict[str, Any] | None:
    """Generates 1 crisp 512x512 logo via free HuggingFace black-forest-labs/FLUX.1-schnell Space."""
    client = get_http_client()
    try:
        sub = await client.post(
            HF_FLUX_URL,
            json={"data": [prompt_text, seed, False, 512, 512, 4]},
            timeout=10.0,
        )
        if sub.status_code != 200:
            return None
        event_id = sub.json().get("event_id")
        if not event_id:
            return None
        sse = await client.get(f"{HF_FLUX_URL}/{event_id}", timeout=16.0)
        if sse.status_code != 200 or "event: complete" not in sse.text:
            return None
        data_line = next((line[5:].strip() for line in sse.text.splitlines() if line.startswith("data:")), "")
        if not data_line:
            return None
        items = json.loads(data_line)
        file_url = items[0].get("url") if isinstance(items, list) and items and isinstance(items[0], dict) else None
        if not file_url:
            return None
        img_resp = await client.get(file_url, follow_redirects=True, timeout=10.0)
        if img_resp.status_code == 200 and len(img_resp.content) > 2000:
            ct = img_resp.headers.get("content-type", "image/webp").split(";")[0]
            data_url = f"data:{ct};base64,{base64.b64encode(img_resp.content).decode('ascii')}"
            return {
                "id": f"hf-flux-r{round_num}-{idx+1}",
                "title": f"{brand} — {style_tag.title()[:36]}",
                "imageUrl": data_url,
                "originalUrl": data_url,
                "source": f"FLUX.1-schnell AI • Round #{round_num}",
            }
    except Exception:
        pass
    return None


async def _fetch_pollinations_flux_image(
    idx: int,
    brand: str,
    style_tag: str,
    prompt_text: str,
    seed: int,
    round_num: int,
) -> dict[str, Any] | None:
    encoded = quote(prompt_text, safe="")
    url = f"https://image.pollinations.ai/prompt/{encoded}?model=flux&width=512&height=512&nologo=true&seed={seed}"
    client = get_http_client()
    try:
        resp = await client.get(url, headers={"User-Agent": "Mozilla/5.0"}, follow_redirects=True, timeout=10.0)
        ct = resp.headers.get("content-type", "")
        if resp.status_code == 200 and ct.startswith("image/") and len(resp.content) > 2000:
            data_url = f"data:{ct.split(';')[0]};base64,{base64.b64encode(resp.content).decode('ascii')}"
            return {
                "id": f"flux-r{round_num}-{idx+1}",
                "title": f"{brand} — {style_tag.title()[:38]}",
                "imageUrl": data_url,
                "originalUrl": data_url,
                "source": f"Pollinations FLUX AI • Round #{round_num}",
            }
    except Exception:
        pass
    return None


async def generate_gemini_brand_logos(
    brand_name: str,
    style_prompt: str,
    reference_images: list[str] | None = None,
    reference_note: str = "",
    generation_round: int = 1,
    primary_color: str = "#1E3A8A",
    accent_color: str = "#F59E0B",
) -> dict[str, Any]:
    """
    Generates up to 4 brand-new AI logo images per round concurrently using:
    - Free FLUX.1-schnell (black-forest-labs-flux-1-schnell.hf.space)
    - Free Pollinations FLUX (image.pollinations.ai)
    """
    brand = (brand_name or "NeevVenture").strip()
    round_num = max(1, int(generation_round or 1))
    refs = reference_images or []
    primary = primary_color if re.match(r"^#[0-9A-Fa-f]{6}$", primary_color or "") else "#1E3A8A"
    accent = accent_color if re.match(r"^#[0-9A-Fa-f]{6}$", accent_color or "") else "#F59E0B"

    ref_cue = ""
    if refs:
        try:
            ref_cue = await asyncio.wait_for(
                asyncio.to_thread(_sync_extract_ref_prompt, refs, reference_note),
                timeout=5.0,
            )
        except Exception:
            ref_cue = reference_note[:80]
    elif reference_note:
        ref_cue = reference_note[:80]

    styles = ROUND_STYLES[(round_num - 1) % len(ROUND_STYLES)]
    salt = random.randint(100, 99999)

    def make_prompt(st: str) -> str:
        return (
            f"flat modern vector startup logo design with brand text '{brand}', {st}, "
            f"{style_prompt}, {ref_cue}, primary color {primary} and accent {accent}, "
            f"centered clean icon on pure white background, crisp professional graphic design"
        )

    tasks = [
        _fetch_hf_flux_logo(0, brand, styles[0], make_prompt(styles[0]), round_num * 10000 + salt + 3, round_num),
        _fetch_hf_flux_logo(1, brand, styles[1], make_prompt(styles[1]), round_num * 10000 + salt + 17, round_num),
        _fetch_hf_flux_logo(2, brand, styles[2], make_prompt(styles[2]), round_num * 10000 + salt + 31, round_num),
        _fetch_pollinations_flux_image(3, brand, styles[3], make_prompt(styles[3]), round_num * 10000 + salt + 53, round_num),
    ]

    results = await asyncio.gather(*tasks)
    logos: list[dict[str, Any]] = [item for item in results if item]
    if not logos:
        logos = _build_fallback_svg_logos(brand, primary, accent, round_num)

    return {
        "logos": logos[:4],
        "generationRound": round_num,
        "referenceStyleSummary": ref_cue or f"{primary} / {accent} FLUX AI Studio",
    }
