import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SCRAPINGDOG_API_KEY: str = os.getenv("SCRAPINGDOG_API_KEY", "").strip()
GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "").strip()
GOOGLE_SHEETS_WEBHOOK_URL: str = os.getenv("GOOGLE_SHEETS_WEBHOOK_URL", "").strip()
JWT_SECRET: str = os.getenv("JWT_SECRET", "neev_venture_secret_2026")
CACHE_TTL_HOURS: int = int(os.getenv("CACHE_TTL_HOURS", "72"))
MAX_SCRAPES_PER_ANALYSIS: int = int(os.getenv("MAX_SCRAPES_PER_ANALYSIS", "3"))
DATA_MODE: str = os.getenv("DATA_MODE", "live").strip().lower()
DB_PATH: Path = Path(__file__).resolve().parent / "neev.db"
