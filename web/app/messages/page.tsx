import { Home as HomeIcon, ChevronRight } from "lucide-react";
import { TopBar } from "@/components/TopBar";

export default function MessagesPage() {
  return (
    <>
      <TopBar subtitle="메시지 이력" />
      <main className="erp-main p-6">
        <nav className="flex items-center gap-1.5 text-xs text-ink-500 mb-2">
          <HomeIcon size={12} />
          <ChevronRight size={12} />
          <span className="text-ink-700 font-semibold">메시지 이력</span>
        </nav>
        <h1 className="text-2xl font-black text-ink-900 mb-5">메시지 이력</h1>
        <div className="card p-12 text-center text-ink-500 text-sm">
          v2 예정 — 전체 메시지 이력은 튜터 상세 페이지에서 확인하세요.
        </div>
      </main>
    </>
  );
}
