import asyncio
import base64
import re
import zlib
from typing import Any
from google.genai import types as genai_types
from .config import SCRAPINGDOG_API_KEY, DATA_MODE
from .database import get_cached_scrape, set_cached_scrape, log_credit_event
from .govt_research import get_http_client
from .llm_advisor import _GENAI_CLIENT

LOGO_VARIATION_MODIFIERS = [
    "vector logo mark design",
    "monogram emblem startup logo",
    "flat geometric app icon logo",
    "abstract modern symbol logo",
    "sleek badge brand identity logo",
    "minimalist wordmark symbol logo",
]


def extract_text_from_pdf_bytes(raw_bytes: bytes) -> str:
    """Zero-dependency extractor for PDF literal text & FlateDecode streams."""
    chunks: list[str] = []
    for m in re.finditer(rb"stream[\r\n]+(.*?)[\r\n]+endstream", raw_bytes, flags=re.DOTALL):
        payload = m.group(1)
        try:
            text_blob = zlib.decompress(payload)
        except Exception:
            text_blob = payload
        for s in re.findall(rb"\(([^\)]{2,220})\)", text_blob):
            cleaned = re.sub(r"[^A-Za-z0-9.,:;!?'\-₹$%/()\s]", " ", s.decode("latin1", errors="ignore"))
            cleaned = re.sub(r"\s+", " ", cleaned).strip()
            if len(cleaned) >= 3 and sum(c.isalpha() for c in cleaned) >= 2:
                chunks.append(cleaned)
    if not chunks:
        plain = raw_bytes.decode("utf-8", errors="ignore")
        words = re.findall(r"[A-Za-z0-9][A-Za-z0-9 ,.\-:;/]{8,}", plain)
        chunks.extend(words[:25])
    joined = " ".join(chunks)
    return re.sub(r"\s+", " ", joined).strip()[:1800]


def parse_pdf_base64(filename: str, content_base64: str) -> dict[str, str]:
    try:
        b64_part = content_base64.split(",", 1)[-1]
        raw = base64.b64decode(b64_part)
        extracted = extract_text_from_pdf_bytes(raw)
        if not extracted:
            extracted = f"Uploaded brand document '{filename}' attached as Brand Reference Brief."
        return {"filename": filename, "extractedText": extracted}
    except Exception:
        return {"filename": filename, "extractedText": f"Brand brief reference uploaded from {filename}."}


def _sync_extract_reference_style(reference_images: list[str], reference_note: str) -> str:
    if not _GENAI_CLIENT or not reference_images:
        return ""
    try:
        header_and_data = reference_images[0].split(",", 1)
        mime = "image/png"
        if len(header_and_data) == 2 and "data:" in header_and_data[0]:
            mime = header_and_data[0].split("data:", 1)[1].split(";", 1)[0] or "image/png"
            b64_str = header_and_data[1]
        else:
            b64_str = reference_images[0]
        img_bytes = base64.b64decode(b64_str)
        prompt = (
            "Describe the visual style of this reference logo in 4 to 6 crisp image-search keywords "
            "(shape, geometry, minimal/emblem style, main colors). Keywords only."
        )
        if reference_note:
            prompt += f" User hint: {reference_note[:80]}"
        resp = _GENAI_CLIENT.models.generate_content(
            model="models/gemini-3.5-flash-lite",
            contents=[
                genai_types.Part.from_bytes(data=img_bytes, mime_type=mime),
                prompt,
            ],
            config=genai_types.GenerateContentConfig(temperature=0.2, max_output_tokens=40),
        )
        return re.sub(r"[^A-Za-z0-9\s-]", "", (resp.text or "")).strip()[:70]
    except Exception:
        return ""


def _dedupe_query_words(parts: list[str], max_words: int = 8) -> str:
    seen: set[str] = set()
    out: list[str] = []
    for part in parts:
        for w in part.split():
            wl = w.lower()
            if wl not in seen:
                seen.add(wl)
                out.append(w)
                if len(out) >= max_words:
                    return " ".join(out)
    return " ".join(out) or "modern minimalist startup logo vector"


async def _query_google_images(query: str, page_num: int, use_cache: bool) -> list[dict[str, Any]]:
    cache_key = f"p3:logo_imgs:v3:p{page_num}:{query}".lower()
    if use_cache:
        cached = get_cached_scrape(cache_key)
        if cached is not None:
            log_credit_event("Scrapingdog Google Images (Logo)", f"{query[:45]} p={page_num}", 0, True, 200)
            return cached.get("images_results") or []

    url = "https://api.scrapingdog.com/google_images"
    params = {"query": query, "results": 12, "page": page_num}
    client = get_http_client()
    try:
        resp = await client.get(url, params={**params, "api_key": SCRAPINGDOG_API_KEY}, timeout=18.0)
        if resp.status_code == 200:
            data = resp.json()
            set_cached_scrape(cache_key, url, params, data)
            log_credit_event("Scrapingdog Google Images (Logo)", f"{query[:45]} p={page_num}", 1, False, 200)
            return data.get("images_results") or []
        log_credit_event("Scrapingdog Google Images (Logo)", f"{query[:45]} p={page_num}", 0, False, resp.status_code)
    except Exception:
        log_credit_event("Scrapingdog Google Images (Logo)", f"{query[:45]} p={page_num}", 0, False, 0)
    return []


async def search_logo_images_scrapingdog(
    brand_name: str,
    style_prompt: str,
    reference_images: list[str] | None = None,
    reference_note: str = "",
    generation_round: int = 1,
) -> dict[str, Any]:
    """
    Generates fresh visual logo concepts via Scrapingdog Google Images API (/google_images).
    Uses Gemini Vision style cues from uploaded reference logos + rotating style modifiers
    so every Generate / Regenerate click produces new logo concepts reliably.
    """
    brand = (brand_name or "Startup").strip()
    style = (style_prompt or "minimalist modern geometric logo").strip()
    round_num = max(1, int(generation_round or 1))
    modifier = LOGO_VARIATION_MODIFIERS[(round_num - 1) % len(LOGO_VARIATION_MODIFIERS)]
    page_num = 1 if round_num <= len(LOGO_VARIATION_MODIFIERS) else 2

    ref_style_cue = ""
    if reference_images:
        try:
            ref_style_cue = await asyncio.wait_for(
                asyncio.to_thread(_sync_extract_reference_style, reference_images, reference_note),
                timeout=6.0,
            )
        except Exception:
            ref_style_cue = ""

    extra_note = re.sub(r"[^A-Za-z0-9\s-]", "", reference_note).strip()[:50]
    query = _dedupe_query_words([style, ref_style_cue, extra_note, modifier], max_words=8)

    if not SCRAPINGDOG_API_KEY or DATA_MODE != "live":
        return {"logos": [], "queryUsed": query, "generationRound": round_num, "referenceStyleSummary": ref_style_cue or extra_note}

    items = await _query_google_images(query, page_num, use_cache=(round_num == 1))
    if not items:
        fallback_q = _dedupe_query_words([style, "logo vector design", modifier], max_words=5)
        items = await _query_google_images(fallback_q, 1, use_cache=False)

    logos = []
    for idx, img in enumerate(items[:8]):
        thumb = str(img.get("image") or "").strip().replace("http://", "https://")
        orig = str(img.get("original") or thumb).strip().replace("http://", "https://")
        if not (thumb or orig):
            continue
        logos.append({
            "id": f"logo-r{round_num}-{idx+1}",
            "title": str(img.get("title") or f"{brand} Concept #{idx+1}")[:65],
            "imageUrl": thumb or orig,
            "originalUrl": orig,
            "source": str(img.get("source") or "Scrapingdog Google Images"),
        })

    return {
        "logos": logos,
        "queryUsed": query,
        "generationRound": round_num,
        "referenceStyleSummary": ref_style_cue or extra_note,
    }
