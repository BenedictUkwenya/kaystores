import Link from "next/link";
import { requireAdmin } from "@/lib/auth/roles";
import { fetchAllVendors } from "@/lib/admin/repository";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminVendorActions } from "@/components/admin/AdminVendorActions";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import { IconCheckCircle } from "@/components/ui/Icons";
import type { Vendor } from "@/types/dashboard";

export default async function AdminVendorApplicationsPage() {
  await requireAdmin();
  const vendors = await fetchAllVendors("pending", {
    onboardingSource: "self_apply",
  });

  return (
    <DashboardLayout
      back={{ href: "/admin/vendors", label: "Vendors" }}
      title="Vendor applications"
      description="Vendors who applied themselves."
      actions={
        <Link
          href="/admin/vendors/invites"
          className="inline-flex h-10 items-center rounded-full border border-kay-border px-5 text-[12px] font-medium hover:border-kay-fg"
        >
          Invite instead
        </Link>
      }
    >
      {vendors.length === 0 ? (
        <DashboardEmptyState
          icon={<IconCheckCircle className="h-6 w-6" />}
          title="Queue is clear"
          description="Nothing waiting for review."
          actionHref="/admin/vendors/invites"
          actionLabel="Invite a vendor"
          secondaryHref="/admin/vendors"
          secondaryLabel="All vendors"
        />
      ) : (
        <ul className="space-y-3">
          {vendors.map((v: Vendor) => (
            <li
              key={v.id}
              className="rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-4 sm:p-5"
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-serif text-[20px] text-kay-fg">
                      {v.businessName}
                    </p>
                    <StatusBadge status={v.status} />
                  </div>
                  <p className="mt-2 text-[13px] text-kay-muted">
                    {v.contactName} · {v.contactEmail} · {v.contactPhone}
                  </p>
                  {v.nin && (
                    <p className="mt-2 text-[13px] text-kay-fg">
                      NIN{" "}
                      <span className="font-mono tracking-wide">{v.nin}</span>
                    </p>
                  )}
                  <p className="mt-3 line-clamp-4 text-[13px] leading-relaxed text-kay-muted">
                    {v.catalogDescription}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-kay-subtle">
                    <span className="rounded-full border border-kay-border-light px-2.5 py-1">
                      Self apply
                    </span>
                    <span className="rounded-full border border-kay-border-light px-2.5 py-1">
                      Applied {new Date(v.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="w-full lg:max-w-sm">
                  <AdminVendorActions vendor={v} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}
