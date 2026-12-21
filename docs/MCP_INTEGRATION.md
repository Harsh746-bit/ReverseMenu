# ReverseMenu — Swiggy MCP Integration Guide

## 1. Current Phase 01 Status

- **Default Mode:** `MCP_MODE=mock`
- **Status Values:** `Mock`, `Disabled`, `Connected`, `Unavailable`
- **Diagnostics Endpoint:** `GET /api/v1/integrations/mcp/status` (restricted to `ADMIN` role)

> **Disclosure:** Official Swiggy MCP server URLs, credentials, and tool schemas have **not** been supplied. ReverseMenu does not invent Swiggy endpoints or execute real orders/payments.

## 2. Module Structure (`backend/integrations/mcp/`)

| File | Responsibility |
| --- | --- |
| `config.py` | Reads `MCP_MODE`, `MCP_SERVER_URL`, `MCP_API_KEY`, `MCP_TIMEOUT_SECONDS` and validates live readiness |
| `schemas.py` | `MCPStatusData`, `MCPToolDescriptor`, `MCPInvocationResult` |
| `tool_discovery.py` | Dynamic registry of discovered tools |
| `mock_provider.py` | Synthetic `MockMCPProvider` exposing `mock.catalog.ping` |
| `client.py` | HTTP transport client with timeout and error handling |
| `adapter.py` | `SwiggyMCPAdapter` routing between `mock`, `disabled`, and `live` |
| `router.py` | Admin-only `/api/v1/integrations/mcp/status` endpoint |

## 3. Adding Authorized Live Integration Later

1. Obtain official Swiggy MCP endpoint URL, auth headers, and tool schemas.
2. Set `MCP_MODE=live`, `MCP_SERVER_URL=...`, and `MCP_API_KEY=...` in `.env` (never commit `.env`).
3. Implement tool discovery and schema validation inside `MCPClient` (`backend/integrations/mcp/client.py`).
4. Keep dynamic pricing, conditional commitments, and batch locking inside ReverseMenu's own database transactions.

## Current integration boundary

Mock discovery exposes only the existing empty-object ping schema. The adapter rejects unknown tools and extra arguments, validates the mock marker and message and logs recognition without arguments. Disabled mode advertises no capabilities. A configured HTTP health probe requires a successful status and respects the configured timeout. Reachability alone does not establish protocol authorization. Live calls remain blocked. Obtain reviewed competition transport, approved discovery and response schemas, authentication requirements, nontransactional allowlist and sandbox credentials before adding any call. No external order or checkout path exists.
