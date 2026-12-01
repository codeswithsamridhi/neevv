import base64
import hashlib
import hmac
import json
import time
import uuid
from typing import Optional
from .config import JWT_SECRET
from .database import get_connection


def _hash_password(password: str) -> str:
    return hashlib.sha256(f"{JWT_SECRET}:{password}".encode("utf-8")).hexdigest()


def create_token(user_id: str, email: str) -> str:
    payload = json.dumps({"sub": user_id, "email": email, "iat": int(time.time())})
    b64 = base64.urlsafe_b64encode(payload.encode("utf-8")).decode("utf-8")
    sig = hmac.new(JWT_SECRET.encode("utf-8"), b64.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def verify_token(token: str) -> Optional[dict]:
    try:
        b64, sig = token.split(".", 1)
        expected = hmac.new(JWT_SECRET.encode("utf-8"), b64.encode("utf-8"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        return json.loads(base64.urlsafe_b64decode(b64.encode("utf-8")).decode("utf-8"))
    except Exception:
        return None


def register_user(
    email: str,
    name: str,
    password: str,
    age: int = 0,
    gender: str = "",
    profession: str = "",
) -> dict:
    conn = get_connection()
    existing = conn.execute("SELECT id FROM users WHERE email = ?", (email.lower().strip(),)).fetchone()
    if existing:
        conn.close()
        raise ValueError("Account already exists for this email. Please sign in.")
    user_id = f"usr_{uuid.uuid4().hex[:10]}"
    now = int(time.time())
    clean_name = name.strip() or "Founder"
    clean_email = email.lower().strip()
    conn.execute(
        "INSERT INTO users (id, email, name, age, gender, profession, password_hash, is_pro, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)",
        (user_id, clean_email, clean_name, age, gender.strip(), profession.strip(), _hash_password(password), now),
    )
    conn.commit()
    conn.close()
    return {
        "id": user_id,
        "email": clean_email,
        "name": clean_name,
        "age": age,
        "gender": gender.strip(),
        "profession": profession.strip(),
        "isPro": False,
        "token": create_token(user_id, clean_email),
    }


def login_user(email: str, password: str) -> dict:
    conn = get_connection()
    row = conn.execute(
        "SELECT id, email, name, age, gender, profession, password_hash, is_pro FROM users WHERE email = ?",
        (email.lower().strip(),),
    ).fetchone()
    conn.close()
    if not row or row["password_hash"] != _hash_password(password):
        raise ValueError("Invalid email or password.")
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
        "age": row["age"] or 0,
        "gender": row["gender"] or "",
        "profession": row["profession"] or "",
        "isPro": bool(row["is_pro"]),
        "token": create_token(row["id"], row["email"]),
    }


def unlock_user_pro(user_id: str) -> bool:
    conn = get_connection()
    conn.execute("UPDATE users SET is_pro = 1 WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return True
