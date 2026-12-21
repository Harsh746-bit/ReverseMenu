"""Shared domain constants and enumerations for ReverseMenu."""

from enum import StrEnum


class RoleName(StrEnum):
    STUDENT = "STUDENT"
    RESTAURANT = "RESTAURANT"
    DELIVERY = "DELIVERY"
    ADMIN = "ADMIN"


class VerificationStatus(StrEnum):
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"


class AvailabilityStatus(StrEnum):
    AVAILABLE = "AVAILABLE"
    BUSY = "BUSY"
    OFFLINE = "OFFLINE"


class MCPMode(StrEnum):
    MOCK = "mock"
    DISABLED = "disabled"
    LIVE = "live"


SESSION_COOKIE_NAME = "reversemenu_session"
CSRF_COOKIE_NAME = "reversemenu_csrf"
CSRF_HEADER_NAME = "X-CSRF-Token"

DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100
