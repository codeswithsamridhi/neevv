# NEEV — Where Big Dreams Find Their Foundation

**NEEV** is a startup reality-check & launch engine built for Indian and global founders. It evaluates startup ideas using real market intelligence (Google SERP, Indian Govt/DPIIT portals, News, LinkedIn Jobs, YouTube comments, Google Maps, and Google Patents) paired with structured Gemini / Groq venture calibration, naming & legal doc automation, color-wheel + AI logo branding, and GTM social script generation.

## Local Development

1. Copy `.env.example` to `.env` and fill in your API keys (`SCRAPINGDOG_API_KEY`, `GEMINI_API_KEY`, optional `GROQ_API_KEY`).
2. Install dependencies:
   ```bash
   pnpm install
   pip install -r server/requirements.txt
   ```
3. Run Backend & Frontend:
   ```bash
   python -m uvicorn server.main:app --reload --port 8000
   pnpm run dev
   ```

## Deployment

Includes a multi-stage [Dockerfile](Dockerfile) and [render.yaml](render.yaml) (Docker Blueprint for Render / Railway / Fly.io) that builds the Vite SPA into `dist/` and serves both the frontend and `/api/*` endpoints cleanly from FastAPI on `$PORT`.
