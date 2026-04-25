"""FastAPI sidecar that runs Playwright operations against tutor-admin.qanda.ai.

Run:  uvicorn main:app --reload --port 8001
"""

import asyncio
import logging
import os
import sys
from typing import Any, Optional

# Windows: Playwright launches a chromium subprocess via asyncio. The default
# SelectorEventLoop on Windows raises NotImplementedError for subprocess_exec,
# so we have to force the ProactorEventLoop policy before any loop is created.
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())

from dotenv import load_dotenv
from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import jobs
import tutor_admin

load_dotenv()
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("playwright_service")

app = FastAPI(title="Tutor Admin Playwright Sidecar", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class StatusChangeReq(BaseModel):
    admin_tutor_id: str
    new_status: str


class SendMessageReq(BaseModel):
    admin_tutor_id: str
    content: str


class FetchInfoReq(BaseModel):
    admin_tutor_id: str


class JobResp(BaseModel):
    job_id: str
    status: str = "pending"


@app.get("/healthz")
async def healthz():
    return {"ok": True, "headless": os.getenv("PLAYWRIGHT_HEADLESS", "false")}


@app.get("/debug/dump")
async def debug_dump(id: str):
    """Capture the tutor admin page HTML + full-page screenshot for selector inspection.

    Saves to playwright_service/dumps/{id}.html and {id}.png.
    """
    return await tutor_admin.dump_page(id)


@app.post("/jobs/status_change", response_model=JobResp)
async def post_status_change(req: StatusChangeReq, bg: BackgroundTasks):
    job_id = jobs.create_job(
        "status_change",
        req.admin_tutor_id,
        {"new_status": req.new_status},
    )
    bg.add_task(_run, job_id, "status_change", req.model_dump())
    return JobResp(job_id=job_id)


@app.post("/jobs/send_message", response_model=JobResp)
async def post_send_message(req: SendMessageReq, bg: BackgroundTasks):
    job_id = jobs.create_job(
        "send_message",
        req.admin_tutor_id,
        {"content_length": len(req.content)},
    )
    bg.add_task(_run, job_id, "send_message", req.model_dump())
    return JobResp(job_id=job_id)


@app.post("/jobs/fetch_info", response_model=JobResp)
async def post_fetch_info(req: FetchInfoReq, bg: BackgroundTasks):
    job_id = jobs.create_job("fetch_info", req.admin_tutor_id, {})
    bg.add_task(_run, job_id, "fetch_info", req.model_dump())
    return JobResp(job_id=job_id)


@app.get("/jobs/{job_id}")
async def get_job(job_id: str):
    row = jobs.get_job(job_id)
    if not row:
        raise HTTPException(status_code=404, detail="job not found")
    return row


# Single-flight: avoid concurrent Playwright contexts hammering the same browser_data.
_run_lock = asyncio.Lock()


async def _run(job_id: str, op: str, params: dict[str, Any]) -> None:
    async with _run_lock:
        jobs.update_job(job_id, status="running")
        try:
            result: Optional[dict[str, Any]]
            if op == "status_change":
                result = await tutor_admin.change_status(
                    params["admin_tutor_id"], params["new_status"]
                )
            elif op == "send_message":
                result = await tutor_admin.send_message(
                    params["admin_tutor_id"], params["content"]
                )
                jobs.log_message_sent(
                    params["admin_tutor_id"], params["content"], job_id
                )
            elif op == "fetch_info":
                result = await tutor_admin.fetch_info(params["admin_tutor_id"])
            else:
                raise ValueError(f"unknown op: {op}")
            jobs.update_job(
                job_id,
                status="done",
                result=result,
                finished_at=jobs._now_iso(),
            )
            log.info("job %s done (%s)", job_id, op)
        except Exception as e:
            log.exception("job %s failed", job_id)
            jobs.update_job(
                job_id,
                status="failed",
                error=str(e),
                finished_at=jobs._now_iso(),
            )
