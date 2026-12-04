import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/roles";
import { fetchAllVendors, fetchVendorById } from "@/lib/admin/repository";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminProductOwnerPicker } from "@/components/admin/AdminProductOwnerPicker";
import { VendorProductForm } from "@/components/vendor/VendorProductForm";

type Props = {
  searchParams: Promise<{ vendorId?: string; owner?: string }>;
};

export default async function AdminNewProductPage({ searchParams }: Props) {
  await requireAdmin();
  const { vendorId, owner } = await searchParams;

  if (!vendorId && owner !== "kay") {
    const vendors = await fetchAllVendors("approved");
    return (
      <DashboardLayout
        back={{ href: "/admin/products", label: "Products" }}
        title="Add a product"
        description="Who owns this stock?"
      >
        <AdminProductOwnerPicker vendors={vendors} />
      </DashboardLayout>
    );
  }

  if (owner === "kay") {
    return (
      <DashboardLayout
        title="Add Kay product"
        description="Kay-owned stock. No vendor payout."
      >
        <VendorProductForm
          variant="admin"
          canListAfterDark
          canListTable
          initialBrand="Kay Stores"
        />
      </DashboardLayout>
    );
  }

  if (!vendorId) notFound();
  const vendor = await fetchVendorById(vendorId);
  if (!vendor || vendor.status !== "approved") notFound();

  return (
    <DashboardLayout
      title="Add one product"
      description={`Listing for ${vendor.businessName}. Got lots? Use Import.`}
    >
      <VendorProductForm
        variant="admin"
        vendorId={vendor.id}
        canListAfterDark={vendor.canListAfterDark}
        canListTable={vendor.canListTable}
        initialBrand={vendor.businessName}
      />
    </DashboardLayout>
  );
}
