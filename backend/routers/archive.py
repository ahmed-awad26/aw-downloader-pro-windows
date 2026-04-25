"""Archive router — master archive management + ZIP export"""
import os, zipfile, io
from pathlib import Path
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from core.config import cfg

router = APIRouter()

def arc_path() -> Path:
    return Path(cfg.download_root) / ".master_archive"

@router.get("/count")
async def archive_count():
    p = arc_path()
    count = 0
    if p.exists():
        with open(p) as f: count = sum(1 for _ in f)
    return {"count": count}

@router.get("/entries")
async def archive_entries(limit: int = 100, offset: int = 0):
    p = arc_path()
    if not p.exists():
        return {"entries": [], "total": 0}
    lines = p.read_text().splitlines()
    total = len(lines)
    return {"entries": lines[offset:offset+limit], "total": total}

@router.delete("/clear")
async def clear_archive():
    p = arc_path()
    if p.exists(): p.unlink()
    return {"cleared": True}

@router.get("/export")
async def export_archive():
    """Download the master archive as a text file."""
    p = arc_path()
    if not p.exists():
        content = b""
    else:
        content = p.read_bytes()
    return StreamingResponse(
        io.BytesIO(content),
        media_type="text/plain",
        headers={"Content-Disposition": "attachment; filename=master_archive.txt"},
    )

@router.get("/download-zip")
async def download_as_zip():
    """Stream the entire download folder as a ZIP."""
    root = Path(cfg.download_root)
    def generate():
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
            for f in root.rglob("*"):
                if f.is_file() and not f.name.startswith("."):
                    zf.write(f, f.relative_to(root))
                    buf.seek(0)
                    data = buf.read()
                    buf.seek(0); buf.truncate()
                    yield data
        buf.seek(0)
        yield buf.read()
    return StreamingResponse(
        generate(),
        media_type="application/zip",
        headers={"Content-Disposition": "attachment; filename=awdl_archive.zip"},
    )
