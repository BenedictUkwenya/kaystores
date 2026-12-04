import Link from "next/link";
import { fetchAdminOverview } from "@/lib/admin/repository";
import { requireAdmin } from "@/lib/auth/roles";
import { countSupportThreadsNeedingAttention } from "@/lib/support/repository";
import { countAdminTodo, isActiveJob, loadAdminJobs } from "@/lib/jobs";
import { JOB_KIND_LABELS, isJobKind } from "@/lib/jobs/labels";
import { JOB_SORTS, JOB_SORT_VALUES, jobInTab, jobMatches, jobTabOptions, sortJobs } from "@/lib/jobs/list";
import { oneOf, param, plural, type ListSearchParams } from "@/lib/dashboard/list";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { UrlListToolbar } from "@/components/dashboard/ListToolbar";
import { JobList } from "@/components/jobs/JobList";
import { IconArrowRight } from "@/components/ui/Icons";

const TODAY_TABS = ["yours", "vendor", "client", "open"] as const;

export default async function AdminTodayPage({ searchParams }: { searchParams: ListSearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const kindParam = param(sp.kind);
  const kind = isJobKind(kindParam) ? kindParam : null;
  const q = param(sp.q);
  const tab = oneOf(param(sp.tab), TODAY_TABS);
  const sort = oneOf(param(sp.sort), JOB_SORT_VALUES);

  const [allJobs, stats, support] = await Promise.all([
    loadAdminJobs(),
    fetchAdminOverview(),
    countSupportThreadsNeedingAttention().catch(() => 0),
  ]);
  const active = allJobs.filter(isActiveJob);
  const todo = countAdminTodo(active);
  const scoped = active.filter((job) => (!kind || job.kind === kind) && jobMatches(job, q));
  const visible = sortJobs(
    scoped.filter((job) => jobInTab(job, tab)),
    sort,
  );

  const alsoWaiting = [
    { href: "/admin/support", label: "Messages to answer", count: support },
    { href: "/admin/payouts", label: "Payouts to review", count: stats.pendingWithdrawals },
    { href: "/admin/vendors/applications", label: "Vendor applications", count: stats.pendingVendorApplications },
  ];

  return (
    <DashboardLayout
      title={todo.total === 0 ? "You're all caught up" : `${plural(todo.total, "thing")} ${todo.total === 1 ? "needs" : "need"} you`}
      description={
        todo.total > 0
          ? (["gift", "kitchen", "concierge"] as const)
              .filter((k) => todo[k] > 0)
              .map((k) => `${todo[k]} ${JOB_KIND_LABELS[k].toLowerCase()}`)
              .join(" · ")
          : undefined
      }
    >
      <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
        {alsoWaiting.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`group flex flex-col justify-between rounded-2xl border p-3 transition-colors sm:p-4 ${
              item.count > 0
                ? "border-kay-gold/40 bg-kay-gold-light/25 hover:border-kay-gold"
                : "border-kay-border-light bg-kay-surface-elevated hover:border-kay-border"
            }`}
          >
            <span className="font-serif text-[24px] leading-none text-kay-fg sm:text-[28px]">{item.count}</span>
            <span className="mt-2 flex items-center gap-1 text-[11px] leading-tight text-kay-muted sm:text-[12px]">
              {item.label}
              <IconArrowRight className="hidden h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100 sm:block" />
            </span>
          </Link>
        ))}
      </div>

      <UrlListToolbar
        placeholder="Search any order, request, client or vendor…"
        tabs={jobTabOptions(scoped, TODAY_TABS)}
        sorts={JOB_SORTS}
        filters={[
          {
            param: "kind",
            label: "Type",
            options: [
              { value: "all", label: "All types" },
              { value: "gift", label: "Gift orders" },
              { value: "kitchen", label: "Kay Kitchen" },
              { value: "concierge", label: "Concierge" },
            ],
          },
        ]}
        summary={q ? `${plural(visible.length, "result")} for “${q}”` : undefined}
      />

      <JobList
        jobs={visible}
        showKind={!kind}
        empty={q ? `Nothing matches “${q}”.` : tab === "yours" ? "Nothing waiting on you. Nice." : "Nothing here."}
      />
    </DashboardLayout>
  );
}
