"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search, RefreshCw, X } from "lucide-react";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { SCHOOL_GROUPS } from "@/lib/filters";

const RANKS = ["BASIC", "PRO"];

const BIRTH_MIN = 1989;
const BIRTH_MAX = 2004;

export function FilterBar({ totalCount }: { totalCount: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [birthFrom, setBirthFrom] = useState(params.get("birthFrom") ?? "");
  const [birthTo, setBirthTo] = useState(params.get("birthTo") ?? "");

  const selectedRanks = (params.get("rank") ?? "").split(",").filter(Boolean);
  const selectedSchools = (params.get("school") ?? "").split(",").filter(Boolean);

  function pushParams(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (!v) sp.delete(k);
      else sp.set(k, v);
    }
    start(() => router.push(`/?${sp.toString()}`));
  }

  function toggleMulti(key: "rank" | "school", value: string) {
    const list = key === "rank" ? selectedRanks : selectedSchools;
    const next = list.includes(value)
      ? list.filter((v) => v !== value)
      : [...list, value];
    pushParams({ [key]: next.length ? next.join(",") : null });
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    pushParams({ q: search || null });
  }

  function applyBirthRange() {
    pushParams({
      birthFrom: birthFrom || null,
      birthTo: birthTo || null,
    });
  }

  function clearAll() {
    setSearch("");
    setBirthFrom("");
    setBirthTo("");
    start(() => router.push("/"));
  }

  async function triggerSync() {
    start(async () => {
      const res = await fetch("/api/sync-tutors", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(`동기화 실패: ${json.error ?? res.statusText}`);
        return;
      }
      alert(
        `동기화 완료 — 신규 ${json.added ?? 0} · 갱신 ${json.updated ?? 0} · 비활성 ${json.deactivated ?? 0}`,
      );
      router.refresh();
    });
  }

  const hasActiveFilters =
    selectedRanks.length > 0 ||
    selectedSchools.length > 0 ||
    !!params.get("q") ||
    !!params.get("birthFrom") ||
    !!params.get("birthTo");

  return (
    <div className="card p-5 mb-5">
      <Row label="학교">
        {SCHOOL_GROUPS.map((s) => (
          <Chip
            key={s}
            label={s}
            active={selectedSchools.includes(s)}
            onClick={() => toggleMulti("school", s)}
          />
        ))}
      </Row>
      <Row label="랭크" border>
        {RANKS.map((r) => (
          <Chip
            key={r}
            label={r}
            active={selectedRanks.includes(r)}
            onClick={() => toggleMulti("rank", r)}
          />
        ))}
      </Row>
      <Row label="출생연도" border>
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="number"
            min={1900}
            max={2030}
            placeholder={String(BIRTH_MIN)}
            value={birthFrom}
            onChange={(e) => setBirthFrom(e.target.value)}
            className="input w-24"
          />
          <span className="text-ink-400 text-sm">~</span>
          <input
            type="number"
            min={1900}
            max={2030}
            placeholder={String(BIRTH_MAX)}
            value={birthTo}
            onChange={(e) => setBirthTo(e.target.value)}
            className="input w-24"
          />
          <button onClick={applyBirthRange} className="btn-primary text-xs px-3 py-1.5">
            적용
          </button>
          <span className="text-xs text-ink-400 ml-2">
            기본 권장 범위: {BIRTH_MIN}~{BIRTH_MAX}
          </span>
        </div>
      </Row>
      <Row label="검색" border>
        <form onSubmit={submitSearch} className="flex gap-2 flex-1">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="이름, 튜터 ID, 대학명으로 검색"
              className="input pl-9"
            />
          </div>
          <button type="submit" className="btn-primary">
            검색
          </button>
        </form>
        <button onClick={triggerSync} disabled={pending} className="btn-ghost ml-auto">
          <RefreshCw size={14} className={pending ? "animate-spin" : ""} />
          시트 동기화
        </button>
      </Row>
      <div className="mt-3 pt-3 border-t border-ink-100 flex items-center justify-between">
        <div className="text-xs text-ink-500">
          전체 <span className="font-bold text-ink-800">{totalCount}건</span>
          {hasActiveFilters && <span className="ml-2 text-brand-600">(필터 적용됨)</span>}
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearAll}
            className="text-xs text-ink-500 hover:text-ink-800 inline-flex items-center gap-1"
          >
            <X size={12} />
            모든 필터 초기화
          </button>
        )}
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
