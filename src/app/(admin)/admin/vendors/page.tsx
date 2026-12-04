import Link from "next/link";
import { requireAdmin } from "@/lib/auth/roles";
import { fetchAllVendors } from "@/lib/admin/repository";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { UrlListToolbar } from "@/components/dashboard/ListToolbar";
import { byDate, byText, matchesQuery, oneOf, param, plural, type ListSearchParams } from "@/lib/dashboard/list";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import { IconPlus, IconStore, IconUsers } from "@/components/ui/Icons";
import type { Vendor } from "@/types/dashboard";

const TABS = ["all", "approved", "pending", "suspended", "rejected"] as const;
const SORTS = [
  { value: "name", label: "Name A–Z" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

export default async function AdminVendorsPage({ searchParams }: { searchParams: ListSearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = param(sp.q);
  const tab = oneOf(param(sp.tab), TABS);
  const sort = oneOf(param(sp.sort), SORTS.map((s) => s.value));
  const vendors = await fetchAllVendors();
  const searched = vendors.filter((v) => matchesQuery(q, v.businessName, v.contactName, v.contactEmail, v.contactPhone));
  const visible = searched
    .filter((v) => tab === "all" || v.status === tab)
    .sort(sort === "name" ? byText((v) => v.businessName) : byDate((v) => v.createdAt, sort === "newest"));
  const approved = vendors.filter((v) => v.status === "approved").length;
  const pending = vendors.filter((v) => v.status === "pending").length;
  const trusted = vendors.filter((v) => v.canListAfterDark).length;

  return (
    <DashboardLayout
      title="Vendors"
      description={`${approved} approved · ${pending} waiting for review · ${trusted} After Dark trusted`}
      actions={
        <>
          <Link
            href="/admin/vendors/applications"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-kay-border px-4 text-[12px] font-medium text-kay-fg hover:border-kay-fg"
          >
            <IconUsers className="h-3.5 w-3.5" />
            Applications
            {pending > 0 && (
              <span className="rounded-full bg-kay-gold px-1.5 text-[10px] font-semibold text-white">
                {pending}
              </span>
            )}
          </Link>
          <Link
            href="/admin/vendors/invites"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-kay-accent px-4 text-[12px] font-medium text-kay-accent-fg"
          >
            <IconPlus className="h-3.5 w-3.5" />
            Invite vendor
          </Link>
        </>
      }
    >
      {vendors.length === 0 ? (
        <DashboardEmptyState
          icon={<IconStore className="h-6 w-6" />}
          title="No vendors yet"
          description="Invite a partner, or wait for applications to come in."
          actionHref="/admin/vendors/invites"
          actionLabel="Send invite"
          secondaryHref="/admin/vendors/applications"
          secondaryLabel="View applications"
        />
      ) : (
        <>
        <UrlListToolbar
          placeholder="Search business, contact, email or phone…"
          tabs={TABS.map((t) => ({
            value: t,
            label: t === "all" ? "All" : t[0].toUpperCase() + t.slice(1),
            count: searched.filter((v) => t === "all" || v.status === t).length,
          }))}
          sorts={SORTS}
          summary={q ? `${plural(visible.length, "vendor")} found` : undefined}
        />
        <DataTable<Vendor>
          rows={visible}
          emptyMessage="No vendors match."
          keyFn={(v) => v.id}
          columns={[
            {
              key: "name",
              header: "Business",
              render: (v) => (
                <div>
                  <Link
                    href={`/admin/vendors/${v.id}`}
                    className="font-medium hover:text-kay-gold"
                  >
                    {v.businessName}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-kay-subtle">
                    {v.contactName}
                  </p>
                </div>
              ),
            },
            {
              key: "email",
              header: "Contact",
              render: (v) => (
                <div>
                  <p>{v.contactEmail}</p>
                  <p className="text-[11px] text-kay-subtle">{v.contactPhone || "—"}</p>
                </div>
              ),
            },
            {
              key: "source",
              header: "Onboarding",
              render: (v) => (
                <span className="capitalize text-kay-muted">
                  {v.onboardingSource.replace(/_/g, " ")}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (v) => <StatusBadge status={v.status} />,
            },
            {
              key: "trusted",
              header: "After Dark",
              render: (v) =>
                v.canListAfterDark ? (
                  <span className="font-medium text-kay-gold">Trusted</span>
                ) : (
                  <span className="text-kay-subtle">—</span>
                ),
            },
            {
              key: "table",
              header: "Kay Kitchen",
              render: (v) =>
                v.canListTable ? (
                  <span className="font-medium text-[#6b4536]">Yes</span>
                ) : (
                  <span className="text-kay-subtle">—</span>
                ),
            },
          ]}
        />
        </>
      )}
    </DashboardLayout>
  );
}
