// 1회용 페널티 시트 마이그레이션.
// curl -X POST http://localhost:3000/api/migrate-penalties
//
// 시트의 unique_key(J열)를 기준으로, 이미 들어간 키는 skip하고 신규 행만 insert.
// 여러 번 실행해도 안전.

import { NextResponse } from "next/server";
import { fetchPenaltiesFromSheet } from "@/lib/sheets";
import { getSupabaseServer } from "@/lib/supabase-server";
import { isMockMode } from "@/lib/mock-data";

export async function POST() {
  if (isMockMode()) {
    return NextResponse.json(
      { error: "mock 모드에선 마이그할 수 없습니다." },
      { status: 400 },
    );
  }
  const sb = getSupabaseServer();
  if (!sb) return NextResponse.json({ error: "no supabase" }, { status: 500 });

  let rows;
  try {
    rows = await fetchPenaltiesFromSheet();
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: `sheets: ${msg}` }, { status: 500 });
  }
  if (rows.length === 0) return NextResponse.json({ ok: true, total: 0, inserted: 0, skipped: 0 });

  // 1) 이미 들어간 unique_key 수집해서 skip 대상 파악
  const keys = Array.from(
    new Set(rows.map((r) => r.unique_key).filter((k): k is string => !!k)),
  );
  const existing = new Set<string>();
  if (keys.length > 0) {
    // .in() 한 번에 너무 많이 보내면 URL 길이 제한. 청크로 나눔.
    const CHUNK = 200;
    for (let i = 0; i < keys.length; i += CHUNK) {
      const slice = keys.slice(i, i + CHUNK);
      const { data, error } = await sb
        .from("penalties")
        .select("unique_key")
        .in("unique_key", slice);
      if (error) {
        return NextResponse.json(
          { error: `select existing: ${error.message}` },
          { status: 500 },
        );
      }
      for (const r of data ?? []) {
        if (r.unique_key) existing.add(r.unique_key as string);
      }
    }
  }

  // 2) skip 처리한 신규 행만 insert (key 없는 행도 그대로 insert)
  const toInsert = rows.filter(
    (r) => !r.unique_key || !existing.has(r.unique_key),
  );

  let inserted = 0;
  const errors: string[] = [];
  if (toInsert.length > 0) {
    // 청크 단위로 insert (한 번에 너무 크면 timeout)
    const CHUNK = 200;
    for (let i = 0; i < toInsert.length; i += CHUNK) {
      const slice = toInsert.slice(i, i + CHUNK);
      const { error, count } = await sb
        .from("penalties")
        .insert(slice, { count: "exact" });
      if (error) {
        errors.push(`insert chunk ${i / CHUNK}: ${error.message}`);
      } else {
        inserted += count ?? slice.length;
      }
    }
  }

  return NextResponse.json({
    ok: errors.length === 0,
    total: rows.length,
    inserted,
    skipped: rows.length - toInsert.length,
    errors,
  });
}
