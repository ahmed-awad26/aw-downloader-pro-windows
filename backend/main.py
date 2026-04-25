"""
AW Downloader Pro — FastAPI Backend (Windows Edition)
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import uvicorn
import asyncio
import json
import sys
from pathlib import Path
from contextlib import asynccontextmanager

from routers import downloads, settings, library, system, archive, classifier
from routers import windows_sys
from core.config import cfg
from core.ws_manager import ws_manager
from core.queue_manager import download_queue
from core.events import event_bus


@asynccontextmanager
async def lifespan(app: FastAPI):
    await download_queue.start()
    await event_bus.start()
    print(f"[AW Pro] Backend ready on port {cfg.web_port}")
    yield
    await download_queue.stop()
    await event_bus.stop()


app = FastAPI(
    title="AW Downloader Pro",
    version="5.1.0",
    lifespan=lifespan,
    docs_url="/api/docs",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(downloads.router,    prefix="/api/downloads",    tags=["downloads"])
app.include_router(settings.router,     prefix="/api/settings",     tags=["settings"])
app.include_router(library.router,      prefix="/api/library",      tags=["library"])
app.include_router(windows_sys.router,  prefix="/api/windows",      tags=["windows"])  # replaces /api/termux
app.include_router(system.router,       prefix="/api/system",       tags=["system"])
app.include_router(archive.router,      prefix="/api/archive",      tags=["archive"])
app.include_router(classifier.router,   prefix="/api/classifier",   tags=["classifier"])


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    client_id = await ws_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)
            await ws_manager.handle_message(client_id, msg)
    except WebSocketDisconnect:
        ws_manager.disconnect(client_id)
    except Exception:
        ws_manager.disconnect(client_id)


# Serve built frontend
frontend_dist = Path(__file__).parent.parent / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/assets", StaticFiles(directory=str(frontend_dist / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path.startswith("ws"):
            raise HTTPException(404)
        return FileResponse(str(frontend_dist / "index.html"))
else:
    @app.get("/")
    async def root():
        return {"status": "ok", "message": "AW Downloader Pro API (Windows)", "version": "5.1.0"}


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=cfg.web_port,
        reload=False,
        workers=1,
        log_level="warning",
    )
