import { requireAdmin } from "@/lib/auth/roles";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminBroadcastComposer } from "@/components/admin/AdminBroadcastComposer";
import { audienceCounts, readBroadcastLog } from "@/lib/broadcasts/server";
import { AUDIENCE_LABELS } from "@/lib/broadcasts/templates";

export const dynamic = "force-dynamic";

const when = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

export default async function AdminAnnouncementsPage() {
  const ctx = await requireAdmin();
  const [counts, log] = await Promise.all([audienceCounts(), readBroadcastLog()]);

  return (
    <DashboardLayout title="Announcements" description="Email everyone with an account, or just your vendors.">
      <AdminBroadcastComposer counts={counts} myEmail={ctx.email} />

      <section className="mt-12">
        <h2 className="font-serif text-[20px] text-kay-fg">Sent</h2>
        {log.length === 0 ? (
          <p className="mt-2 text-[13px] text-kay-muted">Nothing sent yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-kay-border-light overflow-hidden rounded-2xl border border-kay-border-light bg-kay-surface-elevated">
            {log.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] text-kay-fg">{entry.subject}</p>
                  <p className="text-[12px] text-kay-subtle">
                    {AUDIENCE_LABELS[entry.audience]?.label ?? entry.audience}
                    {entry.sentBy ? ` · by ${entry.sentBy}` : ""}
                  </p>
                </div>
                <p className="text-[12px] tabular-nums text-kay-muted sm:text-right">
                  {when.format(new Date(entry.sentAt))} · {entry.sent} sent
                  {entry.failed ? <span className="text-red-600"> · {entry.failed} failed</span> : null}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}
