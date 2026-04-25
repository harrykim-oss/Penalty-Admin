import { NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase-server";
import { fetchActiveTutorsFromSheet, getSheetsConfig } from "@/lib/sheets";
import { isMockMode, MOCK_TUTORS } from "@/lib/mock-data";

export async function POST() {
  if (isMockMode()) {
    const ts = new Date().toISOString();
    for (const t of MOCK_TUTORS) (t as { synced_at: string }).synced_at = ts;
    return NextResponse.json({
      ok: true,
      mock: true,
      added: 0,
      updated: MOCK_TUTORS.length,
      deactivated: 0,
    });
  }

  const sb = getSupabaseServer();
  if (!sb) return NextResponse.json({ error: "no supabase" }, { status: 500 });

  const cfg = getSheetsConfig();
  if (!cfg) {
    return NextResponse.json(
      { error: "SHEETS_TUTOR_SHEET_ID not configured" },
      { status: 400 },
    );
  }

  let rows;
  try {
    rows = await fetchActiveTutorsFromSheet();
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: `sheets: ${msg}` }, { status: 500 });
  }

  const sheetIds = new Set(rows.map((r) => r.admin_tutor_id!));
  const now = new Date().toISOString();

  const { error: upsertErr } = await sb.from("tutors").upsert(
    rows.map((r) => ({
      admin_tutor_id: r.admin_tutor_id!,
      user_id: r.user_id ?? null,
      name: r.name ?? "",
      birth_year: r.birth_year ?? null,
      university: r.university ?? null,
      major: r.major ?? null,
      gender: r.gender ?? null,
      admin_status: r.admin_status ?? null,
      tutor_rank: r.tutor_rank ?? null,
      is_active: r.is_active ?? true,
      raw: r as unknown as Record<string, unknown>,
      synced_at: now,
    })),
    { onConflict: "admin_tutor_id" },
  );
  if (upsertErr) {
    return NextResponse.json({ error: upsertErr.message }, { status: 500 });
  }

  const { data: existingActive } = await sb
    .from("tutors")
    .select("admin_tutor_id")
    .eq("is_active", true);

  const toDeactivate = (existingActive ?? [])
    .map((r) => r.admin_tutor_id as string)
    .filter((id) => !sheetIds.has(id));

  if (toDeactivate.length > 0) {
    await sb
      .from("tutors")
      .update({ is_active: false })
      .in("admin_tutor_id", toDeactivate);
  }

  return NextResponse.json({
    ok: true,
    added: 0,
    updated: rows.length,
    deactivated: toDeactivate.length,
  });
}
