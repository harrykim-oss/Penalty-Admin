import { NextResponse } from "next/server";
import { isMockMode, MOCK_JOBS } from "@/lib/mock-data";
import { getJob } from "@/lib/playwright";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  if (isMockMode()) {
    const job = MOCK_JOBS.find((j) => j.id === params.id);
    if (!job) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json(job);
  }
  try {
    const r = await getJob(params.id);
    return NextResponse.json(r);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
