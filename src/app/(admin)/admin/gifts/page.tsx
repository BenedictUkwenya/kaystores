import { requireAdmin } from "@/lib/auth/roles";
import type { ListSearchParams } from "@/lib/dashboard/list";
import { AdminBoardPage } from "@/components/jobs/AdminBoardPage";

export default async function AdminGiftsPage({ searchParams }: { searchParams: ListSearchParams }) {
  await requireAdmin();
  return <AdminBoardPage kind="gift" searchParams={await searchParams} />;
}
