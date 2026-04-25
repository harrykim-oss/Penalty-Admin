export type Tutor = {
  admin_tutor_id: string;       // sheet "id" → 콴다 어드민 튜터 ID
  user_id: string | null;        // sheet "user_id"
  name: string;
  birth_year: number | null;
  university: string | null;
  major: string | null;
  gender: "MALE" | "FEMALE" | null;
  admin_status: string | null;   // sheet "tutor_status" — ACTIVE / BANNED / INACTIVE 등
  tutor_rank: string | null;     // BASIC / ... 등
  email: string | null;          // 시트엔 없음 — 향후 어드민 fetch로 채움
  phone: string | null;
  is_active: boolean;
  raw: Record<string, unknown> | null;
  synced_at: string;
};

export type Penalty = {
  id: string;
  admin_tutor_id: string;
  tutor_name: string | null;
  user_id: string | null;
  user_name: string | null;
  subject_detail: string | null;
  type: string | null;            // 시트의 Type (노쇼 / 계도 / ...)
  unique_key: string | null;
  category: string;               // 정규화된 카테고리 (PENALTY_CATEGORIES)
  severity: number;
  reason: string | null;
  evidence_url: string | null;
  tutor_explanation: string | null;
  admin_review: string | null;
  issue_date: string | null;       // C열: 사고 발생일
  deadline_at: string | null;      // K열: 소명 기한
  responded_at: string | null;     // L열: 응답일
  issued_by: string;
  issued_at: string;
  status: "active" | "expired" | "canceled";
};

export type MessageLog = {
  id: string;
  admin_tutor_id: string;
  content: string;
  sent_via: string;
  sent_by: string;
  sent_at: string;
  playwright_job_id: string | null;
};

export type PlaywrightJob = {
  id: string;
  operation: "status_change" | "send_message" | "fetch_info";
  admin_tutor_id: string | null;
  params: Record<string, unknown> | null;
  status: "pending" | "running" | "done" | "failed";
  result: Record<string, unknown> | null;
  error: string | null;
  started_at: string;
  finished_at: string | null;
};

// 어드민의 tutorStatus 토글 4개 옵션.
export const ADMIN_STATUSES = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
  { value: "PENDING", label: "PENDING" },
  { value: "BANNED", label: "BANNED" },
] as const;

// 시트 Type 컬럼에서 자주 등장하는 값 → 정규화 카테고리
export const PENALTY_CATEGORIES = [
  { value: "no_show", label: "노쇼", defaultSeverity: 30 },
  { value: "guidance", label: "계도", defaultSeverity: 5 },
  { value: "schedule", label: "일정 미변경", defaultSeverity: 10 },
  { value: "cancel_late", label: "수업 임박 취소", defaultSeverity: 20 },
  { value: "low_quality", label: "수업 질 저하", defaultSeverity: 20 },
  { value: "policy_violation", label: "정책 위반", defaultSeverity: 30 },
  { value: "tutor_no_fault", label: "튜터 귀책 없음", defaultSeverity: 0 },
  { value: "etc", label: "기타", defaultSeverity: 5 },
] as const;
