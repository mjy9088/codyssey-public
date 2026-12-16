import hashlib
import hmac
import secrets

SESSION_SECONDS = 12 * 60 * 60


def normalize_username(username: str) -> str:
    return username.lower()


def password_record(password: str) -> tuple[bytes, bytes]:
    salt = secrets.token_bytes(16)
    return salt, password_digest(password, salt)


def password_digest(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)


def valid_password(password: str, record: tuple[bytes, bytes] | None) -> bool:
    # Search misses also perform the password KDF.
    salt, expected = record if record is not None else (bytes(16), bytes(64))
    matches = hmac.compare_digest(password_digest(password, salt), expected)
    return matches and record is not None


def new_session_token() -> str:
    return secrets.token_urlsafe(32)


def token_digest(token: str) -> bytes:
    return hashlib.sha256(token.encode()).digest()
