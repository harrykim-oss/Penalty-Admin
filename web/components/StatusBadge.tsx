import clsx from "clsx";

const MAP: Record<
  string,
  { label: string; tone: "active" | "hold" | "danger" | "neutral" | "progress" }
> = {
  ACTIVE: { label: "ACTIVE", tone: "active" },
  INACTIVE: { label: "INACTIVE", tone: "neutral" },
  PENDING: { label: "PENDING", tone: "hold" },
  BANNED: { label: "BANNED", tone: "danger" },
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const meta = (status && MAP[status]) || { label: status ?? "-", tone: "neutral" as const };
  return (
    <span
      className={clsx({
        "pill-active": meta.tone === "active",
        "pill-hold": meta.tone === "hold",
        "pill-danger": meta.tone === "danger",
        "pill-neutral": meta.tone === "neutral",
        "pill-progress": meta.tone === "progress",
      })}
    >
      {meta.label}
    </span>
  );
}
