"""URL detector & yt-dlp command builder"""
import re
import os
from pathlib import Path
from typing import List, TYPE_CHECKING

if TYPE_CHECKING:
    from core.queue_manager import DownloadJob
    from core.config import Config


def detect_url_type(url: str) -> str:
    if re.search(r'youtube\.com/(@[^/?]+|channel/|c/|user/)', url): return "channel"
    if re.search(r'youtube\.com/playlist\?list=|list=PL[A-Za-z0-9_-]+', url): return "playlist"
    if re.search(r'youtube\.com/watch\?|youtube\.com/shorts/|youtu\.be/', url): return "video"
    if re.search(r'facebook\.com/(watch|videos|reel|profile|groups|pages)', url): return "facebook"
    if re.search(r'fb\.watch/', url): return "facebook"
    if re.search(r'instagram\.com/(reel|p|tv)/', url): return "instagram"
    if re.search(r'tiktok\.com/@.+/video/', url): return "tiktok"
    if re.search(r'twitter\.com|x\.com', url): return "twitter"
    if re.search(r'vimeo\.com/\d+', url): return "vimeo"
    if re.search(r'drive\.google\.com|docs\.google\.com.*export', url): return "gdrive"
    if re.search(r'dropbox\.com/(s|sh|scl)/', url): return "dropbox"
    if re.search(r'mega\.nz|mega\.co\.nz', url): return "mega"
    if re.search(r'mediafire\.com/(file|download)/', url): return "mediafire"
    if re.search(r'4shared\.com/(file|download|zip)/', url): return "fourshared"
    if re.search(r'1drv\.ms|onedrive\.live\.com', url): return "onedrive"
    if re.search(r'gofile\.io|pixeldrain\.com|sendspace\.com|wetransfer\.com', url): return "fileshare"
    if re.search(r'\.(zip|rar|7z|gz|pdf|mp3|wav|flac|aac|ogg|apk|exe|dmg|iso|docx?|xlsx?|epub|mobi)([?#]|$)', url, re.I): return "directfile"
    return "other"


IS_FILE_HOST = {"gdrive","dropbox","mega","mediafire","fourshared","onedrive","fileshare","directfile"}
IS_SOCIAL    = {"video","playlist","channel","facebook","instagram","tiktok","twitter","vimeo","other"}


def build_ytdlp_cmd(job: "DownloadJob", config: "Config") -> List[str]:
    """Build the complete yt-dlp command from job + global config + per-job options."""
    o   = job.options or {}
    url = job.url.strip()

    def opt(key: str, fallback: str = "") -> str:
        return str(o.get(key) or getattr(config, key, None) or fallback)

    quality_map = {
        "best":  "bestvideo+bestaudio/best",
        "2160":  "bestvideo[height<=2160]+bestaudio/best[height<=2160]",
        "1080":  "bestvideo[height<=1080]+bestaudio/best[height<=1080]",
        "720":   "bestvideo[height<=720]+bestaudio/best[height<=720]",
        "480":   "bestvideo[height<=480]+bestaudio/best[height<=480]",
        "360":   "bestvideo[height<=360]+bestaudio/best[height<=360]",
        "mp3":   "bestaudio/best",
        "m4a":   "bestaudio/best",
        "flac":  "bestaudio/best",
    }
    fmt = quality_map.get(job.quality, "bestvideo[height<=1080]+bestaudio/best[height<=1080]")
    audio_only = job.quality in ("mp3", "m4a", "flac")

    master_arc = str(Path(config.download_root) / ".master_archive")
    out_tmpl_base = "%(title)s.%(ext)s" if audio_only else opt("output_template", "%(title)s [%(id)s].%(ext)s")
    out_tmpl = os.path.join(job.out_dir, out_tmpl_base)

    args = [
        "yt-dlp",
        "--ignore-errors", "--no-abort-on-error", "--continue",
        "--download-archive", master_arc,
        "--newline",
        "--retries",           opt("retries", "10"),
        "--fragment-retries",  opt("fragment_retries", "20"),
        "--retry-sleep",       opt("retry_sleep", "5"),
        "--concurrent-fragments", opt("concurrent_frags", "4"),
        "-o", out_tmpl,
    ]

    if audio_only:
        args += ["-x", "--audio-format", job.quality, "--audio-quality", "0"]
        if opt("keep_video") == "True": args += ["--keep-video"]
    else:
        args += ["-f", fmt, "--merge-output-format", opt("merge_format", "mp4")]
        if opt("prefer_free_fmts") in ("True","1","true"): args += ["--prefer-free-formats"]

    if opt("embed_metadata") in ("True","1","true"): args += ["--add-metadata"]
    if opt("embed_thumbnail") in ("True","1","true") and not audio_only: args += ["--embed-thumbnail"]
    if opt("write_thumbnail") in ("True","1","true"): args += ["--write-thumbnail"]
    if opt("embed_subs") in ("True","1","true"):
        args += ["--write-subs", "--embed-subs", "--sub-langs", opt("sub_langs", "en,ar")]
    if opt("write_description") in ("True","1","true"): args += ["--write-description"]

    rate = opt("rate_limit")
    if rate: args += ["--limit-rate", rate]
    proxy = opt("proxy")
    if proxy: args += ["--proxy", proxy]
    ck = opt("cookies_file")
    if ck and os.path.exists(ck): args += ["--cookies", ck]
    ckb = opt("cookies_browser")
    if ckb: args += ["--cookies-from-browser", ckb]

    if opt("geo_bypass") in ("True","1","true"): args += ["--geo-bypass"]
    if opt("sponsorblock") in ("True","1","true"):
        args += ["--sponsorblock-remove", "sponsor,intro,outro,selfpromo"]
    if opt("no_playlist") in ("True","1","true"): args += ["--no-playlist"]

    date_after  = opt("date_after")
    date_before = opt("date_before")
    if date_after: args  += ["--dateafter",  date_after]
    if date_before: args += ["--datebefore", date_before]

    pl_start = opt("playlist_start")
    pl_end   = opt("playlist_end")
    if pl_start: args += ["--playlist-start", pl_start]
    if pl_end:   args += ["--playlist-end",   pl_end]

    sleep_iv   = opt("sleep_interval")
    max_sleep  = opt("max_sleep_interval")
    if sleep_iv:  args += ["--sleep-interval",     sleep_iv]
    if max_sleep: args += ["--max-sleep-interval",  max_sleep]

    # Channel routing
    if job.url_type == "channel":
        mode = job.dl_mode
        if mode == "uploads":   return args + [url.rstrip("/") + "/videos"]
        if mode == "playlists": return args + ["--yes-playlist", url.rstrip("/") + "/playlists"]
        if mode == "latest":
            cutoff = o.get("date_after") or "today-30days"
            if "--dateafter" not in args: args += ["--dateafter", cutoff]
            return args + [url.rstrip("/") + "/videos"]
        if mode == "custom_playlist" and job.custom_pl:
            return args + [job.custom_pl]
        return args + [url.rstrip("/") + "/videos"]

    if job.url_type == "playlist":
        return args + [url]

    # File hosts
    if job.url_type in IS_FILE_HOST:
        file_args = ["yt-dlp", "--ignore-errors", "--retries", "5", "--newline",
                     "-o", os.path.join(job.out_dir, "%(title)s.%(ext)s"), url]
        if job.url_type == "gdrive":
            fid = re.search(r'/file/d/([^/?]+)', url)
            if fid:
                direct = f"https://drive.usercontent.google.com/download?id={fid.group(1)}&export=download&confirm=t"
                return ["curl", "-L", "--retry", "5", "-C", "-", "-o",
                        os.path.join(job.out_dir, fid.group(1)), direct]
        if job.url_type == "dropbox":
            url = re.sub(r'dl=0', 'dl=1', url)
            if 'dl=' not in url: url += '?dl=1'
            return ["curl", "-L", "--retry", "5", "-C", "-", "-O", "--output-dir", job.out_dir, url]
        return file_args

    return args + [url]


async def probe_url(url: str) -> dict:
    """Run yt-dlp --dump-json to get video/playlist info before downloading."""
    import asyncio
    try:
        proc = await asyncio.create_subprocess_exec(
            "yt-dlp", "--dump-single-json", "--no-warnings",
            "--no-playlist", "--flat-playlist",
            url,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=30)
        if proc.returncode == 0 and stdout.strip():
            import json
            data = json.loads(stdout)
            formats = data.get("formats", [])
            # Summarize available formats
            fmt_summary = []
            seen_heights = set()
            for f in reversed(formats):
                h = f.get("height")
                if h and h not in seen_heights:
                    seen_heights.add(h)
                    fmt_summary.append({
                        "id": f.get("format_id",""),
                        "height": h,
                        "ext": f.get("ext",""),
                        "fps": f.get("fps",""),
                        "filesize": f.get("filesize") or f.get("filesize_approx"),
                    })
            return {
                "ok": True,
                "title":     data.get("title",""),
                "duration":  data.get("duration_string") or str(data.get("duration","--")),
                "thumbnail": data.get("thumbnail",""),
                "uploader":  data.get("uploader",""),
                "view_count":data.get("view_count"),
                "like_count":data.get("like_count"),
                "upload_date":data.get("upload_date",""),
                "formats":   fmt_summary[:10],
                "url_type":  detect_url_type(url),
            }
    except asyncio.TimeoutError:
        return {"ok": False, "error": "Probe timed out"}
    except Exception as e:
        return {"ok": False, "error": str(e)}
    return {"ok": False, "error": "No data"}
