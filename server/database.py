import json
import sqlite3
import time
from typing import Any, Optional
from .config import DB_PATH, CACHE_TTL_HOURS


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            age INTEGER DEFAULT 0,
            gender TEXT DEFAULT '',
            profession TEXT DEFAULT '',
            password_hash TEXT NOT NULL,
            is_pro INTEGER DEFAULT 0,
            created_at INTEGER NOT NULL
        )
        """
    )
    for col_sql in (
        "ALTER TABLE users ADD COLUMN age INTEGER DEFAULT 0",
        "ALTER TABLE users ADD COLUMN gender TEXT DEFAULT ''",
        "ALTER TABLE users ADD COLUMN profession TEXT DEFAULT ''",
    ):
        try:
            cur.execute(col_sql)
        except sqlite3.OperationalError:
            pass
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS scrape_cache (
            cache_key TEXT PRIMARY KEY,
            endpoint TEXT NOT NULL,
            query_params TEXT NOT NULL,
            response_json TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS credit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            endpoint TEXT NOT NULL,
            query_summary TEXT NOT NULL,
            credits_used INTEGER NOT NULL,
            cache_hit INTEGER NOT NULL,
            status_code INTEGER NOT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS road_progress (
            user_id TEXT PRIMARY KEY,
            ticked_steps_json TEXT NOT NULL,
            active_step TEXT NOT NULL,
            latest_report_json TEXT,
            updated_at INTEGER NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


def get_cached_scrape(cache_key: str) -> Optional[dict[str, Any]]:
    conn = get_connection()
    row = conn.execute(
        "SELECT response_json, created_at FROM scrape_cache WHERE cache_key = ?",
        (cache_key,),
    ).fetchone()
    conn.close()
    if not row:
        return None
    age_seconds = time.time() - row["created_at"]
    if age_seconds > CACHE_TTL_HOURS * 3600:
        return None
    try:
        return json.loads(row["response_json"])
    except json.JSONDecodeError:
        return None


def set_cached_scrape(
    cache_key: str, endpoint: str, query_params: dict[str, Any], payload: dict[str, Any]
) -> None:
    conn = get_connection()
    conn.execute(
        """
        INSERT OR REPLACE INTO scrape_cache (cache_key, endpoint, query_params, response_json, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            cache_key,
            endpoint,
            json.dumps(query_params),
            json.dumps(payload),
            int(time.time()),
        ),
    )
    conn.commit()
    conn.close()


def log_credit_event(
    endpoint: str, query_summary: str, credits_used: int, cache_hit: bool, status_code: int
) -> None:
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO credit_log (endpoint, query_summary, credits_used, cache_hit, status_code, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (endpoint, query_summary[:180], credits_used, 1 if cache_hit else 0, status_code, int(time.time())),
    )
    conn.commit()
    conn.close()


def get_credit_stats() -> dict[str, Any]:
    conn = get_connection()
    row = conn.execute(
        """
        SELECT
            COALESCE(SUM(credits_used), 0) AS total_credits_used,
            COALESCE(SUM(CASE WHEN cache_hit = 1 THEN 1 ELSE 0 END), 0) AS cache_hits,
            COUNT(*) AS total_calls
        FROM credit_log
        """
    ).fetchone()
    recent = conn.execute(
        "SELECT endpoint, query_summary, credits_used, cache_hit, status_code, created_at FROM credit_log ORDER BY id DESC LIMIT 12"
    ).fetchall()
    conn.close()
    return {
        "totalCreditsUsed": row["total_credits_used"],
        "cacheHitsSaved": row["cache_hits"],
        "totalCalls": row["total_calls"],
        "recentLogs": [dict(r) for r in recent],
    }
