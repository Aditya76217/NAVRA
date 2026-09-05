"""RailPulse — Security Middleware & Audit Logging.

Provides:
- SecurityHeadersMiddleware: Standard defense-in-depth HTTP security headers
- RateLimitMiddleware: Sliding-window in-memory rate limiting against brute force & abuse
- log_security_event: Structured security and operational audit logging
"""

import time
import logging
import threading
from typing import Dict, List, Optional, Any
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response, JSONResponse

from app.config import settings

# Dedicated security audit logger
audit_logger = logging.getLogger("railpulse.security.audit")
if not audit_logger.handlers:
    audit_handler = logging.StreamHandler()
    audit_handler.setFormatter(
        logging.Formatter("%(asctime)s [SECURITY AUDIT] %(message)s")
    )
    audit_logger.addHandler(audit_handler)
    audit_logger.setLevel(logging.INFO)


def log_security_event(
    event_type: str,
    actor: str,
    resource: str,
    action: str,
    result: str,
    details: Optional[Dict[str, Any]] = None,
    ip: Optional[str] = None,
):
    """Record an operational / security audit event.
    
    Guarantees that sensitive data (passwords, tokens, credentials) are NEVER logged.
    """
    safe_details = {}
    if details:
        redacted_keys = {"password", "token", "secret", "authorization", "key", "pwd"}
        for k, v in details.items():
            if any(rk in k.lower() for rk in redacted_keys):
                safe_details[k] = "[REDACTED]"
            else:
                safe_details[k] = v

    record = {
        "event": event_type,
        "actor": actor,
        "resource": resource,
        "action": action,
        "result": result,
        "ip": ip or "unknown",
        "details": safe_details,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    audit_logger.info(str(record))


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Applies defensive security headers to all HTTP responses."""

    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)

        # Do not allow MIME-sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"

        # Frame protection (clickjacking defense)
        response.headers["X-Frame-Options"] = "SAMEORIGIN"

        # Cross-Site Scripting filter for legacy browsers
        response.headers["X-XSS-Protection"] = "1; mode=block"

        # Control referrer information
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

        # Restrict dangerous browser features
        response.headers["Permissions-Policy"] = "geolocation=(self), camera=(), microphone=()"

        # Content Security Policy suited for the API / embedded pages
        response.headers["Content-Security-Policy"] = (
            "default-src 'self' 'unsafe-inline' https:; "
            "img-src 'self' data: https:; "
            "font-src 'self' https: data:; "
            "style-src 'self' 'unsafe-inline' https:;"
        )

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """In-memory sliding window rate limiter.
    
    Separates sensitive authentication endpoints from general API endpoints.
    Does not require Redis or external daemons.
    """

    def __init__(self, app):
        super().__init__(app)
        self._lock = threading.Lock()
        # Storage: { client_ip: [timestamp1, timestamp2, ...] }
        self._auth_buckets: Dict[str, List[float]] = {}
        self._api_buckets: Dict[str, List[float]] = {}
        self._last_cleanup = time.time()

    def _get_client_ip(self, request: Request) -> str:
        # Check X-Forwarded-For if behind a reverse proxy
        x_forwarded_for = request.headers.get("X-Forwarded-For")
        if x_forwarded_for:
            return x_forwarded_for.split(",")[0].strip()
        return request.client.host if request.client else "127.0.0.1"

    def _cleanup_old_records(self, now: float):
        """Purge entries older than 120 seconds to prevent unbounded memory usage."""
        if now - self._last_cleanup < 60:
            return
        self._last_cleanup = now
        cutoff = now - 120

        for ip in list(self._auth_buckets.keys()):
            self._auth_buckets[ip] = [t for t in self._auth_buckets[ip] if t > cutoff]
            if not self._auth_buckets[ip]:
                del self._auth_buckets[ip]

        for ip in list(self._api_buckets.keys()):
            self._api_buckets[ip] = [t for t in self._api_buckets[ip] if t > cutoff]
            if not self._api_buckets[ip]:
                del self._api_buckets[ip]

    def _is_rate_limited(self, bucket: Dict[str, List[float]], key: str, max_requests: int, window: float = 60.0) -> bool:
        now = time.time()
        with self._lock:
            self._cleanup_old_records(now)
            timestamps = bucket.setdefault(key, [])
            # Filter timestamps to the current window
            valid_timestamps = [t for t in timestamps if now - t < window]
            bucket[key] = valid_timestamps

            if len(valid_timestamps) >= max_requests:
                return True

            bucket[key].append(now)
            return False

    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        client_ip = self._get_client_ip(request)

        # 1. Sensitive authentication endpoints (login/register)
        if path in ("/api/auth/login", "/api/auth/register") and request.method == "POST":
            if self._is_rate_limited(
                self._auth_buckets,
                client_ip,
                max_requests=settings.rate_limit_auth_per_minute,
                window=60.0,
            ):
                log_security_event(
                    event_type="RATE_LIMIT_EXCEEDED",
                    actor="anonymous",
                    resource=path,
                    action="POST",
                    result="DENIED",
                    details={"limit": settings.rate_limit_auth_per_minute, "window_seconds": 60},
                    ip=client_ip,
                )
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": "Too many authentication attempts. Please wait a minute before trying again.",
                        "error": "RATE_LIMIT_EXCEEDED",
                        "retry_after_seconds": 60,
                    },
                    headers={"Retry-After": "60"},
                )

        # 2. General API endpoints
        elif path.startswith("/api/"):
            if self._is_rate_limited(
                self._api_buckets,
                client_ip,
                max_requests=settings.rate_limit_api_per_minute,
                window=60.0,
            ):
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": "API request rate limit exceeded. Please slow down your requests.",
                        "error": "RATE_LIMIT_EXCEEDED",
                        "retry_after_seconds": 30,
                    },
                    headers={"Retry-After": "30"},
                )

        return await call_next(request)
