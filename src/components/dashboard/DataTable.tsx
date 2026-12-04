import type { ReactNode } from "react";

type Column<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
  /** Hide from auto-generated mobile card rows */
  hideOnMobile?: boolean;
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  keyFn: (row: T) => string;
  emptyMessage?: string;
};

export function DataTable<T>({
  columns,
  rows,
  keyFn,
  emptyMessage = "Nothing here yet.",
}: Props<T>) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-kay-border bg-kay-surface-elevated px-4 py-14 text-center sm:px-6">
        <p className="text-[14px] text-kay-muted">{emptyMessage}</p>
      </div>
    );
  }

  const [titleColumn, ...restColumns] = columns;
  const mobileColumns = restColumns.filter((col) => !col.hideOnMobile);

  return (
    <>
      <ul className="space-y-2.5 lg:hidden">
        {rows.map((row) => (
          <li
            key={keyFn(row)}
            className="rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-4"
          >
            <div className="text-[14px] text-kay-fg">{titleColumn.render(row)}</div>
            <dl className={`space-y-2 ${mobileColumns.length ? "mt-3 border-t border-kay-border-light pt-3" : ""}`}>
              {mobileColumns.map((col) => (
                <div
                  key={col.key}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"
                >
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-kay-subtle">
                    {col.header}
                  </dt>
                  <dd className="text-right text-[13px] text-kay-fg">
                    {col.render(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-2xl border border-kay-border-light bg-kay-surface-elevated lg:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-kay-border-light bg-kay-surface/60">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-kay-subtle ${col.className ?? ""}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-kay-border-light">
              {rows.map((row) => (
                <tr
                  key={keyFn(row)}
                  className="transition-colors hover:bg-kay-surface/50"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-5 py-3.5 text-kay-fg ${col.className ?? ""}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
