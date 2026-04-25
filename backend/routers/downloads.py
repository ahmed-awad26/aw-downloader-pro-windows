"""Downloads API router"""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from core.queue_manager import download_queue
from core.cmd_builder import probe_url, detect_url_type

router = APIRouter()


class DownloadRequest(BaseModel):
    url: str
    quality: str = "1080"
    dl_mode: str = "uploads"
    custom_pl_url: str = ""
    options: Dict[str, Any] = {}


class BulkDownloadRequest(BaseModel):
    urls: List[str]
    quality: str = "1080"
    dl_mode: str = "uploads"
    options: Dict[str, Any] = {}


@router.post("/start")
async def start_download(req: DownloadRequest):
    url = req.url.strip()
    if not url:
        raise HTTPException(400, "URL required")
    jid = await download_queue.enqueue(
        url=url, quality=req.quality, dl_mode=req.dl_mode,
        options=req.options, custom_pl=req.custom_pl_url,
    )
    return {"job_id": jid, "status": "queued"}


@router.post("/bulk")
async def bulk_download(req: BulkDownloadRequest):
    job_ids = []
    for url in req.urls:
        url = url.strip()
        if not url:
            continue
        jid = await download_queue.enqueue(
            url=url, quality=req.quality, dl_mode=req.dl_mode,
            options=req.options,
        )
        job_ids.append(jid)
    return {"job_ids": job_ids, "count": len(job_ids)}


@router.get("/jobs")
async def list_jobs():
    return download_queue.get_all()


@router.get("/jobs/{job_id}")
async def get_job(job_id: str):
    j = download_queue.get_job(job_id)
    if not j:
        raise HTTPException(404, "Job not found")
    return j.to_dict(include_log=True)


@router.get("/jobs/{job_id}/log")
async def get_log(job_id: str):
    return {"log": download_queue.get_log(job_id)}


@router.post("/jobs/{job_id}/cancel")
async def cancel_job(job_id: str):
    ok = await download_queue.cancel(job_id)
    if not ok:
        raise HTTPException(404, "Job not found")
    return {"cancelled": True}


@router.post("/probe")
async def probe(body: dict):
    url = body.get("url", "").strip()
    if not url:
        raise HTTPException(400, "URL required")
    result = await probe_url(url)
    return result


@router.get("/probe")
async def probe_get(url: str):
    if not url:
        raise HTTPException(400, "URL required")
    return await probe_url(url)
