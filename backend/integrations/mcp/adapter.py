"""High-level MCP adapter routing between mock, disabled, and live modes."""

from datetime import datetime, timezone
from typing import Any

from backend.integrations.mcp.client import MCPClient
from backend.integrations.mcp.config import MCPConfig
from backend.integrations.mcp.exceptions import MCPException
from backend.integrations.mcp.mock_provider import MockMCPProvider
from backend.integrations.mcp.schemas import MCPInvocationResult, MCPStatusData
from backend.integrations.mcp.tool_discovery import ToolDiscoveryRegistry


class SwiggyMCPAdapter:
    """Server-side facade for Swiggy MCP integration."""

    def __init__(self) -> None:
        self._config = MCPConfig.from_settings()
        self._registry = ToolDiscoveryRegistry()
        self._mock_provider = MockMCPProvider()
        self._client = MCPClient(self._config)

    def get_status(self) -> MCPStatusData:
        now = datetime.now(timezone.utc)
        mode = self._config.mode

        if mode == "disabled":
            return MCPStatusData(
                mode=mode,
                status="Disabled",
                is_mock=False,
                configured_server_url=bool(self._config.server_url),
                discovered_tools=[],
                note="MCP integration is explicitly disabled via MCP_MODE=disabled.",
                checked_at=now,
            )

        if mode == "mock":
            tools = self._mock_provider.discover_tools()
            self._registry.register_tools(tools)
            return MCPStatusData(
                mode=mode,
                status="Mock",
                is_mock=True,
                configured_server_url=bool(self._config.server_url),
                discovered_tools=tools,
                note=(
                    "Running in synthetic Mock mode. Official Swiggy MCP credentials and tool "
                    "schemas are not configured; no real orders or payments are executed."
                ),
                checked_at=now,
            )

        # mode == "live"
        try:
            connected = self._client.check_connectivity()
            status_val = "Connected" if connected else "Unavailable"
            note = (
                "Connected to configured MCP endpoint."
                if connected
                else "Configured MCP endpoint returned an error."
            )
        except MCPException as exc:
            status_val = "Unavailable"
            note = str(exc)

        return MCPStatusData(
            mode=mode,
            status=status_val,
            is_mock=False,
            configured_server_url=bool(self._config.server_url),
            discovered_tools=self._registry.list_tools(),
            note=note,
            checked_at=now,
        )

    def invoke_tool(self, tool_name: str, arguments: dict[str, Any] | None = None) -> MCPInvocationResult:
        if self._config.mode == "mock":
            import logging

            allowed = {t.name: t for t in self._mock_provider.discover_tools()}
            descriptor = allowed.get(tool_name)
            logging.getLogger("reversemenu.mcp").info("Mock request recognized=%s", bool(descriptor))
            if not descriptor or arguments:
                return MCPInvocationResult(
                    tool_name=tool_name,
                    is_mock=True,
                    success=False,
                    payload={"error": "Unsupported tool or arguments"},
                )
            result = self._mock_provider.invoke_tool(tool_name, arguments)
            if (
                not result.is_mock
                or result.payload.get("mode") != "mock"
                or not isinstance(result.payload.get("message"), str)
            ):
                raise MCPException("Invalid mock response")
            return result
        if self._config.mode == "disabled":
            return MCPInvocationResult(
                tool_name=tool_name,
                is_mock=False,
                success=False,
                payload={"error": "MCP integration is disabled."},
            )
        payload = self._client.invoke(tool_name, arguments)
        return MCPInvocationResult(tool_name=tool_name, is_mock=False, success=True, payload=payload)


def get_mcp_adapter() -> SwiggyMCPAdapter:
    return SwiggyMCPAdapter()
