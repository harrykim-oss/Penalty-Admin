"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "./Modal";
import { PENALTY_CATEGORIES } from "@/lib/types";

export function PenaltyDialog({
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
  const [category, setCategory] = useState<typeof PENALTY_CATEGORIES[number]["value"]>(
    PENALTY_CATEGORIES[0].value,
  );
  const [severity, setSeverity] = useState(
    PENALTY_CATEGORIES[0].defaultSeverity,
  );
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function pickCategory(value: typeof PENALTY_CATEGORIES[number]["value"]) {
    const c = PENALTY_CATEGORIES.find((x) => x.value === value);
    if (!c) return;
    setCategory(value);
    setSeverity(c.defaultSeverity);
  }

  async function submit() {
    setSubmitting(true);
    const res = await fetch("/api/penalties", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        admin_tutor_id: adminTutorId,
        tutor_name: tutorName,
        category,
        severity,
        reason: reason || null,
        evidence_url: evidence || null,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      alert(`저장 실패: ${j.error ?? res.statusText}`);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`페널티 부여 — ${tutorName}`}
      footer={
        <>
          <button className="btn-ghost" onClick={onClose} disabled={submitting}>
            취소
          </button>
          <button
            className="btn-primary"
            onClick={submit}
            disabled={submitting}
          >
            {submitting ? "저장 중..." : "페널티 저장"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="카테고리">
          <div className="grid grid-cols-3 gap-2">
            {PENALTY_CATEGORIES.map((c) => (
              <button
                key={c.value}
                onClick={() => pickCategory(c.value)}
                className={`rounded-md border px-3 py-2 text-sm text-left ${
                  category === c.value
                    ? "border-brand-500 bg-brand-50 text-brand-700 font-semibold"
                    : "border-ink-200 hover:border-brand-300"
                }`}
              >
                <div className="font-semibold">{c.label}</div>
                <div className="text-[11px] text-ink-500">기본 {c.defaultSeverity}점</div>
              </button>
            ))}
          </div>
        </Field>
        <Field label="벌점">
          <input
            type="number"
            className="input"
            value={severity}
            min={0}
            max={100}
            onChange={(e) => setSeverity(Number(e.target.value))}
          />
        </Field>
        <Field label="사유 (선택)">
          <textarea
            className="input min-h-[80px]"
            placeholder="페널티 부여 사유와 관련 학생/수업 정보를 적어주세요"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        <Field label="증빙 URL (선택)">
          <input
            className="input"
            placeholder="Slack, Drive, 어드민 캡처 링크 등"
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
          />
        </Field>
      </div>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-xs font-semibold text-ink-700 mb-1.5">{label}</div>
      {children}
    </label>
  );
}
