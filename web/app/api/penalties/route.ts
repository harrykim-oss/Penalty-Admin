import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase-server";
import { isMockMode, MOCK_PENALTIES } from "@/lib/mock-data";

const Body = z.object({
  admin_tutor_id: z.string().min(1),
  tutor_name: z.string().nullable().optional(),
  category: z.string().min(1),
  severity: z.number().int().min(0).max(100),
  reason: z.string().nullable().optional(),
  evidence_url: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const data = parsed.data;

  if (isMockMode()) {
    MOCK_PENALTIES.unshift({
      id: `p-mock-${Date.now()}`,
      admin_tutor_id: data.admin_tutor_id,
      tutor_name: data.tutor_name ?? null,
      user_id: null,
      user_name: null,
      subject_detail: null,
      type: null,
      unique_key: null,
      category: data.category,
      severity: data.severity,
      reason: data.reason ?? null,
      evidence_url: data.evidence_url ?? null,
      tutor_explanation: null,
      admin_review: null,
      issue_date: null,
      deadline_at: null,
      responded_at: null,
      issued_by: "harry",
      issued_at: new Date().toISOString(),
      status: "active",
    });
    return NextResponse.json({ ok: true, mock: true });
  }

  const sb = getSupabaseServer();
  if (!sb) return NextResponse.json({ error: "no supabase" }, { status: 500 });
  const { error } = await sb.from("penalties").insert({
    admin_tutor_id: data.admin_tutor_id,
    tutor_name: data.tutor_name ?? null,
    category: data.category,
    severity: data.severity,
    reason: data.reason ?? null,
    evidence_url: data.evidence_url ?? null,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
