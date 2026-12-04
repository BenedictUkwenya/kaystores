import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/roles";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminSupportInbox } from "@/components/admin/AdminSupportInbox";

export default async function AdminSupportPage() {
  await requireAdmin();

  return (
    <DashboardLayout
      title="Messages"
      description="Chats with customers and vendors."
    >
      <Suspense
        fallback={
          <p className="py-12 text-center text-[14px] text-kay-muted">
            Loading inbox…
          </p>
        }
      >
        <AdminSupportInbox />
      </Suspense>
    </DashboardLayout>
  );
}
