"""Tool discovery abstraction for MCP servers."""

from backend.integrations.mcp.schemas import MCPToolDescriptor


class ToolDiscoveryRegistry:
    """Tracks discovered MCP tools without hardcoding unverified external schemas."""

    def __init__(self) -> None:
        self._tools: dict[str, MCPToolDescriptor] = {}

    def register_tools(self, tools: list[MCPToolDescriptor]) -> None:
        self._tools = {tool.name: tool for tool in tools}

    def list_tools(self) -> list[MCPToolDescriptor]:
        return list(self._tools.values())

    def get_tool(self, name: str) -> MCPToolDescriptor | None:
        return self._tools.get(name)
