import math
import os
from dataclasses import dataclass
from pathlib import Path

import httpx


@dataclass(frozen=True, slots=True)
class Settings:
    database: Path
    model_url: httpx.URL
    model_name: str
    model_key: str
    model_timeout: float
    secure_cookie: bool

    @classmethod
    def from_env(cls) -> "Settings":
        url = httpx.URL(os.getenv("B7_AI_URL", "http://127.0.0.1:11434/v1/chat/completions"))
        if url.scheme not in {"http", "https"} or not url.host or url.userinfo:
            raise ValueError("B7_AI_URL must be an HTTP(S) URL without embedded credentials")
        key = os.getenv("B7_AI_KEY", "")
        if key and url.scheme != "https":
            raise ValueError("B7_AI_URL must use HTTPS when B7_AI_KEY is set")
        timeout = float(os.getenv("B7_AI_TIMEOUT", "60"))
        if not math.isfinite(timeout) or timeout <= 0:
            raise ValueError("B7_AI_TIMEOUT must be finite and positive")
        secure = os.getenv("B7_SECURE_COOKIE", "false")
        if secure not in {"true", "false"}:
            raise ValueError("B7_SECURE_COOKIE must be true or false")
        return cls(
            Path(os.getenv("B7_DB_PATH", "data/study-desk.sqlite3")),
            url,
            os.getenv("B7_AI_MODEL", "qwen2.5:0.5b"),
            key,
            timeout,
            secure == "true",
        )
