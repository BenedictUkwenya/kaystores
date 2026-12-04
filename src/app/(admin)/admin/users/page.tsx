import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/roles";
import { fetchAllUsers, fetchPendingRoleInvites } from "@/lib/admin/users";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminUsersList } from "@/components/admin/AdminUsersList";
import { AdminRoleInviteForm } from "@/components/admin/AdminRoleInviteForm";

export default async function AdminUsersPage() {
  const ctx = await requireAdmin();
  const [users, pendingInvites] = await Promise.all([fetchAllUsers(), fetchPendingRoleInvites()]);

  return (
    <DashboardLayout
      title="Users"
      description={`${users.length} accounts${pendingInvites.length ? ` · ${pendingInvites.length} invited` : ""}`}
      actions={
        <a
          href="#invite"
          className="inline-flex h-10 items-center rounded-full bg-kay-accent px-4 text-[12px] font-medium text-kay-accent-fg"
        >
          Invite someone
        </a>
      }
    >
      <Suspense>
        <AdminUsersList users={users} pendingInvites={pendingInvites} currentAdminId={ctx.userId} />
      </Suspense>
      <div id="invite" className="mt-10 max-w-2xl scroll-mt-20">
        <AdminRoleInviteForm />
      </div>
    </DashboardLayout>
  );
}
