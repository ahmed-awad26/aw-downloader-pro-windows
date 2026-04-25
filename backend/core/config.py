"""
Core configuration — reads from .config file and environment
"""
import os
import sys
import json
from pathlib import Path
from dataclasses import dataclass, field, asdict
from typing import Optional

BASE_DIR    = Path(__file__).parent.parent.parent
CONFIG_DIR  = BASE_DIR / "config"
CONFIG_FILE = CONFIG_DIR / "awdl.json"
CONFIG_DIR.mkdir(parents=True, exist_ok=True)

IS_WINDOWS = sys.platform == "win32"


def _default_download_root() -> str:
    """Pick a sensible download directory for each platform."""
    if IS_WINDOWS:
        candidates = [
            Path(os.environ.get("USERPROFILE", "")) / "Downloads" / "AW-DL",
            Path(os.environ.get("HOMEDRIVE", "C:") + os.environ.get("HOMEPATH", "\\Users\\User")) / "Downloads" / "AW-DL",
            Path("C:/Users/Public/Downloads/AW-DL"),
        ]
    else:
        candidates = [
            Path.home() / "Downloads" / "AW-DL",
            Path.home() / "downloads"  / "AW-DL",
        ]
    for c in candidates:
        if c.parent.is_dir():
            return str(c)
    return str(BASE_DIR / "downloads")


@dataclass
class Config:
    # Paths
    download_root:      str = ""
    web_port:           int = 8765
    web_autostart:      bool = False

    # Download engine
    concurrent_frags:   int = 4
    retries:            int = 10
    fragment_retries:   int = 20
    retry_sleep:        int = 5
    max_concurrent_jobs:int = 3
    merge_format:       str = "mp4"
    output_template:    str = "%(title)s [%(id)s].%(ext)s"

    # Metadata
    embed_metadata:     bool = True
    embed_thumbnail:    bool = False
    write_thumbnail:    bool = False
    embed_subs:         bool = False
    sub_langs:          str  = "en,ar"
    write_description:  bool = False

    # Network
    rate_limit:         str  = ""
    proxy:              str  = ""
    cookies_file:       str  = ""
    cookies_browser:    str  = ""
    sleep_interval:     str  = ""
    max_sleep_interval: str  = ""

    # Features
    sponsorblock:       bool = False
    geo_bypass:         bool = False
    prefer_free_fmts:   bool = False
    keep_video:         bool = False
    clean_junk:         bool = True
    notifications:      bool = True
    playlist_start:     str  = ""
    playlist_end:       str  = ""
    date_after:         str  = ""
    date_before:        str  = ""
    no_playlist:        bool = False

    # AI Classifier
    ai_classify:        bool = False
    ytdl_api_key:       str  = ""

    # Security
    access_token:       str  = ""
    require_auth:       bool = False

    def __post_init__(self):
        if not self.download_root:
            self.download_root = _default_download_root()

    def save(self):
        CONFIG_FILE.write_text(json.dumps(asdict(self), indent=2))

    @classmethod
    def load(cls) -> "Config":
        instance = cls()
        if CONFIG_FILE.exists():
            try:
                data = json.loads(CONFIG_FILE.read_text())
                for k, v in data.items():
                    if hasattr(instance, k):
                        setattr(instance, k, v)
            except Exception:
                pass
        Path(instance.download_root).mkdir(parents=True, exist_ok=True)
        return instance

    def to_dict(self) -> dict:
        return asdict(self)


cfg = Config.load()
