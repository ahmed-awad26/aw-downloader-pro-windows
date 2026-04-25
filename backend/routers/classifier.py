"""AI Classifier — smart file organization via yt-dlp search"""
import asyncio, os, re, shutil
from pathlib import Path
from fastapi import APIRouter, BackgroundTasks
from core.config import cfg
from core.cmd_builder import detect_url_type
from core.ws_manager import ws_manager

router = APIRouter()
_classify_running = False


async def search_youtube_for_file(filename: str) -> dict:
    """Search YouTube for a video matching the filename."""
    # Strip extension and ID brackets
    clean = re.sub(r'\[.*?\]', '', filename)
    clean = re.sub(r'\.(mp4|mkv|webm|mp3|m4a|flac)$', '', clean, flags=re.I).strip()
    if not clean:
        return {}
    try:
        proc = await asyncio.create_subprocess_exec(
            "yt-dlp",
            "--dump-single-json", "--no-warnings", "--no-playlist",
            f"ytsearch1:{clean}",
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        stdout, _ = await asyncio.wait_for(proc.communicate(), timeout=20)
        if stdout.strip():
            import json
            data = json.loads(stdout)
            entries = data.get("entries", [data])
            if entries:
                e = entries[0]
                return {
                    "found": True,
                    "title":    e.get("title", ""),
                    "channel":  e.get("uploader", "") or e.get("channel", ""),
                    "playlist": e.get("playlist", ""),
                    "url":      e.get("webpage_url", ""),
                    "id":       e.get("id", ""),
                }
    except Exception:
        pass
    return {"found": False}


async def classify_files(root: Path):
    """Scan for unorganized files and suggest/apply structure."""
    global _classify_running
    _classify_running = True
    results = []

    # Find media files not in platform folders
    platform_dirs = {"YouTube", "Facebook", "Instagram", "TikTok", "Other"}
    for f in root.rglob("*"):
        if not f.is_file():
            continue
        if f.suffix.lower() not in {".mp4",".mkv",".webm",".mp3",".m4a",".flac",".wav"}:
            continue
        if f.name.startswith("."):
            continue
        # Check if already organized
        parts = f.relative_to(root).parts
        if parts[0] in platform_dirs:
            continue

        await ws_manager.broadcast({
            "type": "classifier_progress",
            "file": f.name,
            "message": f"Analyzing: {f.name[:50]}"
        })

        info = await search_youtube_for_file(f.stem)
        if info.get("found"):
            channel = re.sub(r'[/\\:*?"<>|]', '_', info["channel"])[:40] or "Unknown"
            playlist = re.sub(r'[/\\:*?"<>|]', '_', info.get("playlist",""))[:40]
            dest_dir = root / "YouTube" / channel
            if playlist:
                dest_dir = dest_dir / playlist
            dest_dir.mkdir(parents=True, exist_ok=True)
            new_path = dest_dir / f.name
            results.append({
                "file": f.name,
                "from": str(f.relative_to(root)),
                "to":   str(new_path.relative_to(root)),
                "channel": info["channel"],
                "playlist": info.get("playlist",""),
                "url": info.get("url",""),
            })

    _classify_running = False
    await ws_manager.broadcast({"type": "classifier_done", "results": results})
    return results


@router.post("/scan")
async def scan_and_classify(background_tasks: BackgroundTasks, apply: bool = False):
    """Scan downloads for unorganized files. Set apply=true to move them."""
    root = Path(cfg.download_root)
    if not root.exists():
        return {"error": "Download root not found"}
    background_tasks.add_task(_do_classify, root, apply)
    return {"started": True, "apply": apply}


async def _do_classify(root: Path, apply: bool):
    results = await classify_files(root)
    if apply:
        for r in results:
            src = root / r["from"]
            dst = root / r["to"]
            try:
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.move(str(src), str(dst))
            except Exception:
                pass


@router.get("/status")
async def classify_status():
    return {"running": _classify_running}
