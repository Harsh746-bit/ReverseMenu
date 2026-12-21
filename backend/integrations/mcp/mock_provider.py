"""Clearly labelled mock MCP provider for local development and testing."""

from typing import Any

from backend.integrations.mcp.schemas import MCPInvocationResult, MCPToolDescriptor


class MockMCPProvider:
    """Synthetic demonstration provider. Never initiates real orders or payments."""

    MOCK_TOOLS = [
        MCPToolDescriptor(
            name="mock.catalog.ping",
            description="Synthetic Phase 01 health/ping tool for local verification only.",
            is_mock=True,
            input_schema={"type": "object", "properties": {}, "additionalProperties": False},
        ),
    ]

    def discover_tools(self) -> list[MCPToolDescriptor]:
        return list(self.MOCK_TOOLS)

    def invoke_tool(self, tool_name: str, arguments: dict[str, Any] | None = None) -> MCPInvocationResult:
        if tool_name not in {t.name for t in self.MOCK_TOOLS}:
            return MCPInvocationResult(
                tool_name=tool_name,
                is_mock=True,
                success=False,
                payload={"error": f"Unknown mock tool: {tool_name}"},
            )
        return MCPInvocationResult(
            tool_name=tool_name,
            is_mock=True,
            success=True,
            payload={
                "mode": "mock",
                "message": "Synthetic mock response. Official Swiggy MCP is not connected.",
                "echo_arguments": arguments or {},
            },
        )
