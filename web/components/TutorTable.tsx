import Link from "next/link";
import { Eye } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type { Penalty, Tutor } from "@/lib/types";

export function TutorTable({
  tutors,
  penalties,
}: {
  tutors: Tutor[];
  penalties: Penalty[];
}) {
  const counts = countActivePenalties(penalties);
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-ink-50 text-ink-600 text-xs font-semibold">
            <Th className="w-14 text-center">번호</Th>
            <Th className="w-20">상태</Th>
            <Th className="w-20">랭크</Th>
            <Th>튜터 ID</Th>
            <Th>이름</Th>
            <Th>출생</Th>
            <Th>대학</Th>
            <Th>전공</Th>
            <Th className="text-center">활동 페널티</Th>
            <Th>최근 동기화</Th>
            <Th className="w-28 text-center">상세</Th>
          </tr>
        </thead>
        <tbody>
          {tutors.length === 0 && (
            <tr>
              <td colSpan={11} className="py-16 text-center text-ink-500">
                튜터가 없습니다. 우측 상단의{" "}
                <span className="font-semibold">시트 동기화</span> 버튼을
                눌러주세요.
              </td>
            </tr>
          )}
          {tutors.map((t, i) => (
            <tr key={t.admin_tutor_id} className="border-t border-ink-100 hover:bg-ink-50/40">
              <Td className="text-center text-ink-500">{i + 1}</Td>
              <Td><StatusBadge status={t.admin_status} /></Td>
              <Td>
                {t.tutor_rank ? (
                  <span className="pill-progress">{t.tutor_rank}</span>
                ) : (
                  <span className="text-ink-400">-</span>
                )}
              </Td>
              <Td className="font-mono text-xs">{t.admin_tutor_id}</Td>
              <Td className="font-semibold text-ink-800">{t.name}</Td>
              <Td className="text-ink-600">{t.birth_year ?? "-"}</Td>
              <Td className="text-ink-600">{t.university ?? "-"}</Td>
              <Td className="text-ink-600">{t.major ?? "-"}</Td>
              <Td className="text-center">
                {(counts[t.admin_tutor_id] ?? 0) > 0 ? (
                  <span className="pill-danger">{counts[t.admin_tutor_id]}건</span>
                ) : (
                  <span className="text-ink-400">-</span>
                )}
              </Td>
              <Td className="text-ink-500 text-xs">{formatDate(t.synced_at)}</Td>
              <Td className="text-center">
                <Link
                  href={`/tutors/${encodeURIComponent(t.admin_tutor_id)}`}
                  className="inline-flex items-center gap-1.5 rounded-md bg-white border border-ink-200 px-2.5 py-1 text-xs font-semibold hover:border-brand-300 hover:text-brand-700"
                >
                  <Eye size={12} />
                  상세보기
                </Link>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-4 py-3 text-left ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}

function countActivePenalties(penalties: Penalty[]) {
  const out: Record<string, number> = {};
  for (const p of penalties) {
    if (p.status !== "active") continue;
    out[p.admin_tutor_id] = (out[p.admin_tutor_id] ?? 0) + 1;
  }
  return out;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
