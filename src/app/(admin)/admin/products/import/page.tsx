import { requireAdmin } from "@/lib/auth/roles";
import { fetchAllVendors } from "@/lib/admin/repository";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminProductImportWizard } from "@/components/admin/AdminProductImportWizard";

type Props = {
  searchParams: Promise<{ vendorId?: string }>;
};

export default async function AdminProductImportPage({ searchParams }: Props) {
  await requireAdmin();
  const { vendorId } = await searchParams;
  const vendors = await fetchAllVendors("approved");

  return (
    <DashboardLayout
      back={{ href: "/admin/products", label: "Products" }}
      title="Import products"
      description="Upload a CSV and images named by SKU."
    >
      <AdminProductImportWizard
        vendors={vendors}
        initialVendorId={vendorId}
      />
    </DashboardLayout>
  );
}
