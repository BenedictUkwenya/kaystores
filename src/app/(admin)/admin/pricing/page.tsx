import { requireAdmin } from "@/lib/auth/roles";
import { fetchMarkupTiersAdmin } from "@/lib/admin/pricing";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminPricingTiersManager } from "@/components/admin/AdminPricingTiersManager";

export default async function AdminPricingPage() {
  await requireAdmin();
  const tiers = await fetchMarkupTiersAdmin();

  return (
    <DashboardLayout
      title="Kay's margin"
      description="Markup added to vendor prices, by price range."
    >
      <AdminPricingTiersManager initialTiers={tiers} />
    </DashboardLayout>
  );
}
