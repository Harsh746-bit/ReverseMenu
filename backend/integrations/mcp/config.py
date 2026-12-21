"""Externalized MCP configuration validation."""

from pydantic import BaseModel

from backend.core.config import get_settings
from backend.integrations.mcp.exceptions import MCPConfigurationError


class MCPConfig(BaseModel):
    mode: str
    server_url: str
    api_key_configured: bool
    timeout_seconds: float

    @classmethod
    def from_settings(cls) -> "MCPConfig":
        settings = get_settings()
        return cls(
            mode=settings.MCP_MODE,
            server_url=settings.MCP_SERVER_URL,
            api_key_configured=bool(settings.MCP_API_KEY),
            timeout_seconds=settings.MCP_TIMEOUT_SECONDS,
        )

    def validate_live_ready(self) -> None:
        if self.mode == "live" and (not self.server_url or not self.api_key_configured):
            raise MCPConfigurationError(
                "MCP_MODE=live requires both MCP_SERVER_URL and MCP_API_KEY to be configured."
            )
