import Link from "next/link";
import { loadAdminJobs } from "@/lib/jobs";
import type { JobKind } from "@/lib/jobs/types";
import { JOB_KIND_BOARD_HREF } from "@/lib/jobs/labels";
import {
  JOB_SORTS,
  JOB_SORT_VALUES,
  JOB_TABS,
  jobInTab,
  jobMatches,
  jobTabOptions,
  sortJobs,
} from "@/lib/jobs/list";
import { oneOf, param, plural } from "@/lib/dashboard/list";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { UrlListToolbar } from "@/components/dashboard/ListToolbar";
import { JobBoard } from "@/components/jobs/JobBoard";
import { JobList } from "@/components/jobs/JobList";

const COPY: Record<JobKind, { title: string; noun: string; search: string }> = {
  gift: { title: "Gift orders", noun: "order", search: "Search order number, client, vendor or item…" },
  kitchen: { title: "Kay Kitchen", noun: "request", search: "Search reference, client, baker or occasion…" },
  concierge: { title: "Concierge", noun: "request", search: "Search reference, client, vendor or item…" },
};

type Params = Record<string, string | string[] | undefined>;

export async function AdminBoardPage({ kind, searchParams }: { kind: JobKind; searchParams: Params }) {
  const all = (await loadAdminJobs()).filter((job) => job.kind === kind);
  const base = JOB_KIND_BOARD_HREF[kind];
  const asBoard = param(searchParams.view) === "board";
  const q = param(searchParams.q);
  const yoursCount = all.filter((j) => jobInTab(j, "yours")).length;
  const defaultTab = yoursCount > 0 ? "yours" : "open";
  const tab = oneOf(param(searchParams.tab), JOB_TABS, defaultTab);
  const sort = oneOf(param(searchParams.sort), JOB_SORT_VALUES);

  const searched = all.filter((job) => jobMatches(job, q));
  const visible = sortJobs(asBoard ? searched : searched.filter((job) => jobInTab(job, tab)), sort);
  const copy = COPY[kind];

  const viewToggle = (
    <div className="inline-flex h-10 items-center rounded-xl border border-kay-border-light bg-kay-surface-elevated p-1 text-[12px] font-medium">
      <Link
        href={base}
        className={`rounded-lg px-3 py-1.5 ${!asBoard ? "bg-kay-fg text-kay-bg" : "text-kay-muted hover:text-kay-fg"}`}
      >
        List
      </Link>
      <Link
        href={`${base}?view=board`}
        className={`hidden rounded-lg px-3 py-1.5 sm:inline ${asBoard ? "bg-kay-fg text-kay-bg" : "text-kay-muted hover:text-kay-fg"}`}
      >
        Board
      </Link>
    </div>
  );

  return (
    <DashboardLayout
      title={copy.title}
      description={yoursCount > 0 ? `${plural(yoursCount, copy.noun)} waiting on you` : "Nothing waiting on you"}
      actions={
        kind === "gift" ? (
          <a
            href="/api/admin/export/orders"
            download
            className="inline-flex h-10 items-center rounded-full border border-kay-border px-4 text-[12px] font-medium text-kay-fg hover:border-kay-fg"
          >
            Export CSV
          </a>
        ) : undefined
      }
    >
      <UrlListToolbar
        placeholder={copy.search}
        tabs={asBoard ? undefined : jobTabOptions(searched)}
        defaultTab={defaultTab}
        sorts={JOB_SORTS}
        summary={q ? `${plural(visible.length, "result")} for “${q}”` : undefined}
      >
        {viewToggle}
      </UrlListToolbar>

      {asBoard ? (
        <JobBoard kind={kind} jobs={visible} />
      ) : (
        <JobList
          jobs={visible}
          showKind={false}
          empty={q ? `No ${copy.noun}s match “${q}”.` : tab === "yours" ? "Nothing waiting on you. Nice." : "Nothing here."}
          limit={tab === "done" || tab === "cancelled" ? 60 : undefined}
        />
      )}
    </DashboardLayout>
  );
}
