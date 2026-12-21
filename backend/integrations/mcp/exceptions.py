"""MCP-specific integration exceptions."""


class MCPException(Exception):
    """Base exception for MCP adapter errors."""


class MCPConfigurationError(MCPException):
    """Raised when MCP_MODE=live lacks required external configuration."""


class MCPTimeoutError(MCPException):
    """Raised when an MCP transport call exceeds configured timeout."""


class MCPUnavailableError(MCPException):
    """Raised when the configured MCP server is unreachable or disabled."""
