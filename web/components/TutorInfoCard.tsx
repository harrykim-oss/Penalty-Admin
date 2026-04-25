import {
  GraduationCap,
  BookOpen,
  Calendar,
  IdCard,
  User,
  Award,
} from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type { Tutor } from "@/lib/types";

export function TutorInfoCard({ tutor }: { tutor: Tutor }) {
  return (
    <div className="card overflow-hidden">
      <div className="bg-gradient-to-br from-brand-600 to-brand-800 text-white p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-2xl font-black">
              {tutor.name.charAt(0)}
            </div>
            <div>
              <div className="text-xl font-black">{tutor.name}</div>
              <div className="font-mono text-xs text-white/70">
                ID {tutor.admin_tutor_id}
                {tutor.user_id && ` · user_id ${tutor.user_id}`}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge status={tutor.admin_status} />
            {tutor.tutor_rank && (
              <span className="pill-progress">{tutor.tutor_rank}</span>
            )}
          </div>
        </div>
      </div>
      <div className="p-5 space-y-3">
        <Row icon={<IdCard size={14} />} label="튜터 ID" value={tutor.admin_tutor_id} mono />
        <Row icon={<User size={14} />} label="성별 / 출생연도" value={`${tutor.gender ?? "-"} · ${tutor.birth_year ?? "-"}`} />
        <Row icon={<GraduationCap size={14} />} label="대학" value={tutor.university ?? "-"} />
        <Row icon={<BookOpen size={14} />} label="전공" value={tutor.major ?? "-"} />
        <Row icon={<Award size={14} />} label="랭크" value={tutor.tutor_rank ?? "-"} />
        <Row icon={<Calendar size={14} />} label="동기화" value={new Date(tutor.synced_at).toLocaleString("ko-KR")} />
      </div>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
  mono,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-md bg-ink-50 text-ink-500 flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
          {label}
        </div>
        <div className={`text-sm text-ink-800 ${mono ? "font-mono" : ""}`}>
          {value}
        </div>
      </div>
    </div>
  );
}
