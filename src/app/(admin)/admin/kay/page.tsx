import { requireAdmin } from "@/lib/auth/roles";
import { listFeaturedSlots } from "@/lib/ai/featured";
import { getProducts } from "@/lib/products/queries";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminKayFeatured } from "@/components/admin/AdminKayFeatured";

export default async function AdminKayPage() {
  await requireAdmin();
  const [{ products }, slots] = await Promise.all([
    getProducts({ pageSize: 200, sort: "name-asc" }),
    listFeaturedSlots(),
  ]);

  return (
    <DashboardLayout
      title="Kay featured"
      description="Paid placements Kay recommends while their dates are active."
    >
      <AdminKayFeatured
        slots={slots}
        products={products.map((product) => ({
          id: product.id,
          name: product.name,
          price: product.price,
        }))}
      />
    </DashboardLayout>
  );
}
