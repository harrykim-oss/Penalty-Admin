// Google Sheets sync — supports gid-based tab lookup.
// Pass SHEETS_TUTOR_GID and SHEETS_PENALTY_GID; tab names are resolved at runtime.

import { google } from "googleapis";
import type { Penalty, Tutor } from "./types";

export type SheetsConfig = {
  spreadsheetId: string;
  tutorGid: number | null;
  penaltyGid: number | null;
};

export function getSheetsConfig(): SheetsConfig | null {
  const spreadsheetId = process.env.SHEETS_TUTOR_SHEET_ID;
  if (!spreadsheetId) return null;
  return {
    spreadsheetId,
    tutorGid: process.env.SHEETS_TUTOR_GID
      ? Number(process.env.SHEETS_TUTOR_GID)
      : null,
    penaltyGid: process.env.SHEETS_PENALTY_GID
      ? Number(process.env.SHEETS_PENALTY_GID)
      : null,
  };
}

function getAuth() {
  const json = process.env.SHEETS_CREDENTIALS_JSON;
  if (json) {
    const creds = JSON.parse(
      json.startsWith("{") ? json : Buffer.from(json, "base64").toString("utf8"),
    );
    return new google.auth.GoogleAuth({
      credentials: creds,
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    });
  }
  return new google.auth.GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
}

async function resolveTabName(spreadsheetId: string, gid: number): Promise<string> {
  const sheets = google.sheets({ version: "v4", auth: getAuth() });
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const found = meta.data.sheets?.find((s) => s.properties?.sheetId === gid);
  if (!found?.properties?.title) {
    throw new Error(`gid ${gid} not found in spreadsheet`);
  }
  return found.properties.title;
}

// Active tutor sheet schema (gid=1772566232):
//   A=id | B=user_id | C=name | D=birth_year | E=university | F=major
//   G=gender | H=tutor_status | I=tutor_rank
export async function fetchActiveTutorsFromSheet(): Promise<Partial<Tutor>[]> {
  const cfg = getSheetsConfig();
  if (!cfg || cfg.tutorGid === null) {
    throw new Error("SHEETS_TUTOR_SHEET_ID / SHEETS_TUTOR_GID not configured");
  }
  const tabName = await resolveTabName(cfg.spreadsheetId, cfg.tutorGid);
  const sheets = google.sheets({ version: "v4", auth: getAuth() });
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: cfg.spreadsheetId,
    range: `'${tabName}'!A2:I`,
  });
  const rows = res.data.values ?? [];
  return rows
    .filter((r) => (r[0] ?? "").toString().trim() !== "")
    .map((r): Partial<Tutor> => ({
      admin_tutor_id: String(r[0]).trim(),
      user_id: r[1] ? String(r[1]).trim() : null,
      name: String(r[2] ?? "").trim(),
      birth_year: r[3] ? Number(String(r[3]).trim()) || null : null,
      university: r[4] ? String(r[4]).trim() : null,
      major: r[5] ? String(r[5]).trim() : null,
      gender: parseGender(r[6]),
      admin_status: r[7] ? String(r[7]).trim() : null,
      tutor_rank: normalizeRank(r[8]),
      is_active: true,
    }));
}

// 시트의 EXPERT 는 실제로 PRO 를 의미. NULL/빈값은 BASIC 으로 통일.
function normalizeRank(v: unknown): "BASIC" | "PRO" {
  const s = (v ?? "").toString().trim().toUpperCase();
  if (s === "EXPERT" || s === "PRO") return "PRO";
  return "BASIC";
}

// Penalty migration sheet schema (gid=1008701990, columns B:Q):
//   B=접수 날짜 | C=Issue Date | D=Tutor ID | E=Tutor Name | F=User ID | G=User Name
//   H=Subject Detail | I=Type | J=Key | K=소명 기한 | L=응답 날짜 | M=소명 사유(튜터)
//   N=소명 내용 | O=증빙 자료 | P=패널티 항목 | Q=벌점
export type PenaltyRow = Pick<
  Penalty,
  | "admin_tutor_id"
  | "tutor_name"
  | "user_id"
  | "user_name"
  | "subject_detail"
  | "type"
  | "unique_key"
  | "category"
  | "severity"
  | "tutor_explanation"
  | "admin_review"
  | "evidence_url"
  | "issue_date"
  | "deadline_at"
  | "responded_at"
> & { issued_at?: string };

export async function fetchPenaltiesFromSheet(): Promise<PenaltyRow[]> {
  const cfg = getSheetsConfig();
  if (!cfg || cfg.penaltyGid === null) {
    throw new Error("SHEETS_TUTOR_SHEET_ID / SHEETS_PENALTY_GID not configured");
  }
  const tabName = await resolveTabName(cfg.spreadsheetId, cfg.penaltyGid);
  const sheets = google.sheets({ version: "v4", auth: getAuth() });
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: cfg.spreadsheetId,
    range: `'${tabName}'!B2:Q`,
  });
  const rows = res.data.values ?? [];
  return rows
    .filter((r) => (r[2] ?? "").toString().trim() !== "") // require Tutor ID (D = idx 2 within B:Q)
    .map((r): PenaltyRow => {
      const type = (r[7] ?? "").toString().trim();
      return {
        admin_tutor_id: String(r[2]).trim(),
        tutor_name: r[3] ? String(r[3]).trim() : null,
        user_id: r[4] ? String(r[4]).trim() : null,
        user_name: r[5] ? String(r[5]).trim() : null,
        subject_detail: r[6] ? String(r[6]).trim() : null,
        type: type || null,
        unique_key: r[8] ? String(r[8]).trim() : null,
        category: normalizeCategory(type),
        severity: r[15] ? Number(String(r[15]).replace(/[^\d-]/g, "")) || 0 : 0,
        tutor_explanation: r[11] ? String(r[11]) : null,
        admin_review: r[12] ? String(r[12]) : null,
        evidence_url: r[13] ? String(r[13]) : null,
        issue_date: parseDate(r[1]),
        deadline_at: parseDate(r[9]),
        responded_at: parseDate(r[10]),
        issued_at: parseDate(r[0]) ?? undefined,
      };
    });
}

function parseGender(v: unknown): Tutor["gender"] {
  const s = (v ?? "").toString().trim().toUpperCase();
  if (s === "MALE" || s === "FEMALE") return s;
  return null;
}

function parseDate(v: unknown): string | null {
  if (!v) return null;
  const s = String(v).trim();
  if (!s) return null;
  // Accept "2025. 11. 5", "2024-05-20", "Nov 5, 2025, 2:54:38 AM" etc.
  const d = new Date(s.replace(/\.\s*/g, "-").replace(/-+$/, ""));
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return null;
}

function normalizeCategory(type: string): string {
  const t = type.trim();
  if (!t) return "etc";
  if (t.includes("노쇼")) return "no_show";
  if (t.includes("계도")) return "guidance";
  if (t.includes("일정")) return "schedule";
  if (t.includes("취소")) return "cancel_late";
  if (t.includes("귀책 없음")) return "tutor_no_fault";
  if (t.includes("정책")) return "policy_violation";
  return "etc";
}
