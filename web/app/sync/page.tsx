import { Home as HomeIcon, ChevronRight } from "lucide-react";
import { TopBar } from "@/components/TopBar";

export default function SyncPage() {
  return (
    <>
      <TopBar subtitle="동기화 작업" />
      <main className="erp-main p-6">
        <nav className="flex items-center gap-1.5 text-xs text-ink-500 mb-2">
          <HomeIcon size={12} />
          <ChevronRight size={12} />
          <span className="text-ink-700 font-semibold">동기화 작업</span>
        </nav>
        <h1 className="text-2xl font-black text-ink-900 mb-5">동기화 작업</h1>
        <div className="card p-6 text-sm text-ink-600 leading-relaxed">
          <p className="mb-3">
            매일 아침 Active 튜터 시트를 Supabase로 동기화합니다. 현재는 메인
            페이지의 <span className="font-semibold">시트 동기화</span> 버튼으로
            수동 트리거할 수 있습니다.
          </p>
          <p className="text-ink-500">
            v2: cron 자동 실행 + 동기화 이력 테이블 추가 예정.
          </p>
        </div>
      </main>
    </>
  );
}
