import { Home as HomeIcon, ChevronRight } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { FilterBar } from "@/components/FilterBar";
import { TutorTable } from "@/components/TutorTable";
import { listPenalties, listTutors } from "@/lib/repo";
import { isMockMode } from "@/lib/mock-data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = {
  q?: string;
  rank?: string;
  school?: string;
  birthFrom?: string;
  birthTo?: string;
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const schools = (searchParams.school?.split(",").filter(Boolean) ?? []) as Parameters<
    typeof listTutors
  >[0]["schools"];
  const tutors = await listTutors({
    search: searchParams.q,
    ranks: searchParams.rank?.split(",").filter(Boolean),
    schools,
    birthFrom: searchParams.birthFrom ? Number(searchParams.birthFrom) : null,
    birthTo: searchParams.birthTo ? Number(searchParams.birthTo) : null,
  });
  const penalties = await listPenalties();

  return (
    <>
      <TopBar subtitle="튜터 관리" />
      <main className="erp-main p-6">
        {isMockMode() && (
          <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            <span className="font-semibold">데모 모드</span> — Supabase 환경변수가
            없어 mock 데이터로 표시 중. <code className="font-mono text-xs">web/.env.local</code>에
            <code className="font-mono text-xs"> NEXT_PUBLIC_SUPABASE_URL </code>과
            <code className="font-mono text-xs"> NEXT_PUBLIC_SUPABASE_ANON_KEY </code>를
            추가하면 실 DB 연동.
          </div>
        )}
        <Breadcrumb />
        <h1 className="text-2xl font-black text-ink-900 mb-5">튜터 관리</h1>

        <FilterBar totalCount={tutors.length} />
        <TutorTable tutors={tutors} penalties={penalties} />
      </main>
    </>
  );
}

function Breadcrumb() {
  return (
    <nav className="flex items-center gap-1.5 text-xs text-ink-500 mb-2">
      <HomeIcon size={12} />
      <ChevronRight size={12} />
      <span>BizOps</span>
      <ChevronRight size={12} />
      <span className="text-ink-700 font-semibold">튜터 관리</span>
    </nav>
  );
}
