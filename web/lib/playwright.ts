// Thin HTTP client for the FastAPI Playwright sidecar.

const BASE = process.env.PLAYWRIGHT_API_URL ?? "http://localhost:8001";

export type StatusChangeJobBody = {
  admin_tutor_id: string;
  new_status: string;
};

export type SendMessageJobBody = {
  admin_tutor_id: string;
  content: string;
};

export type FetchInfoJobBody = {
  admin_tutor_id: string;
};

export type JobResponse = {
  job_id: string;
  status: "pending" | "running" | "done" | "failed";
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Playwright service ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export async function startStatusChange(body: StatusChangeJobBody) {
  return call<JobResponse>("/jobs/status_change", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function startSendMessage(body: SendMessageJobBody) {
  return call<JobResponse>("/jobs/send_message", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function startFetchInfo(body: FetchInfoJobBody) {
  return call<JobResponse>("/jobs/fetch_info", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getJob(id: string) {
  return call<{ id: string; status: string; result: unknown; error: string | null }>(
    `/jobs/${id}`,
  );
}
