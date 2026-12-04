import { requireAdmin } from "@/lib/auth/roles";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminShippingHubsManager } from "@/components/admin/AdminShippingHubsManager";
import { AdminShippingSettingsForm } from "@/components/admin/AdminShippingSettingsForm";
import { listShippingHubs } from "@/lib/shipping/hubs";
import { getShippingSettings } from "@/lib/shipping/settings";

export default async function AdminHubsPage() {
  await requireAdmin();
  const [hubs, settings] = await Promise.all([
    listShippingHubs(),
    getShippingSettings(),
  ]);

  return (
    <DashboardLayout
      title="Hubs & shipping"
      description="Delivery options and pickup hubs."
    >
      <div className="space-y-10">
        <AdminShippingSettingsForm initial={settings} />
        <div>
          <h2 className="font-serif text-[22px] text-kay-fg">Hubs</h2>
          <p className="mt-1 text-[13px] text-kay-muted">
            Used when Terminal live rates are enabled. Checkout routes by
            customer state.
          </p>
          <div className="mt-6">
            <AdminShippingHubsManager initialHubs={hubs} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
