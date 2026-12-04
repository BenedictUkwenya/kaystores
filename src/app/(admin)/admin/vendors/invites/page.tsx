import Link from "next/link";
import { requireAdmin } from "@/lib/auth/roles";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminInviteForm } from "@/components/admin/AdminInviteForm";
import { AdminPendingInviteActions } from "@/components/admin/AdminPendingInviteActions";
import { fetchPendingRoleInvites } from "@/lib/admin/users";

export default async function AdminVendorInvitesPage() {
  await requireAdmin();
  const pending = (await fetchPendingRoleInvites()).filter(
    (invite) => invite.role === "vendor",
  );

  return (
    <DashboardLayout
      back={{ href: "/admin/vendors", label: "Vendors" }}
      title="Invite vendor"
      description="Invited vendors are approved straight away."
      actions={
        <Link
          href="/admin/vendors/applications"
          className="inline-flex h-10 items-center rounded-full border border-kay-border px-5 text-[12px] font-medium hover:border-kay-fg"
        >
          View applications
        </Link>
      }
    >
      <div className="max-w-2xl rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-5 sm:p-8">
        <AdminInviteForm />
      </div>

      {pending.length > 0 && (
        <section className="mt-6 rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-5 sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-kay-subtle">
            Waiting to join
          </p>
          <ul className="mt-4 divide-y divide-kay-border-light">
            {pending.map((invite) => (
              <li
                key={invite.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[14px] font-medium text-kay-fg">{invite.email}</p>
                  <p className="text-[12px] text-kay-muted">
                    {invite.businessName || "Vendor"} ·{" "}
                    {invite.inviteMode === "instant" ? "Instant access" : "Profile first"}
                  </p>
                </div>
                <AdminPendingInviteActions invite={invite} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </DashboardLayout>
  );
}
