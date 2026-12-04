import { requireAdmin } from "@/lib/auth/roles";
import { fetchPendingWithdrawals } from "@/lib/admin/repository";
import { byDate, byNumber, matchesQuery, oneOf, param, plural, type ListSearchParams } from "@/lib/dashboard/list";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { UrlListToolbar } from "@/components/dashboard/ListToolbar";
import { AdminWithdrawalActions } from "@/components/admin/AdminWithdrawalActions";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import { formatNaira } from "@/lib/data/home";
import { IconWallet } from "@/components/ui/Icons";

const TABS = [
  { value: "open", label: "Open", statuses: ["pending", "approved", "processing"] },
  { value: "paid", label: "Paid", statuses: ["paid"] },
  { value: "rejected", label: "Rejected", statuses: ["rejected"] },
] as const;

const SORTS = [
  { value: "oldest", label: "Oldest first" },
  { value: "newest", label: "Newest first" },
  { value: "amount", label: "Biggest amount" },
];

const STATUS_LABEL: Record<string, string> = {
  pending: "Needs approval",
  approved: "Approved · send the transfer",
  processing: "Transfer in progress",
  paid: "Paid",
  rejected: "Rejected",
};

function day(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default async function AdminPayoutsPage({ searchParams }: { searchParams: ListSearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.value === param(sp.tab)) ?? TABS[0];
  const q = param(sp.q);
  const sort = oneOf(param(sp.sort), SORTS.map((s) => s.value));

  const all = await fetchPendingWithdrawals([...tab.statuses]);
  const withdrawals = all
    .filter((w) =>
      matchesQuery(
        q,
        w.vendor?.businessName,
        w.vendor?.contactEmail,
        w.bankSnapshot.bank_name,
        w.bankSnapshot.account_name,
        w.bankSnapshot.account_number,
        w.paymentReference,
        w.amount,
      ),
    )
    .sort(sort === "amount" ? byNumber((w) => w.amount) : byDate((w) => w.createdAt, sort === "newest"));
  const total = withdrawals.reduce((sum, w) => sum + w.amount, 0);

  return (
    <DashboardLayout
      title="Payouts"
      description="Approve, send the bank transfer, then mark it paid."
    >
      <UrlListToolbar
        placeholder="Search vendor, bank, account or reference…"
        tabs={TABS.map((t) => ({ value: t.value, label: t.label, count: t.value === tab.value ? all.length : undefined }))}
        sorts={SORTS}
        summary={withdrawals.length ? `${plural(withdrawals.length, "payout")} · ${formatNaira(total)}` : undefined}
      />

      {withdrawals.length === 0 ? (
        <DashboardEmptyState
          icon={<IconWallet className="h-6 w-6" />}
          title={q ? "No payouts match" : tab.value === "open" ? "No open payouts" : `No ${tab.label.toLowerCase()} payouts`}
          description={q ? "Try another search." : "Vendor withdrawal requests show up here."}
        />
      ) : (
        <ul className="space-y-3">
          {withdrawals.map((w) => (
            <li key={w.id} className="rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p className="font-serif text-[24px] leading-none text-kay-fg">{formatNaira(w.amount)}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                        w.status === "pending" || w.status === "approved"
                          ? "bg-kay-gold-light/60 text-kay-fg"
                          : "bg-kay-surface text-kay-muted"
                      }`}
                    >
                      {STATUS_LABEL[String(w.status)] ?? String(w.status)}
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] font-medium text-kay-fg">{w.vendor?.businessName ?? w.vendorId}</p>
                  <p className="text-[12px] text-kay-muted">
                    {w.vendor?.contactEmail} · requested {day(w.createdAt)}
                    {w.paidAt ? ` · paid ${day(w.paidAt)}` : ""}
                  </p>
                  <p className="mt-2 inline-block rounded-lg bg-kay-surface px-3 py-1.5 font-mono text-[11px] text-kay-muted">
                    {w.bankSnapshot.bank_name} · {w.bankSnapshot.account_number} · {w.bankSnapshot.account_name}
                  </p>
                  {w.paymentReference && <p className="mt-1.5 text-[12px] text-kay-muted">Ref: {w.paymentReference}</p>}
                </div>
                {tab.value === "open" && (
                  <div className="w-full lg:max-w-xs">
                    <AdminWithdrawalActions withdrawal={w} />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}
