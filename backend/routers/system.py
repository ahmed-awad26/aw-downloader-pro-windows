"""System router — cross-platform, Windows-optimised"""
import os, subprocess, re, asyncio, sys, socket
from pathlib import Path
from fastapi import APIRouter
from core.config import cfg

router = APIRouter()

IS_WINDOWS = sys.platform == "win32"


def run_sync(cmd):
    try:
        return subprocess.check_output(
            cmd, stderr=subprocess.DEVNULL, text=True, timeout=5,
            creationflags=subprocess.CREATE_NO_WINDOW if IS_WINDOWS else 0,
        ).strip().splitlines()[0]
    except Exception:
        return "not found"


def get_local_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("1.1.1.1", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "localhost"


def get_python_cmd():
    """Return the right python command name for the platform."""
    return "python" if IS_WINDOWS else "python3"


@router.get("")
async def system_info():
    from core.queue_manager import download_queue
    root = Path(cfg.download_root)
    total = sum(f.stat().st_size for f in root.rglob("*") if f.is_file()) if root.exists() else 0

    def fmt(b):
        for u in ["B", "KB", "MB", "GB"]:
            if b < 1024:
                return f"{b:.1f} {u}"
            b /= 1024
        return f"{b:.1f} GB"

    ip = get_local_ip()
    py_cmd = get_python_cmd()
    return {
        "ytdlp":   run_sync(["yt-dlp", "--version"]),
        "ffmpeg":  run_sync(["ffmpeg", "-version"]),
        "python":  run_sync([py_cmd, "--version"]),
        "ip":      ip,
        "web_url": f"http://{ip}:{cfg.web_port}",
        "web_url_local": f"http://localhost:{cfg.web_port}",
        "disk_used": fmt(total),
        "disk_used_bytes": total,
        "download_root": cfg.download_root,
        "platform": sys.platform,
        "active_jobs": len([j for j in download_queue.get_all() if j["status"] in ("running", "queued")]),
        "total_jobs":  len(download_queue.get_all()),
        "settings": cfg.to_dict(),
    }
