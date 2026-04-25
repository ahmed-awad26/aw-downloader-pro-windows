"""
Download Queue Manager — async, parallel, priority-aware
"""
import asyncio
import time
import uuid
import re
import os
import signal
from enum import Enum
from dataclasses import dataclass, field
from typing import Dict, List, Optional, AsyncIterator
from pathlib import Path

from core.config import cfg
from core.ws_manager import ws_manager


class JobStatus(str, Enum):
    QUEUED    = "queued"
    RUNNING   = "running"
    PAUSED    = "paused"
    DONE      = "done"
    ERROR     = "error"
    CANCELLED = "cancelled"


@dataclass
class DownloadJob:
    id:           str
    url:          str
    url_type:     str
    quality:      str
    dl_mode:      str
    out_dir:      str
    options:      dict = field(default_factory=dict)
    custom_pl:    str = ""

    status:       JobStatus = JobStatus.QUEUED
    progress:     float = 0.0
    speed:        str = "--"
    eta:          str = "--"
    current_file: str = ""
    downloaded:   int = 0
    skipped:      int = 0
    errors:       int = 0
    log:          List[str] = field(default_factory=list)
    pid:          Optional[int] = None
    start_time:   Optional[float] = None
    end_time:     Optional[float] = None
    returncode:   Optional[int] = None

    # Probe data
    title:        str = ""
    duration:     str = ""
    thumbnail:    str = ""
    formats:      List[dict] = field(default_factory=list)

    def elapsed(self) -> float:
        if not self.start_time:
            return 0.0
        end = self.end_time or time.time()
        return end - self.start_time

    def to_dict(self, include_log=False) -> dict:
        d = {
            "id": self.id, "url": self.url, "url_type": self.url_type,
            "quality": self.quality, "dl_mode": self.dl_mode,
            "out_dir": self.out_dir, "status": self.status.value,
            "progress": round(self.progress, 1), "speed": self.speed,
            "eta": self.eta, "current_file": self.current_file,
            "downloaded": self.downloaded, "skipped": self.skipped,
            "errors": self.errors, "pid": self.pid,
            "start_time": self.start_time, "end_time": self.end_time,
            "elapsed": round(self.elapsed(), 1),
            "title": self.title, "duration": self.duration,
            "thumbnail": self.thumbnail,
        }
        if include_log:
            d["log"] = self.log[-300:]
        return d


ANSI = re.compile(r'\033\[[0-9;]*[a-zA-Z]')

def strip_ansi(s: str) -> str:
    return ANSI.sub('', s)


class DownloadQueue:
    def __init__(self):
        self._jobs: Dict[str, DownloadJob] = {}
        self._queue: asyncio.Queue = asyncio.Queue()
        self._workers: List[asyncio.Task] = []
        self._running = False

    async def start(self):
        self._running = True
        n = cfg.max_concurrent_jobs
        self._workers = [
            asyncio.create_task(self._worker(i)) for i in range(n)
        ]

    async def stop(self):
        self._running = False
        for w in self._workers:
            w.cancel()

    def get_all(self) -> List[dict]:
        return [j.to_dict() for j in self._jobs.values()]

    def get_job(self, jid: str) -> Optional[DownloadJob]:
        return self._jobs.get(jid)

    def get_log(self, jid: str) -> List[str]:
        j = self._jobs.get(jid)
        return j.log[-400:] if j else []

    async def enqueue(
        self, url: str, quality: str, dl_mode: str,
        options: dict = None, custom_pl: str = ""
    ) -> str:
        from core.url_detector import detect_url_type
        jid = "job_" + str(uuid.uuid4())[:8]
        url_type = detect_url_type(url)

        root = cfg.download_root
        safe = re.sub(r'[^\w\-]', '_', re.sub(r'https?://(www\.)?', '', url))[:48]

        # Platform-aware folder structure
        if url_type == "channel":
            ch_name = safe.replace("youtube_com_", "").replace("@","")
            out_dir = str(Path(root) / "YouTube" / ch_name)
        elif url_type in ("playlist", "video"):
            out_dir = str(Path(root) / "YouTube" / safe)
        elif url_type == "facebook":
            out_dir = str(Path(root) / "Facebook" / safe)
        else:
            out_dir = str(Path(root) / safe)

        Path(out_dir).mkdir(parents=True, exist_ok=True)

        job = DownloadJob(
            id=jid, url=url, url_type=url_type, quality=quality,
            dl_mode=dl_mode, out_dir=out_dir,
            options=options or {}, custom_pl=custom_pl,
        )
        self._jobs[jid] = job
        await self._queue.put(jid)
        await ws_manager.broadcast({"type": "job_added", "job": job.to_dict()})
        return jid

    async def cancel(self, jid: str) -> bool:
        job = self._jobs.get(jid)
        if not job:
            return False
        if job.pid:
            try:
                os.kill(job.pid, signal.SIGTERM)
            except Exception:
                pass
        job.status = JobStatus.CANCELLED
        job.end_time = time.time()
        await ws_manager.broadcast({"type": "job_update", "job": job.to_dict()})
        return True

    async def _worker(self, worker_id: int):
        while self._running:
            try:
                jid = await asyncio.wait_for(self._queue.get(), timeout=1.0)
            except asyncio.TimeoutError:
                continue
            except asyncio.CancelledError:
                break

            job = self._jobs.get(jid)
            if not job or job.status == JobStatus.CANCELLED:
                continue

            await self._run_job(job)

    async def _run_job(self, job: DownloadJob):
        job.status = JobStatus.RUNNING
        job.start_time = time.time()
        await ws_manager.broadcast({"type": "job_update", "job": job.to_dict()})

        try:
            cmd = self._build_cmd(job)
            proc = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.STDOUT,
                env=os.environ.copy(),
            )
            job.pid = proc.pid

            async for line in self._read_lines(proc.stdout):
                clean = strip_ansi(line)
                job.log.append(clean)
                if len(job.log) > 600:
                    job.log = job.log[-500:]
                self._parse_line(job, clean)
                # Broadcast progress every ~0.5s via throttle
                if len(job.log) % 5 == 0:
                    await ws_manager.broadcast({"type": "job_progress", "job": job.to_dict()})

            await proc.wait()
            job.returncode = proc.returncode
            job.status = JobStatus.DONE if proc.returncode == 0 else JobStatus.ERROR
            job.progress = 100.0 if proc.returncode == 0 else job.progress
            job.end_time = time.time()

            if cfg.clean_junk:
                self._clean_junk(job.out_dir)

            if cfg.notifications:
                self._send_notification(job)

        except Exception as e:
            job.status = JobStatus.ERROR
            job.log.append(f"[internal] {e}")
            job.end_time = time.time()

        await ws_manager.broadcast({"type": "job_done", "job": job.to_dict()})

    @staticmethod
    async def _read_lines(stream) -> AsyncIterator[str]:
        while True:
            line = await stream.readline()
            if not line:
                break
            yield line.decode("utf-8", errors="replace").rstrip()

    @staticmethod
    def _parse_line(job: DownloadJob, line: str):
        m = re.search(r'\[download\]\s+(\d+\.?\d*)%', line)
        if m:
            job.progress = min(100.0, float(m.group(1)))
        if re.search(r'\[download\] Destination:', line):
            job.current_file = os.path.basename(line.split("Destination:")[-1].strip())
        if re.search(r'has already been downloaded', line):
            job.skipped += 1
        if re.search(r'^\[download\] 100', line):
            job.downloaded += 1
            job.progress = 100.0
        if re.search(r'^ERROR', line):
            job.errors += 1
        m2 = re.search(r'ETA\s+(\d+:\d+)', line)
        if m2:
            job.eta = m2.group(1)
        m3 = re.search(r'at\s+([\d.]+[KMG]iB/s)', line)
        if m3:
            job.speed = m3.group(1)

    def _build_cmd(self, job: DownloadJob) -> List[str]:
        from core.cmd_builder import build_ytdlp_cmd
        return build_ytdlp_cmd(job, cfg)

    @staticmethod
    def _clean_junk(out_dir: str):
        import glob
        for pat in ["*.webp", "*.json", "*.description", "*.part"]:
            for f in glob.glob(os.path.join(out_dir, pat)):
                try:
                    os.remove(f)
                except Exception:
                    pass

    @staticmethod
    def _send_notification(job: DownloadJob):
        try:
            import subprocess
            status = "Complete" if job.status == JobStatus.DONE else "Failed"
            subprocess.Popen(
                ["termux-notification", "--title", f"AW Downloader — {status}",
                 "--content", job.current_file or job.url[:50]],
                stderr=subprocess.DEVNULL,
            )
        except Exception:
            pass


download_queue = DownloadQueue()
