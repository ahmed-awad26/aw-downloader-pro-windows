"""
WebSocket Manager — broadcasts real-time events to all connected clients
"""
import asyncio
import json
import uuid
from typing import Dict, Set
from fastapi import WebSocket


class WSManager:
    def __init__(self):
        self._clients: Dict[str, WebSocket] = {}
        self._lock = asyncio.Lock()

    async def connect(self, ws: WebSocket) -> str:
        await ws.accept()
        cid = str(uuid.uuid4())[:8]
        async with self._lock:
            self._clients[cid] = ws
        await self.send_to(cid, {"type": "connected", "client_id": cid})
        return cid

    def disconnect(self, cid: str):
        self._clients.pop(cid, None)

    async def send_to(self, cid: str, data: dict):
        ws = self._clients.get(cid)
        if ws:
            try:
                await ws.send_text(json.dumps(data))
            except Exception:
                self.disconnect(cid)

    async def broadcast(self, data: dict):
        if not self._clients:
            return
        msg = json.dumps(data)
        dead = []
        for cid, ws in list(self._clients.items()):
            try:
                await ws.send_text(msg)
            except Exception:
                dead.append(cid)
        for cid in dead:
            self.disconnect(cid)

    async def handle_message(self, cid: str, msg: dict):
        """Handle incoming WS messages from client"""
        mtype = msg.get("type", "")
        if mtype == "ping":
            await self.send_to(cid, {"type": "pong"})
        elif mtype == "subscribe":
            pass  # future: topic subscriptions

    @property
    def client_count(self) -> int:
        return len(self._clients)


ws_manager = WSManager()
