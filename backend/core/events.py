"""Simple async event bus"""
import asyncio
from typing import Callable, Dict, List


class EventBus:
    def __init__(self):
        self._handlers: Dict[str, List[Callable]] = {}
        self._queue: asyncio.Queue = asyncio.Queue()
        self._task = None

    async def start(self):
        self._task = asyncio.create_task(self._loop())

    async def stop(self):
        if self._task:
            self._task.cancel()

    def on(self, event: str, handler: Callable):
        self._handlers.setdefault(event, []).append(handler)

    async def emit(self, event: str, data: dict = None):
        await self._queue.put((event, data or {}))

    async def _loop(self):
        while True:
            try:
                event, data = await self._queue.get()
                for h in self._handlers.get(event, []):
                    try:
                        if asyncio.iscoroutinefunction(h):
                            await h(data)
                        else:
                            h(data)
                    except Exception:
                        pass
            except asyncio.CancelledError:
                break


event_bus = EventBus()
