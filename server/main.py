import uuid
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from .database import init_db, get_credit_stats
from .auth import register_user, login_user, verify_token, unlock_user_pro
from .scrapingdog_router import run_smart_phase1_scrapes, scrape_specific_competitor_url
from .llm_advisor import generate_blunt_chat_response, generate_final_report
from .phase2_engine import generate_phase2_pack
from .phase3_engine import generate_phase3_pack
from .phase4_engine import generate_phase4_pack
from .founder_routes import router as founder_router
from .spa_mount import mount_spa
from .config import GEMINI_API_KEY, GROQ_API_KEY, SCRAPINGDOG_API_KEY, MAX_SCRAPES_PER_ANALYSIS

SERVER_BOOT_ID = uuid.uuid4().hex[:12]
app = FastAPI(title="NEEV — Startup Reality & Launch Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


class RegisterPayload(BaseModel):
    email: str
    name: str
    password: str
    age: int = 0
    gender: str = ""
    profession: str = ""


class LoginPayload(BaseModel):
    email: str
    password: str


class ChatMessageItem(BaseModel):
    role: str
    content: str


class Phase1ChatPayload(BaseModel):
    messages: list[ChatMessageItem]
    language: str = "English"
    runLiveScrape: bool = True


class ScrapeUrlPayload(BaseModel):
    url: str


class Phase2GeneratePayload(BaseModel):
    ideaText: str
    theme: str
    region: str
    audience: str
    domainPref: str = ".in"
    keywords: str = ""
    customRequest: str = ""


class Phase3GeneratePayload(BaseModel):
    brandName: str
    ideaText: str
    audience: str = "Indian SMBs & Consumers"
    tone: str = "Bold & Direct"
    brandDescription: str = ""
    taglineLanguage: str = "English"
    primaryColor: str = "#53162D"
    accentColor: str = "#B84A24"
    colorThemeName: str = "Custom Brand Palette"


class Phase4GeneratePayload(BaseModel):
    brandName: str
    ideaText: str
    goal: str = "First 100 Paying Users"
    budgetInr: int = 15000
    competitorHandle: str = ""


app.include_router(founder_router)


@app.get("/api/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "brand": "Neev",
        "bootId": SERVER_BOOT_ID,
        "scrapingdogConfigured": bool(SCRAPINGDOG_API_KEY),
        "llmProvider": "gemini" if GEMINI_API_KEY else ("groq" if GROQ_API_KEY else "web-synthesis"),
        "maxScrapesPerAnalysis": MAX_SCRAPES_PER_ANALYSIS,
    }


@app.post("/api/auth/register")
def api_register(payload: RegisterPayload) -> dict:
    try:
        return register_user(
            payload.email,
            payload.name,
            payload.password,
            payload.age,
            payload.gender,
            payload.profession,
        )
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))


@app.post("/api/auth/login")
def api_login(payload: LoginPayload) -> dict:
    try:
        return login_user(payload.email, payload.password)
    except ValueError as err:
        raise HTTPException(status_code=401, detail=str(err))


@app.post("/api/payment/unlock-pro")
def api_unlock_pro(authorization: Optional[str] = Header(default=None)) -> dict:
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
        claims = verify_token(token)
        if claims:
            unlock_user_pro(claims["sub"])
    return {"unlocked": True, "pricePaidInr": 599}


@app.get("/api/phase1/credits")
def api_credit_stats() -> dict:
    return get_credit_stats()


@app.post("/api/phase1/scrape-url")
async def api_scrape_url(payload: ScrapeUrlPayload) -> dict:
    return await scrape_specific_competitor_url(payload.url)


@app.post("/api/phase1/chat")
async def api_phase1_chat(payload: Phase1ChatPayload) -> dict:
    msg_dicts = [{"role": m.role, "content": m.content} for m in payload.messages]
    latest_user_msg = next((m["content"] for m in reversed(msg_dicts) if m["role"] == "user"), "")

    if payload.runLiveScrape and latest_user_msg:
        scrape_bundle = await run_smart_phase1_scrapes(latest_user_msg)
    else:
        scrape_bundle = {"mode": "chat-only", "apisTriggered": [], "creditsSpent": 0, "creditsSaved": 0, "results": []}

    chat_res = await generate_blunt_chat_response(msg_dicts, scrape_bundle, payload.language)
    return {
        "reply": chat_res["reply"],
        "provider": chat_res["provider"],
        "scrapingTelemetry": {
            "apisTriggered": scrape_bundle.get("apisTriggered", []),
            "creditsSpent": scrape_bundle.get("creditsSpent", 0),
            "creditsSaved": scrape_bundle.get("creditsSaved", 0),
        },
        "creditStats": get_credit_stats(),
    }


@app.post("/api/phase1/finalize")
async def api_phase1_finalize(payload: Phase1ChatPayload) -> dict:
    msg_dicts = [{"role": m.role, "content": m.content} for m in payload.messages]
    seed_msg = next((m["content"] for m in msg_dicts if m["role"] == "user"), "Startup Concept")
    scrape_bundle = await run_smart_phase1_scrapes(seed_msg, include_trends_suite=True)
    report = await generate_final_report(msg_dicts, scrape_bundle, payload.language)
    return {
        "report": report,
        "scrapingTelemetry": {
            "apisTriggered": scrape_bundle.get("apisTriggered", []),
            "creditsSpent": scrape_bundle.get("creditsSpent", 0),
            "creditsSaved": scrape_bundle.get("creditsSaved", 0),
        },
        "creditStats": get_credit_stats(),
    }


@app.post("/api/phase2/generate")
async def api_phase2_generate(payload: Phase2GeneratePayload) -> dict:
    pack = await generate_phase2_pack(
        idea_text=payload.ideaText,
        theme=payload.theme,
        region=payload.region,
        audience=payload.audience,
        domain_pref=payload.domainPref,
        keywords=payload.keywords,
        custom_request=payload.customRequest,
    )
    return {
        **pack,
        "creditStats": get_credit_stats(),
    }


@app.post("/api/phase3/generate")
async def api_phase3_generate(payload: Phase3GeneratePayload) -> dict:
    pack = await generate_phase3_pack(
        brand_name=payload.brandName,
        idea_text=payload.ideaText,
        audience=payload.audience,
        tone=payload.tone,
        brand_description=payload.brandDescription,
        tagline_language=payload.taglineLanguage,
        primary_color=payload.primaryColor,
        accent_color=payload.accentColor,
        color_theme_name=payload.colorThemeName,
    )
    return {**pack, "creditStats": get_credit_stats()}


@app.post("/api/phase4/generate")
async def api_phase4_generate(payload: Phase4GeneratePayload) -> dict:
    pack = await generate_phase4_pack(
        brand_name=payload.brandName,
        idea_text=payload.ideaText,
        goal=payload.goal,
        budget_inr=payload.budgetInr,
        competitor_handle=payload.competitorHandle,
    )
    return {**pack, "creditStats": get_credit_stats()}


mount_spa(app)
