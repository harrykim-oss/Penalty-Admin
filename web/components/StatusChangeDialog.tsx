"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "./Modal";
import { ADMIN_STATUSES } from "@/lib/types";

export function StatusChangeDialog({
  open,
  onClose,
  adminTutorId,
  tutorName,
  currentStatus,
}: {
  open: boolean;
  onClose: () => void;
  adminTutorId: string;
  tutorName: string;
  currentStatus: string | null;
}) {
  const router = useRouter();
  const [target, setTarget] = useState<string>(
    ADMIN_STATUSES.find((s) => s.value !== currentStatus)?.value ??
      ADMIN_STATUSES[0].value,
  );
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function trigger() {
    setError(null);
    const res = await fetch("/api/playwright/status_change", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ admin_tutor_id: adminTutorId, new_status: target }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(j.error ?? res.statusText);
      return;
    }
    setJobId(j.job_id);
    setJobStatus(j.status ?? "pending");
  }

  useEffect(() => {
    if (!jobId || jobStatus === "done" || jobStatus === "failed") return;
    const t = setInterval(async () => {
      const res = await fetch(`/api/playwright/jobs/${jobId}`);
      if (!res.ok) return;
      const j = await res.json();
      setJobStatus(j.status);
      if (j.status === "done" || j.status === "failed") {
        clearInterval(t);
        if (j.status === "failed") setError(j.error ?? "실패");
        else router.refresh();
      }
    }, 1500);
    return () => clearInterval(t);
  }, [jobId, jobStatus, router]);

  function close() {
    setJobId(null);
    setJobStatus(null);
    setError(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={`상태 변경 — ${tutorName}`}
      footer={
        <>
          <button className="btn-ghost" onClick={close}>
            닫기
          </button>
          <button
            className="btn-primary"
            onClick={trigger}
            disabled={
              !target ||
              target === currentStatus ||
              (jobId !== null && jobStatus !== "failed")
            }
          >
            {jobStatus === "pending" || jobStatus === "running"
              ? "변경 중..."
              : jobStatus === "done"
              ? "완료"
              : "어드민에 적용"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="text-sm">
          <span className="text-ink-500">현재 상태:</span>{" "}
          <span className="font-semibold">{currentStatus ?? "-"}</span>
        </div>
        <div>
          <div className="text-xs font-semibold text-ink-700 mb-1.5">변경할 상태</div>
          <div className="grid grid-cols-2 gap-2">
            {ADMIN_STATUSES.map((s) => (
              <button
                key={s.value}
                onClick={() => setTarget(s.value)}
                disabled={s.value === currentStatus}
                className={`rounded-md border px-3 py-2.5 text-sm text-left disabled:opacity-40 disabled:cursor-not-allowed ${
                  target === s.value
                    ? "border-brand-500 bg-brand-50 text-brand-700 font-semibold"
                    : "border-ink-200 hover:border-brand-300"
                }`}
              >
                <div className="font-semibold">{s.label}</div>
                <div className="text-[11px] text-ink-500 font-mono">{s.value}</div>
              </button>
            ))}
          </div>
        </div>
        {jobId && (
          <div className="rounded-md border border-ink-100 px-3 py-2.5 text-xs">
            <div>
              <span className="text-ink-500">Job:</span>{" "}
              <span className="font-mono">{jobId}</span>
            </div>
            <div className="mt-1">
              <span className="text-ink-500">상태:</span>{" "}
              <span
                className={
                  jobStatus === "done"
                    ? "text-emerald-600 font-semibold"
                    : jobStatus === "failed"
                    ? "text-red-600 font-semibold"
                    : "text-brand-600 font-semibold"
                }
              >
                {jobStatus}
              </span>
            </div>
          </div>
        )}
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>
    </Modal>
  );
}
