"""Credentialed room stream backed by the committed PostgreSQL outbox."""

import asyncio
from datetime import timedelta
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select, func
from starlette.concurrency import run_in_threadpool
from backend.authentication.repository import get_active_session_by_token_hash
from backend.core.database import SessionLocal
from backend.core.constants import SESSION_COOKIE_NAME
from backend.core.security import hash_session_token
from backend.core.config import get_settings
from backend.orders.models import Event
from backend.offers.models import RestaurantOffer, utcnow

ws_router = APIRouter(tags=["WebSocket"])


def read(token, room, cursor):
    with SessionLocal() as db:
        s = get_active_session_by_token_hash(db, hash_session_token(token))
        now = utcnow()
        if (
            not s
            or not s.user.is_active
            or (s.user.is_demo and not get_settings().DEMO_ACCOUNTS_ENABLED)
            or s.expires_at <= now
            or s.last_activity_at + timedelta(minutes=get_settings().SESSION_IDLE_TIMEOUT_MINUTES) <= now
        ):
            return None
        role = s.user.role.name
        allowed = room == f"user-{s.user_id}" or (room == "admin" and role == "ADMIN")
        oid = room.removeprefix("offer-")
        if (
            room.startswith("offer-")
            and oid.isascii()
            and oid.isdigit()
            and len(oid) <= 9
            and role in ("ADMIN", "STUDENT", "RESTAURANT")
        ):
            offer = db.get(RestaurantOffer, int(oid))
            allowed = offer and (not offer.scenario or role == "ADMIN")
        if not allowed:
            return None
        if cursor is None:
            return [
                dict(
                    event="connection.established",
                    version=db.scalar(select(func.max(Event.id))) or 0,
                    data={"refresh": True},
                )
            ]
        stmt = select(Event).where(Event.room == room, Event.id > cursor).order_by(Event.id).limit(100)
        return [dict(event=e.name, offer_id=e.offer_id, version=e.id, data=e.data) for e in db.scalars(stmt)]


@ws_router.websocket("/ws/rooms/{room_id}")
async def room_websocket(websocket: WebSocket, room_id: str):
    token = websocket.cookies.get(SESSION_COOKIE_NAME)
    if not token or websocket.headers.get("origin") not in get_settings().CORS_ORIGINS:
        await websocket.close(code=1008)
        return
    cursor = None
    try:
        while True:
            events = await run_in_threadpool(read, token, room_id, cursor)
            if events is None:
                await websocket.close(code=1008)
                return
            if cursor is None:
                await websocket.accept()
            for item in events:
                cursor = item["version"]
                await websocket.send_json(dict(item, room_id=room_id))
            try:
                msg = await asyncio.wait_for(websocket.receive_text(), 1)
                if msg == "ping":
                    await websocket.send_json(
                        {"event": "pong", "room_id": room_id, "version": cursor, "data": {}}
                    )
                await asyncio.sleep(0.2)
            except asyncio.TimeoutError:
                pass
    except WebSocketDisconnect:
        return
