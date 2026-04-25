import { getSupabaseServer } from "./supabase-server";
import {
  MOCK_JOBS,
  MOCK_MESSAGES,
  MOCK_PENALTIES,
  MOCK_TUTORS,
  isMockMode,
} from "./mock-data";
import type { MessageLog, Penalty, PlaywrightJob, Tutor } from "./types";
import { classifySchool, type SchoolGroup } from "./filters";

export type ListTutorsArgs = {
  search?: string;
  ranks?: string[];                  // BASIC | PRO
  schools?: SchoolGroup[];           // SKY | 교대 | 사범대 | 기타
  birthFrom?: number | null;          // 출생연도 ≥
  birthTo?: number | null;            // 출생연도 ≤
};

// PostgREST `max-rows` defaults to 1000, so we paginate to fetch all rows.
const PAGE_SIZE = 1000;
const MAX_PAGES = 20;

export async function listTutors(args: ListTutorsArgs = {}): Promise<Tutor[]> {
  if (isMockMode()) return filterTutors(MOCK_TUTORS, args);
  const sb = getSupabaseServer();
  if (!sb) return filterTutors(MOCK_TUTORS, args);

  const all: Tutor[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await sb
      .from("tutors")
      .select("*")
      .eq("is_active", true)
      .order("synced_at", { ascending: false })
      .order("admin_tutor_id", { ascending: false })
      .range(from, to);
    if (error) {
      console.warn("[listTutors]", error.message);
      break;
    }
    const rows = (data ?? []) as Tutor[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return filterTutors(all, args);
}

export async function getTutor(id: string): Promise<Tutor | null> {
  if (isMockMode()) {
    return MOCK_TUTORS.find((t) => t.admin_tutor_id === id) ?? null;
  }
  const sb = getSupabaseServer();
  if (!sb) return MOCK_TUTORS.find((t) => t.admin_tutor_id === id) ?? null;
  const { data, error } = await sb
    .from("tutors")
    .select("*")
    .eq("admin_tutor_id", id)
    .maybeSingle();
  if (error) {
    console.warn("[getTutor]", error.message);
    return null;
  }
  return (data as Tutor | null) ?? null;
}

export type ListPenaltiesArgs = {
  search?: string;
  categories?: string[];
  statuses?: string[];               // active | expired | canceled
  page?: number;                      // 1-based
  size?: number;
};

export type PenaltyPage = {
  rows: Penalty[];
  total: number;
  page: number;
  size: number;
};

export async function listPenalties(adminTutorId?: string): Promise<Penalty[]> {
  if (isMockMode()) {
    return adminTutorId
      ? MOCK_PENALTIES.filter((p) => p.admin_tutor_id === adminTutorId)
      : MOCK_PENALTIES;
  }
  const sb = getSupabaseServer();
  if (!sb) return [];
  const all: Penalty[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    let q = sb
      .from("penalties")
      .select("*")
      .order("issued_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);
    if (adminTutorId) q = q.eq("admin_tutor_id", adminTutorId);
    const { data, error } = await q;
    if (error) {
      console.warn("[listPenalties]", error.message);
      break;
    }
    const rows = (data ?? []) as Penalty[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return all;
}

// 페널티 페이지용 페이지네이션 + 검색 + 필터.
export async function listPenaltiesPaginated(
  args: ListPenaltiesArgs = {},
): Promise<PenaltyPage> {
  const page = Math.max(1, args.page ?? 1);
  const size = [20, 50, 100].includes(args.size ?? 20) ? (args.size as number) : 20;

  if (isMockMode()) {
    const filtered = filterPenalties(MOCK_PENALTIES, args);
    return paginate(filtered, page, size);
  }
  const sb = getSupabaseServer();
  if (!sb) return { rows: [], total: 0, page, size };

  // Pull all matching rows (paginating past PostgREST max-rows) then filter+paginate in-memory.
  const all: Penalty[] = [];
  for (let p = 0; p < MAX_PAGES; p++) {
    const from = p * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    let q = sb
      .from("penalties")
      .select("*")
      .order("issued_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);
    if (args.statuses && args.statuses.length > 0) q = q.in("status", args.statuses);
    if (args.categories && args.categories.length > 0)
      q = q.in("category", args.categories);
    const { data, error } = await q;
    if (error) {
      console.warn("[listPenaltiesPaginated]", error.message);
      break;
    }
    const rows = (data ?? []) as Penalty[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  const filtered = filterPenalties(all, { search: args.search });
  return paginate(filtered, page, size);
}

function paginate<T>(rows: T[], page: number, size: number): {
  rows: T[];
  total: number;
  page: number;
  size: number;
} {
  const start = (page - 1) * size;
  return { rows: rows.slice(start, start + size), total: rows.length, page, size };
}

export async function listMessages(adminTutorId: string): Promise<MessageLog[]> {
  if (isMockMode()) {
    return MOCK_MESSAGES.filter((m) => m.admin_tutor_id === adminTutorId);
  }
  const sb = getSupabaseServer();
  if (!sb) return [];
  const { data, error } = await sb
    .from("message_logs")
    .select("*")
    .eq("admin_tutor_id", adminTutorId)
    .order("sent_at", { ascending: false });
  if (error) {
    console.warn("[listMessages]", error.message);
    return [];
  }
  return (data ?? []) as MessageLog[];
}

export async function listJobs(adminTutorId: string): Promise<PlaywrightJob[]> {
  if (isMockMode()) {
    return MOCK_JOBS.filter((j) => j.admin_tutor_id === adminTutorId);
  }
  const sb = getSupabaseServer();
  if (!sb) return [];
  const { data, error } = await sb
    .from("playwright_jobs")
    .select("*")
    .eq("admin_tutor_id", adminTutorId)
    .order("started_at", { ascending: false })
    .limit(20);
  if (error) {
    console.warn("[listJobs]", error.message);
    return [];
  }
  return (data ?? []) as PlaywrightJob[];
}

function filterTutors(tutors: Tutor[], args: ListTutorsArgs): Tutor[] {
  let result = tutors;
  if (args.search) {
    const q = args.search.toLowerCase();
    result = result.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.admin_tutor_id.toLowerCase().includes(q) ||
        (t.university ?? "").toLowerCase().includes(q),
    );
  }
  if (args.ranks && args.ranks.length > 0) {
    result = result.filter(
      (t) => t.tutor_rank && args.ranks!.includes(t.tutor_rank),
    );
  }
  if (args.schools && args.schools.length > 0) {
    const set = new Set(args.schools);
    result = result.filter((t) => set.has(classifySchool(t)));
  }
  if (args.birthFrom != null) {
    result = result.filter((t) => t.birth_year != null && t.birth_year >= args.birthFrom!);
  }
  if (args.birthTo != null) {
    result = result.filter((t) => t.birth_year != null && t.birth_year <= args.birthTo!);
  }
  return result;
}

function filterPenalties(rows: Penalty[], args: ListPenaltiesArgs): Penalty[] {
  if (!args.search) return rows;
  const q = args.search.toLowerCase();
  return rows.filter(
    (p) =>
      (p.tutor_name ?? "").toLowerCase().includes(q) ||
      p.admin_tutor_id.toLowerCase().includes(q) ||
      (p.user_name ?? "").toLowerCase().includes(q) ||
      (p.subject_detail ?? "").toLowerCase().includes(q) ||
      (p.reason ?? "").toLowerCase().includes(q) ||
      (p.type ?? "").toLowerCase().includes(q) ||
      (p.tutor_explanation ?? "").toLowerCase().includes(q) ||
      (p.admin_review ?? "").toLowerCase().includes(q),
  );
}
