"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  AlertTriangle,
  MessageSquare,
  RefreshCw,
  Settings,
  ChevronRight,
} from "lucide-react";
import clsx from "clsx";

const NAV = [
  { href: "/", label: "튜터 관리", icon: Users },
  { href: "/penalties", label: "페널티 관리", icon: AlertTriangle },
  { href: "/messages", label: "메시지 이력", icon: MessageSquare },
  { href: "/sync", label: "동기화 작업", icon: RefreshCw },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="erp-sidebar bg-ink-900 text-white flex flex-col">
      <div className="px-5 h-16 flex items-center border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center font-black">
            Q
          </div>
          <div className="font-bold tracking-tight text-[15px]">BizOps</div>
        </div>
      </div>
      <nav className="flex-1 py-3">
        <div className="px-5 text-[11px] text-white/40 mb-2 font-semibold tracking-wider">
          MENU
        </div>
        <ul className="space-y-0.5 px-2">
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/tutors")
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={clsx(
                    "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm",
                    active
                      ? "bg-brand-600 text-white font-semibold shadow-card"
                      : "text-white/70 hover:bg-white/5",
                  )}
                >
                  <Icon size={16} />
                  <span className="flex-1">{item.label}</span>
                  {active && <ChevronRight size={14} className="opacity-70" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="px-2 pb-3">
        <Link
          href="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-white/70 hover:bg-white/5"
        >
          <Settings size={16} />
          설정
        </Link>
      </div>
    </aside>
  );
}
