import Link from "next/link";
import type { Job } from "@/lib/jobs/types";
import { formatJobMoney } from "@/lib/jobs/labels";
import { JobActionButton } from "@/components/jobs/JobAction";
import { JobActorBadge, JobKindBadge, JobStageBadge, JobUrgencyBadge } from "@/components/jobs/JobBadges";
import { IconArrowRight } from "@/components/ui/Icons";

function shortDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
}

function JobRow({ job, showKind }: { job: Job; showKind: boolean }) {
  const yours = job.actor === "admin";
  const vendors = job.vendorNames.length ? job.vendorNames.join(", ") : "no vendor yet";
  return (
    <li
      className={`relative flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-5 sm:px-5 ${
        job.urgency === "overdue" ? "bg-red-500/[0.05]" : ""
      }`}
    >
      {yours && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r bg-kay-gold" aria-hidden />}
      <Link href={job.href} className="group min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {showKind && <JobKindBadge kind={job.kind} />}
          <span className="text-[11px] font-medium text-kay-subtle">{job.reference}</span>
          <JobUrgencyBadge urgency={job.urgency} />
          <span className="text-[11px] text-kay-subtle">· {shortDate(job.createdAt)}</span>
        </div>
        <p className="mt-1 truncate text-[14px] font-medium text-kay-fg group-hover:underline">{job.title}</p>
        <p className="truncate text-[12px] text-kay-muted">
          {job.clientName} <span className="text-kay-subtle">→</span> {vendors}
        </p>
        <p className={`mt-1 line-clamp-2 text-[12px] leading-snug ${yours ? "text-kay-fg" : "text-kay-muted"}`}>
          {job.nextStep}
        </p>
      </Link>

      <div className="flex flex-wrap items-center gap-2 sm:w-[300px] sm:shrink-0 sm:justify-end">
        <JobStageBadge stage={job.stage} />
        <JobActorBadge actor={job.actor} />
        {job.clientAmount != null && (
          <span className="text-[13px] font-medium tabular-nums text-kay-fg">{formatJobMoney(job.clientAmount)}</span>
        )}
        <div className="flex w-full items-center gap-2 sm:w-auto">
          {job.quickAction && yours && (
            <JobActionButton
              kind={job.kind}
              id={job.id}
              body={{ action: job.quickAction.action, itemId: job.quickAction.itemId }}
              label={job.quickAction.label}
              confirm={job.quickAction.confirm}
            />
          )}
          <Link
            href={job.href}
            className="ml-auto inline-flex h-9 items-center gap-1 rounded-full border border-kay-border px-3.5 text-[12px] font-medium text-kay-fg hover:border-kay-fg sm:ml-0"
          >
            Open <IconArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </li>
  );
}

/** Jobs as compact rows. Gold edge = your turn, red tint = overdue. */
export function JobList({
  jobs,
  showKind = true,
  empty = "Nothing here.",
  limit,
}: {
  jobs: Job[];
  showKind?: boolean;
  empty?: string;
  limit?: number;
}) {
  if (jobs.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-kay-border-light px-4 py-12 text-center text-[13px] text-kay-muted">
        {empty}
      </p>
    );
  }
  const shown = limit ? jobs.slice(0, limit) : jobs;
  return (
    <div className="overflow-hidden rounded-2xl border border-kay-border-light bg-kay-surface-elevated">
      <ul className="divide-y divide-kay-border-light">
        {shown.map((job) => (
          <JobRow key={job.key} job={job} showKind={showKind} />
        ))}
      </ul>
      {limit && jobs.length > limit && (
        <p className="border-t border-kay-border-light px-5 py-3 text-[12px] text-kay-muted">
          Showing {limit} of {jobs.length}. Search or filter to narrow it down.
        </p>
      )}
    </div>
  );
}
