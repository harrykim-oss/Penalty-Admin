import { NextResponse } from "next/server";
import { isMockMode, MOCK_JOBS, MOCK_MESSAGES } from "@/lib/mock-data";
import {
  startFetchInfo,
  startSendMessage,
  startStatusChange,
} from "@/lib/playwright";
import type { PlaywrightJob } from "@/lib/types";

const VALID = new Set(["status_change", "send_message", "fetch_info"]);

export async function POST(
  req: Request,
  { params }: { params: { op: string } },
) {
  const op = params.op;
  if (!VALID.has(op)) {
    return NextResponse.json({ error: "unknown op" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));

  if (isMockMode()) {
    return mockJobFlow(op, body);
  }

  try {
    if (op === "status_change") {
      const r = await startStatusChange(body);
      return NextResponse.json(r);
    }
    if (op === "send_message") {
      const r = await startSendMessage(body);
      return NextResponse.json(r);
    }
    const r = await startFetchInfo(body);
    return NextResponse.json(r);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}

function mockJobFlow(op: string, body: Record<string, unknown>) {
  const id = `job-mock-${Date.now()}`;
  const now = new Date().toISOString();
  const job: PlaywrightJob = {
    id,
    operation: op as PlaywrightJob["operation"],
    admin_tutor_id: (body.admin_tutor_id as string) ?? null,
    params: body,
    status: "running",
    result: null,
    error: null,
    started_at: now,
    finished_at: null,
  };
  MOCK_JOBS.unshift(job);

  setTimeout(() => {
    job.status = "done";
    job.finished_at = new Date().toISOString();
    job.result = { mock: true };
    if (op === "send_message" && body.admin_tutor_id && body.content) {
      MOCK_MESSAGES.unshift({
        id: `m-mock-${Date.now()}`,
        admin_tutor_id: body.admin_tutor_id as string,
        content: body.content as string,
        sent_via: "admin_playwright_mock",
        sent_by: "harry",
        sent_at: new Date().toISOString(),
        playwright_job_id: id,
      });
    }
  }, 2000);

  return NextResponse.json({ job_id: id, status: "pending", mock: true });
}
