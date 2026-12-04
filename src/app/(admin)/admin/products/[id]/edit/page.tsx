import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/roles";
import { fetchVendorById } from "@/lib/admin/repository";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { VendorProductForm } from "@/components/vendor/VendorProductForm";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapProductRow } from "@/types/product";

type Props = { params: Promise<{ id: string }> };

export default async function EditAdminProductPage({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  const admin = createAdminClient();
  const { data } = await admin!
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const product = mapProductRow(data);
  const vendor = product.vendor_id
    ? await fetchVendorById(product.vendor_id)
    : null;

  return (
    <DashboardLayout
      back={{ href: "/admin/products", label: "Products" }}
      title={product.name}
      description={product.vendor_id ? `Listed by ${vendor?.businessName ?? "a vendor"}` : "Kay-owned stock"}
    >
      <VendorProductForm
        variant="admin"
        product={product}
        vendorId={product.vendor_id}
        canListAfterDark={
          product.vendor_id ? Boolean(vendor?.canListAfterDark) : true
        }
        canListTable={
          product.vendor_id ? Boolean(vendor?.canListTable) : true
        }
      />
    </DashboardLayout>
  );
}
