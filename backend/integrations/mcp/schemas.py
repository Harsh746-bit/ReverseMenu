"""Pydantic schemas for MCP status, tool discovery, and invocation."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


MCPStatusValue = Literal["Mock", "Disabled", "Connected", "Unavailable"]


class MCPToolDescriptor(BaseModel):
    name: str
    description: str
    is_mock: bool = True
    input_schema: dict[str, Any] = Field(default_factory=dict)


class MCPStatusData(BaseModel):
    mode: str
    status: MCPStatusValue
    is_mock: bool
    configured_server_url: bool
    discovered_tools: list[MCPToolDescriptor] = Field(default_factory=list)
    note: str
    checked_at: datetime


class MCPInvocationResult(BaseModel):
    tool_name: str
    is_mock: bool
    success: bool
    payload: dict[str, Any] = Field(default_factory=dict)
