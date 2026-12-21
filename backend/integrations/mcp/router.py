"""Authorized diagnostics route for Swiggy MCP integration."""

from fastapi import APIRouter, Depends

from backend.authentication.models import User
from backend.core.constants import RoleName
from backend.core.dependencies import require_roles
from backend.core.schemas import SuccessResponse
from backend.integrations.mcp.adapter import get_mcp_adapter
from backend.integrations.mcp.schemas import MCPStatusData


router = APIRouter(prefix="/integrations/mcp", tags=["Integrations"])


@router.get("/status", response_model=SuccessResponse[MCPStatusData])
def get_mcp_status(
    _admin_user: User = Depends(require_roles(RoleName.ADMIN)),
) -> SuccessResponse[MCPStatusData]:
    status_data = get_mcp_adapter().get_status()
    return SuccessResponse(data=status_data, message="MCP integration status retrieved")
