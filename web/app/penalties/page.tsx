import { Home as HomeIcon, ChevronRight } from "lucide-react";
import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { PenaltyFilterBar } from "@/components/PenaltyFilterBar";
import { Pagination } from "@/components/Pagination";
import { listPenaltiesPaginated } from "@/lib/repo";
import { PENALTY_CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = {
  q?: string;
  category?: string;
  status?: string;
  page?: string;
  size?: string;
};

export default async function PenaltiesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const size = [20, 50, 100].includes(Number(searchParams.size))
    ? Number(searchParams.size)
    : 20;

  const { rows, total } = await listPenaltiesPaginated({
    search: searchParams.q,
    categories: searchParams.category?.split(",").filter(Boolean),
    statuses: searchParams.status?.split(",").filter(Boolean),
    page,
    size,
  });

  return (
    <>
      <TopBar subtitle="페널티 관리" />
      <main className="erp-main p-6">
        <nav className="flex items-center gap-1.5 text-xs text-ink-500 mb-2">
          <HomeIcon size={12} />
          <ChevronRight size={12} />
          <span className="text-ink-700 font-semibold">페널티 관리</span>
        </nav>
        <h1 className="text-2xl font-black text-ink-900 mb-5">페널티 관리</h1>

        <PenaltyFilterBar total={total} page={page} size={size} />

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-ink-50 text-ink-600 text-xs font-semibold">
                <th className="px-3 py-3 text-left w-12">#</th>
                <th className="px-3 py-3 text-left">튜터</th>
                <th className="px-3 py-3 text-left">학생 / 과목</th>
                <th className="px-3 py-3 text-left">유형</th>
                <th className="px-3 py-3 text-center">벌점</th>
                <th className="px-3 py-3 text-left">사고일</th>
                <th className="px-3 py-3 text-left">소명 기한</th>
                <th className="px-3 py-3 text-center">상태</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-ink-500">
                    조건에 맞는 페널티가 없습니다.
                  </td>
                </tr>
              )}
              {rows.map((p, i) => {
                const cat = PENALTY_CATEGORIES.find((c) => c.value === p.category);
                return (
                  <tr key={p.id} className="border-t border-ink-100 hover:bg-ink-50/40">
                    <td className="px-3 py-3 text-center text-ink-500">
                      {(page - 1) * size + i + 1}
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        href={`/tutors/${encodeURIComponent(p.admin_tutor_id)}`}
                        className="font-semibold text-brand-700 hover:underline"
                      >
                        {p.tutor_name ?? p.admin_tutor_id}
                      </Link>
                      <div className="text-xs font-mono text-ink-400">
                        {p.admin_tutor_id}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-ink-600">
                      {p.user_name ?? "-"}
                      {p.subject_detail && (
                        <div className="text-xs text-ink-400">
                          {p.subject_detail}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold">{cat?.label ?? p.category}</div>
                      {p.type && p.type !== cat?.label && (
                        <div className="text-xs text-ink-400">{p.type}</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="pill-danger">{p.severity}점</span>
                    </td>
                    <td className="px-3 py-3 text-ink-500 text-xs">
                      {p.issue_date ?? "-"}
                    </td>
                    <td className="px-3 py-3 text-ink-500 text-xs">
                      {p.deadline_at ?? "-"}
                      {p.responded_at && (
                        <div className="text-emerald-600">
                          응답 {p.responded_at}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={
                          p.status === "active"
                            ? "pill-active"
                            : p.status === "canceled"
                            ? "pill-neutral"
                            : "pill-hold"
                        }
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination page={page} size={size} total={total} basePath="/penalties" />
      </main>
    </>
  );
}
