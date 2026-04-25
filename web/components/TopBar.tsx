import { Bell, LogOut, ChevronDown } from "lucide-react";

export function TopBar({ subtitle }: { subtitle?: string }) {
  return (
    <header className="erp-topbar bg-white border-b border-ink-100 px-6 flex items-center justify-between">
      <div>
        <div className="text-[11px] text-ink-500 font-semibold tracking-wider">
          QANDA TUTORING / BIZOPS
        </div>
        <div className="text-sm font-semibold text-ink-800">
          {subtitle ?? "튜터 운영 콘솔"}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button
          className="relative w-10 h-10 rounded-full hover:bg-ink-50 flex items-center justify-center"
          aria-label="알림"
        >
          <Bell size={18} className="text-ink-600" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
        </button>
        <div className="flex items-center gap-3 pl-3 border-l border-ink-100">
          <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
            H
          </div>
          <div className="text-right leading-tight">
            <div className="text-sm font-semibold text-ink-800">해리 김</div>
            <div className="text-[11px] text-ink-500">
              harry.kim@hyphens.io
            </div>
          </div>
          <ChevronDown size={14} className="text-ink-400" />
        </div>
        <button className="btn-ghost h-10 px-3" aria-label="로그아웃">
          <LogOut size={14} />
          로그아웃
        </button>
      </div>
    </header>
  );
}
