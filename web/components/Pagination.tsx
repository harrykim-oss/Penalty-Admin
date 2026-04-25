"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";

export function Pagination({
  page,
  size,
  total,
  basePath,
}: {
  page: number;
  size: number;
  total: number;
  basePath: string;
}) {
  const params = useSearchParams();
  const totalPages = Math.max(1, Math.ceil(total / size));
  if (totalPages <= 1) return null;

  function hrefFor(p: number) {
    const sp = new URLSearchParams(params.toString());
    sp.set("page", String(p));
    return `${basePath}?${sp.toString()}`;
  }

  const window = pagesAround(page, totalPages, 2);

  return (
    <nav className="flex items-center justify-center gap-1 mt-5">
      <PageLink
        href={hrefFor(Math.max(1, page - 1))}
        disabled={page <= 1}
        ariaLabel="이전"
      >
        <ChevronLeft size={14} />
      </PageLink>
      {window[0] > 1 && (
        <>
          <PageLink href={hrefFor(1)} active={page === 1}>
            1
          </PageLink>
          {window[0] > 2 && <span className="px-2 text-ink-400">…</span>}
        </>
      )}
      {window.map((p) => (
        <PageLink key={p} href={hrefFor(p)} active={p === page}>
          {p}
        </PageLink>
      ))}
      {window[window.length - 1] < totalPages && (
        <>
          {window[window.length - 1] < totalPages - 1 && (
            <span className="px-2 text-ink-400">…</span>
          )}
          <PageLink href={hrefFor(totalPages)} active={page === totalPages}>
            {totalPages}
          </PageLink>
        </>
      )}
      <PageLink
        href={hrefFor(Math.min(totalPages, page + 1))}
        disabled={page >= totalPages}
        ariaLabel="다음"
      >
        <ChevronRight size={14} />
      </PageLink>
    </nav>
  );
}

function pagesAround(current: number, total: number, radius: number): number[] {
  const start = Math.max(1, current - radius);
  const end = Math.min(total, current + radius);
  const out: number[] = [];
  for (let i = start; i <= end; i++) out.push(i);
  return out;
}

function PageLink({
  href,
  active,
  disabled,
  ariaLabel,
  children,
}: {
  href: string;
  active?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span
        aria-label={ariaLabel}
        className="min-w-8 h-8 px-2.5 rounded-md text-sm flex items-center justify-center text-ink-300 border border-ink-100 bg-ink-50"
      >
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={clsx(
        "min-w-8 h-8 px-2.5 rounded-md text-sm font-semibold flex items-center justify-center border transition",
        active
          ? "bg-brand-600 text-white border-brand-600"
          : "bg-white text-ink-700 border-ink-200 hover:border-brand-300",
      )}
    >
      {children}
    </Link>
  );
}
