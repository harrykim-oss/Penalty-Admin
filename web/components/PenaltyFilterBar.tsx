"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { PENALTY_CATEGORIES } from "@/lib/types";

const STATUSES = [
  { value: "active", label: "active" },
  { value: "expired", label: "expired" },
  { value: "canceled", label: "canceled" },
];

const PAGE_SIZES = [20, 50, 100];

export function PenaltyFilterBar({
  total,
  page,
  size,
}: {
  total: number;
  page: number;
  size: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [search, setSearch] = useState(params.get("q") ?? "");

  const selectedCats = (params.get("category") ?? "").split(",").filter(Boolean);
  const selectedStatuses = (params.get("status") ?? "")
    .split(",")
    .filter(Boolean);

  function pushParams(next: Record<string, string | null>, resetPage = true) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (!v) sp.delete(k);
      else sp.set(k, v);
    }
    if (resetPage) sp.delete("page");
    start(() => router.push(`/penalties?${sp.toString()}`));
  }

  function toggleMulti(key: "category" | "status", value: string) {
    const list = key === "category" ? selectedCats : selectedStatuses;
    const next = list.includes(value)
      ? list.filter((v) => v !== value)
      : [...list, value];
    pushParams({ [key]: next.length ? next.join(",") : null });
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    pushParams({ q: search || null });
  }

  function setSize(n: number) {
    pushParams({ size: String(n) });
  }

  function clearAll() {
    setSearch("");
    start(() => router.push("/penalties"));
  }

  const hasActiveFilters =
    selectedCats.length > 0 ||
    selectedStatuses.length > 0 ||
    !!params.get("q");

  return (
    <div className="card p-5 mb-5">
      <Row label="카테고리">
        {PENALTY_CATEGORIES.map((c) => (
          <Chip
            key={c.value}
            label={c.label}
            active={selectedCats.includes(c.value)}
            onClick={() => toggleMulti("category", c.value)}
          />
        ))}
      </Row>
      <Row label="상태" border>
        {STATUSES.map((s) => (
          <Chip
            key={s.value}
            label={s.label}
            active={selectedStatuses.includes(s.value)}
            onClick={() => toggleMulti("status", s.value)}
          />
        ))}
      </Row>
      <Row label="검색" border>
        <form onSubmit={submitSearch} className="flex gap-2 flex-1">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="튜터/학생/과목/사유/Type 검색"
              className="input pl-9"
            />
          </div>
          <button type="submit" className="btn-primary">
            검색
          </button>
        </form>
      </Row>

      <div className="mt-3 pt-3 border-t border-ink-100 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-ink-500">
          전체 <span className="font-bold text-ink-800">{total}건</span>
          {hasActiveFilters && (
            <span className="ml-2 text-brand-600">(필터 적용됨)</span>
          )}
          <span className="text-ink-400 ml-2">
            · {(page - 1) * size + 1}–{Math.min(page * size, total)} 표시
          </span>
        </div>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              onClick={clearAll}
              className="text-xs text-ink-500 hover:text-ink-800 inline-flex items-center gap-1"
              disabled={pending}
            >
              <X size={12} />
              필터 초기화
            </button>
          )}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-ink-500 mr-1">페이지당</span>
            {PAGE_SIZES.map((n) => (
              <button
                key={n}
                onClick={() => setSize(n)}
                disabled={pending}
                className={clsx(
                  "px-2.5 py-1 rounded-md font-semibold border",
                  size === n
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-white text-ink-600 border-ink-200 hover:border-brand-300",
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  border,
  children,
}: {
  label: string;
  border?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={clsx(
        "flex items-start gap-4",
        border && "mt-3 pt-3 border-t border-ink-100",
      )}
    >
      <div className="w-20 pt-2 text-sm font-semibold text-ink-700 flex-shrink-0">
        {label}
      </div>
      <div className="flex-1 flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "px-3 py-1.5 rounded-md text-xs font-semibold border transition",
        active
          ? "bg-brand-600 text-white border-brand-600"
          : "bg-white text-ink-600 border-ink-200 hover:border-brand-300",
      )}
    >
      {label}
    </button>
  );
}
