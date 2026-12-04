import { requireVendor } from "@/lib/auth/roles";
import { getVendorWalletSummary } from "@/lib/vendors/repository";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { WithdrawForm } from "@/components/vendor/WithdrawForm";

export default async function VendorWithdrawPage() {
  const { vendor } = await requireVendor();
  const wallet = await getVendorWalletSummary(vendor.id);

  return (
    <DashboardLayout
      title="Withdraw funds"
      description="Kay reviews each request."
    >
      <WithdrawForm available={wallet.available} />
    </DashboardLayout>
  );
}
