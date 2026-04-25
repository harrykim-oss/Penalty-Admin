import { NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const usedServiceRole = !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  const sb = getSupabaseServer();
  if (!sb) return NextResponse.json({ error: "no supabase" }, { status: 500 });

  const tutorsAll = await sb.from("tutors").select("*", { count: "exact", head: true });
  const tutorsActive = await sb
    .from("tutors")
    .select("*", { count: "exact", head: true })
    .eq("is_active", true);
  const sample = await sb
    .from("tutors")
    .select("admin_tutor_id,name,is_active,admin_status")
    .limit(3);
  const penalties = await sb.from("penalties").select("*", { count: "exact", head: true });

  return NextResponse.json({
    env: {
      has_service_role: usedServiceRole,
      has_anon: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      service_role_len: process.env.SUPABASE_SERVICE_ROLE_KEY?.length ?? 0,
      anon_len: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length ?? 0,
    },
    counts: {
      tutors_all: tutorsAll.count,
      tutors_active: tutorsActive.count,
      penalties: penalties.count,
    },
    sample: sample.data,
    errors: {
      tutorsAll: tutorsAll.error?.message ?? null,
      tutorsActive: tutorsActive.error?.message ?? null,
      sample: sample.error?.message ?? null,
      penalties: penalties.error?.message ?? null,
    },
  });
}
