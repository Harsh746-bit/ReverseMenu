"""Extensible authenticated WebSocket manager for Phase 02+ real-time events."""

from collections import defaultdict
import logging
from typing import Any

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status

from backend.core.constants import SESSION_COOKIE_NAME
from backend.core.database import SessionLocal
from backend.core.security import hash_session_token


logger = logging.getLogger("reversemenu.websocket")
ws_router = APIRouter(tags=["WebSocket"])


class ConnectionManager:
    """In-memory topic-scoped WebSocket connection registry (Phase 01 foundation)."""

    def __init__(self) -> None:
        self._rooms: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, room: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._rooms[room].add(websocket)

    def disconnect(self, room: str, websocket: WebSocket) -> None:
        self._rooms[room].discard(websocket)
        if not self._rooms[room]:
            self._rooms.pop(room, None)

    async def broadcast_event(self, room: str, payload: dict[str, Any]) -> None:
        """Broadcast a sanitized public event envelope to room subscribers."""
        dead: list[WebSocket] = []
        for ws in list(self._rooms.get(room, set())):
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(room, ws)


ws_manager = ConnectionManager()


@ws_router.websocket("/ws/rooms/{room_id}")
async def room_websocket(websocket: WebSocket, room_id: str) -> None:
    """Minimal authenticated WebSocket endpoint for future real-time offer/price updates."""
    raw_token = websocket.cookies.get(SESSION_COOKIE_NAME)
    if not raw_token:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    from backend.authentication.repository import get_active_session_by_token_hash

    db = SessionLocal()
    try:
        session = get_active_session_by_token_hash(db, hash_session_token(raw_token))
        if session is None or not session.user.is_active:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
    finally:
        db.close()

    await ws_manager.connect(room_id, websocket)
    try:
        await websocket.send_json(
            {
                "event": "connection.established",
                "room_id": room_id,
                "version": 1,
                "data": {"status": "subscribed"},
            }
        )
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"event": "pong", "room_id": room_id, "version": 1, "data": {}})
    except WebSocketDisconnect:
        ws_manager.disconnect(room_id, websocket)
