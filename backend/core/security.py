"""Password hashing (Argon2id), opaque session tokens, CSRF, and rate limiting."""

from collections import defaultdict, deque
import hashlib
import hmac
import secrets
from threading import Lock
import time

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError

from backend.core.config import get_settings


_password_hasher = PasswordHasher(
    time_cost=2,
    memory_cost=65536,
    parallelism=2,
    hash_len=32,
    salt_len=16,
)


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against an Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def needs_rehash(password_hash: str) -> bool:
    """Check whether an existing Argon2id hash needs parameter upgrade."""
    try:
        return _password_hasher.check_needs_rehash(password_hash)
    except InvalidHashError:
        return True


def generate_session_token() -> str:
    """Generate a cryptographically random opaque session token."""
    return secrets.token_urlsafe(32)


def hash_session_token(raw_token: str) -> str:
    """Hash a session token using HMAC-SHA256 keyed with SESSION_SECRET."""
    secret = get_settings().SESSION_SECRET.encode("utf-8")
    return hmac.new(secret, raw_token.encode("utf-8"), hashlib.sha256).hexdigest()


def generate_csrf_token() -> str:
    """Generate a cryptographically random CSRF token."""
    return secrets.token_urlsafe(32)


def constant_time_compare(val_a: str | None, val_b: str | None) -> bool:
    """Compare two strings in constant time to prevent timing attacks."""
    if not val_a or not val_b:
        return False
    return hmac.compare_digest(val_a, val_b)


class InMemoryRateLimiter:
    """Thread-safe sliding window rate limiter for authentication endpoints."""

    def __init__(self) -> None:
        self._attempts: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check_and_record(self, key: str, max_attempts: int, window_seconds: int) -> bool:
        """Return True if allowed and record attempt; False if rate limit exceeded."""
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._attempts[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= max_attempts:
                return False
            bucket.append(now)
            return True

    def reset(self, key: str | None = None) -> None:
        with self._lock:
            if key is None:
                self._attempts.clear()
            else:
                self._attempts.pop(key, None)


auth_rate_limiter = InMemoryRateLimiter()
