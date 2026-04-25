"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  ExternalLink,
  Send,
} from "lucide-react";
import { PenaltyDialog } from "./PenaltyDialog";
import { MessageDialog } from "./MessageDialog";
import { StatusChangeDialog } from "./StatusChangeDialog";
import type { Tutor } from "@/lib/types";

export function TutorActions({ tutor }: { tutor: Tutor }) {
  const [penaltyOpen, setPenaltyOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const adminUrl = `https://tutor-admin.qanda.ai/admin/tutors/${encodeURIComponent(
    tutor.admin_tutor_id,
  )}`;

  return (
    <div className="card p-5 space-y-2">
      <div className="text-xs font-semibold text-ink-500 mb-1">액션</div>

      <button
        onClick={() => setStatusOpen(true)}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md border border-ink-200 hover:border-brand-400 hover:bg-brand-50 text-sm font-semibold"
      >
        <ArrowLeftRight size={14} className="text-brand-600" />
        <span className="flex-1 text-left">상태 변경</span>
        <span className="text-xs text-ink-400">Playwright</span>
      </button>

      <button
        onClick={() => setMessageOpen(true)}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md border border-ink-200 hover:border-brand-400 hover:bg-brand-50 text-sm font-semibold"
      >
        <Send size={14} className="text-brand-600" />
        <span className="flex-1 text-left">메시지 발송</span>
        <span className="text-xs text-ink-400">Playwright</span>
      </button>

      <button
        onClick={() => setPenaltyOpen(true)}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md border border-ink-200 hover:border-red-400 hover:bg-red-50 text-sm font-semibold"
      >
        <AlertTriangle size={14} className="text-red-600" />
        <span className="flex-1 text-left">페널티 부여</span>
        <span className="text-xs text-ink-400">Supabase</span>
      </button>

      <a
        href={adminUrl}
        target="_blank"
        rel="noreferrer"
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md border border-ink-200 hover:bg-ink-50 text-sm font-semibold text-ink-700"
      >
        <ExternalLink size={14} />
        <span className="flex-1 text-left">실 어드민에서 열기</span>
      </a>

      <PenaltyDialog
        open={penaltyOpen}
        onClose={() => setPenaltyOpen(false)}
        adminTutorId={tutor.admin_tutor_id}
        tutorName={tutor.name}
      />
      <MessageDialog
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        adminTutorId={tutor.admin_tutor_id}
        tutorName={tutor.name}
      />
      <StatusChangeDialog
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        adminTutorId={tutor.admin_tutor_id}
        tutorName={tutor.name}
        currentStatus={tutor.admin_status}
      />
    </div>
  );
}
