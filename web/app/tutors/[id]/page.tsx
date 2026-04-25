import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Home as HomeIcon, ChevronRight } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { TutorInfoCard } from "@/components/TutorInfoCard";
import { TutorActions } from "@/components/TutorActions";
import { HistoryTabs } from "@/components/HistoryTabs";
import {
  getTutor,
  listJobs,
  listMessages,
  listPenalties,
} from "@/lib/repo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function TutorDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const id = decodeURIComponent(params.id);
  const tutor = await getTutor(id);
  if (!tutor) notFound();

  const [penalties, messages, jobs] = await Promise.all([
    listPenalties(id),
    listMessages(id),
    listJobs(id),
  ]);

  return (
    <>
      <TopBar subtitle={`튜터 상세 — ${tutor.name}`} />
      <main className="erp-main p-6">
        <div className="flex items-center justify-between mb-2">
          <nav className="flex items-center gap-1.5 text-xs text-ink-500">
            <HomeIcon size={12} />
            <ChevronRight size={12} />
            <Link href="/" className="hover:text-brand-600">튜터 관리</Link>
            <ChevronRight size={12} />
            <span className="text-ink-700 font-semibold">{tutor.name}</span>
          </nav>
          <Link href="/" className="btn-ghost">
            <ChevronLeft size={14} />
            목록으로
          </Link>
        </div>

        <h1 className="text-2xl font-black text-ink-900 mb-5">
          {tutor.name}
          <span className="ml-2 text-base font-mono text-ink-400">
            {tutor.admin_tutor_id}
          </span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-5 mb-5">
          <TutorInfoCard tutor={tutor} />
          <TutorActions tutor={tutor} />
        </div>

        <HistoryTabs penalties={penalties} messages={messages} jobs={jobs} />
      </main>
    </>
  );
}
