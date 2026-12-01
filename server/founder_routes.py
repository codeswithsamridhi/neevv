from fastapi import APIRouter
from pydantic import BaseModel
from .database import get_credit_stats
from .founder_intel import (
    generate_daily_founder_intel,
    generate_market_deep_dive,
    discover_opportunities,
    analyze_competitor_deep_dive,
    ask_founder_question,
)
from .competitor_deep import generate_15plus_competitors_and_failures
from .case_study_engine import generate_deep_case_study
from .phase3_extras import parse_pdf_base64
from .phase3_logo_gen import generate_gemini_brand_logos
from .phase3_engine import generate_regional_taglines
from .phase4_extras import generate_social_script

router = APIRouter(prefix="/api/founder", tags=["founder"])


class DailyIntelPayload(BaseModel):
    ideaText: str
    verdict: str = "PIVOT HARD"
    score: int = 58


class DiscoverPayload(BaseModel):
    sector: str = "B2B Compliance & FinTech"
    founderIdeas: list[str] = []


class IdeaTextPayload(BaseModel):
    ideaText: str


class CompetitorDeepDivePayload(BaseModel):
    ideaText: str
    competitorUrl: str


class AskQuestionPayload(BaseModel):
    ideaText: str
    question: str
    mode: str = "market"


class DeepCaseStudyPayload(BaseModel):
    name: str
    ideaText: str
    isFailed: bool = False
    summary: dict = {}


class PdfExtractPayload(BaseModel):
    filename: str
    contentBase64: str


class LogoImagesPayload(BaseModel):
    brandName: str
    stylePrompt: str = "minimalist modern geometric logo"
    referenceImages: list[str] = []
    referenceNote: str = ""
    generationRound: int = 1
    primaryColor: str = "#53162D"
    accentColor: str = "#B84A24"


class RegionalTaglinesPayload(BaseModel):
    brandName: str
    ideaText: str
    tone: str = "Bold & Direct"
    language: str = "Hindi"
    brandDescription: str = ""


class SocialScriptPayload(BaseModel):
    platform: str = "instagram"
    brandName: str
    ideaText: str
    topic: str = ""
    tone: str = "Direct & Authentic"


@router.post("/daily-intel")
async def api_founder_daily_intel(payload: DailyIntelPayload) -> dict:
    intel = await generate_daily_founder_intel(payload.ideaText, payload.verdict, payload.score)
    return {**intel, "creditStats": get_credit_stats()}


@router.post("/market-deep-dive")
async def api_founder_market_deep_dive(payload: IdeaTextPayload) -> dict:
    res = await generate_market_deep_dive(payload.ideaText)
    return {**res, "creditStats": get_credit_stats()}


@router.post("/competitors-deep")
async def api_founder_competitors_deep(payload: IdeaTextPayload) -> dict:
    res = await generate_15plus_competitors_and_failures(payload.ideaText)
    return {**res, "creditStats": get_credit_stats()}


@router.post("/discover")
async def api_founder_discover(payload: DiscoverPayload) -> dict:
    res = await discover_opportunities(payload.sector, payload.founderIdeas)
    return {**res, "creditStats": get_credit_stats()}


@router.post("/competitor-deep-dive")
async def api_competitor_deep_dive(payload: CompetitorDeepDivePayload) -> dict:
    res = await analyze_competitor_deep_dive(payload.ideaText, payload.competitorUrl)
    return {**res, "creditStats": get_credit_stats()}


@router.post("/ask")
async def api_founder_ask(payload: AskQuestionPayload) -> dict:
    res = await ask_founder_question(payload.ideaText, payload.question, payload.mode)
    return {**res, "creditStats": get_credit_stats()}


@router.post("/deep-case-study")
async def api_deep_case_study(payload: DeepCaseStudyPayload) -> dict:
    res = await generate_deep_case_study(payload.name, payload.ideaText, payload.isFailed, payload.summary)
    return {**res, "creditStats": get_credit_stats()}


@router.post("/phase3/extract-pdf")
async def api_extract_brand_pdf(payload: PdfExtractPayload) -> dict:
    return parse_pdf_base64(payload.filename, payload.contentBase64)


@router.post("/phase3/logo-images")
async def api_phase3_logo_images(payload: LogoImagesPayload) -> dict:
    res = await generate_gemini_brand_logos(
        payload.brandName,
        payload.stylePrompt,
        payload.referenceImages,
        payload.referenceNote,
        payload.generationRound,
        payload.primaryColor,
        payload.accentColor,
    )
    return {**res, "creditStats": get_credit_stats()}


@router.post("/phase3/regional-taglines")
async def api_phase3_regional_taglines(payload: RegionalTaglinesPayload) -> dict:
    return await generate_regional_taglines(
        payload.brandName,
        payload.ideaText,
        payload.tone,
        payload.language,
        payload.brandDescription,
    )


@router.post("/phase4/generate-script")
async def api_phase4_generate_script(payload: SocialScriptPayload) -> dict:
    res = await generate_social_script(
        payload.platform, payload.brandName, payload.ideaText, payload.topic, payload.tone
    )
    return {**res, "creditStats": get_credit_stats()}
