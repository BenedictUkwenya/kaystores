import { requireVendor } from "@/lib/auth/roles";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { VendorProductForm } from "@/components/vendor/VendorProductForm";

export default async function NewVendorProductPage() {
  const { vendor } = await requireVendor();

  return (
    <DashboardLayout
      title="Add product"
      description="Live listings show on Kay straight away."
    >
      <VendorProductForm
        vendorId={vendor.id}
        canListAfterDark={vendor.canListAfterDark}
        canListTable={vendor.canListTable}
      />
    </DashboardLayout>
  );
}
