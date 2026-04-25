"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "./Modal";

export function MessageDialog({
  open,
  onClose,
  adminTutorId,
  tutorName,
}: {
  open: boolean;
  onClose: () => void;
  adminTutorId: string;
  tutorName: string;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setError(null);
    const res = await fetch("/api/playwright/send_message", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ admin_tutor_id: adminTutorId, content }),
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
    setContent("");
    setJobId(null);
    setJobStatus(null);
    setError(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={`메시지 발송 — ${tutorName}`}
      size="lg"
      footer={
        <>
          <button className="btn-ghost" onClick={close}>
            닫기
          </button>
          <button
            className="btn-primary"
            onClick={send}
            disabled={!content.trim() || (jobId !== null && jobStatus !== "failed")}
          >
            {jobStatus === "pending" || jobStatus === "running"
              ? "전송 중..."
              : jobStatus === "done"
              ? "완료"
              : "어드민으로 전송"}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="rounded-md bg-ink-50 border border-ink-100 px-3 py-2 text-xs text-ink-600">
          어드민(<span className="font-mono">tutor-admin.qanda.ai</span>)에 자동
          로그인된 세션으로 메시지 폼을 작성하고 전송합니다. 전송 결과는 아래
          진행률에 표시됩니다.
        </div>
        <textarea
          className="input min-h-[180px] font-mono text-sm"
          placeholder="튜터에게 보낼 메시지 본문"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        {jobId && (
          <div className="rounded-md border border-ink-100 px-3 py-2.5 text-xs">
            <div>
              <span className="text-ink-500">Job ID:</span>{" "}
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
