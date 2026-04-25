"""Library router — file browser + media streaming"""
import os
import shutil
import mimetypes
from pathlib import Path
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse, FileResponse
from core.config import cfg

router = APIRouter()

VIDEO_EXTS = {".mp4",".mkv",".webm",".avi",".mov",".flv",".m4v"}
AUDIO_EXTS = {".mp3",".m4a",".flac",".wav",".ogg",".aac",".opus"}
IMAGE_EXTS = {".jpg",".jpeg",".png",".webp",".gif"}


def fmt_size(b: int) -> str:
    b = int(b or 0)
    for unit in ["B","KB","MB","GB","TB"]:
        if b < 1024: return f"{b:.1f} {unit}" if unit!="B" else f"{b} B"
        b /= 1024
    return f"{b:.1f} TB"


def scan_folder(root: Path, depth: int = 0) -> dict:
    result = {"name": root.name, "path": str(root.relative_to(Path(cfg.download_root))),
              "type": "folder", "children": [], "files": [], "total_size": 0}
    if not root.exists():
        return result
    for item in sorted(root.iterdir()):
        if item.name.startswith("."):
            continue
        if item.is_dir() and depth < 3:
            sub = scan_folder(item, depth + 1)
            result["total_size"] += sub["total_size"]
            result["children"].append(sub)
        elif item.is_file():
            ext = item.suffix.lower()
            if ext in (".log",): continue
            sz = item.stat().st_size
            result["total_size"] += sz
            ftype = "video" if ext in VIDEO_EXTS else "audio" if ext in AUDIO_EXTS else "image" if ext in IMAGE_EXTS else "other"
            result["files"].append({
                "name": item.name,
                "path": str(item.relative_to(Path(cfg.download_root))),
                "size": sz, "size_h": fmt_size(sz),
                "ext": ext.lstrip("."), "type": ftype,
            })
    result["total_size_h"] = fmt_size(result["total_size"])
    result["file_count"] = len(result["files"]) + sum(c["file_count"] for c in result["children"])
    return result


@router.get("")
async def list_library():
    root = Path(cfg.download_root)
    if not root.exists():
        return []
    items = []
    for d in sorted(root.iterdir()):
        if d.name.startswith(".") or not d.is_dir():
            continue
        items.append(scan_folder(d))
    return items


@router.get("/disk")
async def disk_usage():
    root = Path(cfg.download_root)
    total = sum(f.stat().st_size for f in root.rglob("*") if f.is_file()) if root.exists() else 0
    try:
        stat = shutil.disk_usage(str(root))
        return {"used": fmt_size(total), "used_bytes": total,
                "free": fmt_size(stat.free), "total": fmt_size(stat.total)}
    except Exception:
        return {"used": fmt_size(total), "used_bytes": total}


@router.delete("/folder/{folder_name:path}")
async def delete_folder(folder_name: str):
    fpath = Path(cfg.download_root) / folder_name
    if not fpath.exists():
        raise HTTPException(404, "Not found")
    if not str(fpath).startswith(cfg.download_root):
        raise HTTPException(403, "Forbidden")
    shutil.rmtree(fpath)
    return {"deleted": True}


@router.get("/stream/{file_path:path}")
async def stream_file(file_path: str):
    """Stream video/audio/image for in-browser playback."""
    full = Path(cfg.download_root) / file_path
    if not full.exists():
        raise HTTPException(404, "File not found")
    if not str(full).startswith(cfg.download_root):
        raise HTTPException(403, "Forbidden")
    mime, _ = mimetypes.guess_type(str(full))
    return FileResponse(str(full), media_type=mime or "application/octet-stream",
                        headers={"Accept-Ranges": "bytes"})
