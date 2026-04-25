"use client";

import { useState } from "react";
import clsx from "clsx";
import type { MessageLog, Penalty, PlaywrightJob } from "@/lib/types";
import { PENALTY_CATEGORIES } from "@/lib/types";

const TABS = [
  { key: "penalties", label: "페널티 이력" },
  { key: "messages", label: "메시지 이력" },
  { key: "jobs", label: "Playwright 작업" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function HistoryTabs({
  penalties,
  messages,
  jobs,
}: {
  penalties: Penalty[];
  messages: MessageLog[];
  jobs: PlaywrightJob[];
}) {
  const [tab, setTab] = useState<TabKey>("penalties");
  return (
    <div className="card">
      <div className="flex border-b border-ink-100">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={clsx(
              "px-5 py-3 text-sm font-semibold border-b-2 -mb-px",
              tab === t.key
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-ink-500 hover:text-ink-700",
            )}
          >
            {t.label}{" "}
            <span className="text-ink-400 font-normal">
              {t.key === "penalties"
                ? penalties.length
                : t.key === "messages"
                ? messages.length
                : jobs.length}
            </span>
          </button>
        ))}
      </div>
      <div className="p-4">
        {tab === "penalties" && <PenaltyList items={penalties} />}
        {tab === "messages" && <MessageList items={messages} />}
        {tab === "jobs" && <JobList items={jobs} />}
      </div>
    </div>
  );
}

function PenaltyList({ items }: { items: Penalty[] }) {
  if (items.length === 0)
    return <Empty>등록된 페널티 이력이 없습니다.</Empty>;
  return (
    <ul className="divide-y divide-ink-100">
      {items.map((p) => {
        const cat = PENALTY_CATEGORIES.find((c) => c.value === p.category);
        return (
          <li key={p.id} className="py-3 flex items-start gap-3">
            <div className="pill-danger flex-shrink-0">{p.severity}점</div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm">
                {cat?.label ?? p.category}
                <span className="ml-2 text-xs text-ink-500 font-normal">
                  by {p.issued_by}
                </span>
              </div>
              {p.reason && (
                <div className="text-sm text-ink-600 mt-1">{p.reason}</div>
              )}
              <div className="text-xs text-ink-400 mt-1">
                {new Date(p.issued_at).toLocaleString("ko-KR")} · {p.status}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function MessageList({ items }: { items: MessageLog[] }) {
  if (items.length === 0)
    return <Empty>발송된 메시지가 없습니다.</Empty>;
  return (
    <ul className="divide-y divide-ink-100">
      {items.map((m) => (
        <li key={m.id} className="py-3">
          <div className="text-xs text-ink-400 mb-1">
            {new Date(m.sent_at).toLocaleString("ko-KR")} · via {m.sent_via}
          </div>
          <div className="text-sm text-ink-800 whitespace-pre-wrap">
            {m.content}
          </div>
        </li>
      ))}
    </ul>
  );
}

function JobList({ items }: { items: PlaywrightJob[] }) {
  if (items.length === 0)
    return <Empty>Playwright 작업 이력이 없습니다.</Empty>;
  return (
    <ul className="divide-y divide-ink-100 text-sm">
      {items.map((j) => (
        <li key={j.id} className="py-3 flex items-start gap-3">
          <div
            className={clsx(
              "pill",
              j.status === "done"
                ? "pill-active"
                : j.status === "failed"
                ? "pill-danger"
                : "pill-progress",
            )}
          >
            {j.status}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold">{j.operation}</div>
            <div className="text-xs text-ink-500 font-mono">{j.id}</div>
            <div className="text-xs text-ink-400 mt-1">
              {new Date(j.started_at).toLocaleString("ko-KR")}
              {j.finished_at &&
                ` → ${new Date(j.finished_at).toLocaleString("ko-KR")}`}
            </div>
            {j.error && (
              <div className="text-xs text-red-600 mt-1">{j.error}</div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="py-8 text-center text-sm text-ink-500">{children}</div>
  );
}
