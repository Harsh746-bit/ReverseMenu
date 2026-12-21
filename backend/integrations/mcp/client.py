"""MCP transport client abstraction with timeout handling."""

from typing import Any

import httpx

from backend.integrations.mcp.config import MCPConfig
from backend.integrations.mcp.exceptions import MCPTimeoutError, MCPUnavailableError


class MCPClient:
    """External MCP HTTP/JSON-RPC client placeholder for authorized live integration."""

    def __init__(self, config: MCPConfig) -> None:
        self._config = config

    def check_connectivity(self) -> bool:
        self._config.validate_live_ready()
        try:
            with httpx.Client(timeout=self._config.timeout_seconds) as client:
                response = client.get(self._config.server_url)
                return response.status_code < 500
        except httpx.TimeoutException as exc:
            raise MCPTimeoutError("Timed out connecting to configured MCP server.") from exc
        except httpx.HTTPError as exc:
            raise MCPUnavailableError("Configured MCP server is unreachable.") from exc

    def invoke(self, tool_name: str, arguments: dict[str, Any] | None = None) -> dict[str, Any]:
        self._config.validate_live_ready()
        raise MCPUnavailableError(
            "Live Swiggy MCP tool invocation is not enabled until official tool schemas are provided."
        )
