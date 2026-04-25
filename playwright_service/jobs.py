"""Supabase-backed job tracking. Falls back to in-memory if Supabase env is missing."""

import os
import uuid
from datetime import datetime, timezone
from typing import Any, Optional
from threading import Lock

try:
    from supabase import create_client, Client  # type: ignore
except Exception:
    create_client = None  # type: ignore
    Client = None  # type: ignore

_supabase: Optional["Client"] = None
_memory: dict[str, dict[str, Any]] = {}
_lock = Lock()


def _client() -> Optional["Client"]:
    global _supabase
    if _supabase is not None:
        return _supabase
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key or create_client is None:
        return None
    _supabase = create_client(url, key)
    return _supabase


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_job(operation: str, admin_tutor_id: Optional[str], params: dict) -> str:
    job_id = str(uuid.uuid4())
    row = {
        "id": job_id,
        "operation": operation,
        "admin_tutor_id": admin_tutor_id,
        "params": params,
        "status": "pending",
        "started_at": _now_iso(),
    }
    sb = _client()
    if sb is not None:
        sb.table("playwright_jobs").insert(row).execute()
    else:
        with _lock:
            _memory[job_id] = {**row, "result": None, "error": None, "finished_at": None}
    return job_id


def update_job(job_id: str, **fields: Any) -> None:
    sb = _client()
    if sb is not None:
        sb.table("playwright_jobs").update(fields).eq("id", job_id).execute()
        return
    with _lock:
        if job_id in _memory:
            _memory[job_id].update(fields)


def get_job(job_id: str) -> Optional[dict[str, Any]]:
    sb = _client()
    if sb is not None:
        res = sb.table("playwright_jobs").select("*").eq("id", job_id).maybe_single().execute()
        return res.data if res.data else None
    with _lock:
        return _memory.get(job_id)


def log_message_sent(admin_tutor_id: str, content: str, job_id: str) -> None:
    sb = _client()
    if sb is None:
        return
    sb.table("message_logs").insert(
        {
            "admin_tutor_id": admin_tutor_id,
            "content": content,
            "sent_via": "admin_playwright",
            "playwright_job_id": job_id,
        }
    ).execute()
