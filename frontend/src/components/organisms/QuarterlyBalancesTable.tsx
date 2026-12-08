import type { QuarterlySummaryRow } from "../../api/workLogs";

interface QuarterlyBalancesTableProps {
  quarter: string;
  rows: QuarterlySummaryRow[];
  isLoading: boolean;
  ordering: string;
  onToggleOrdering: (field: string) => void;
  page: number;
  hasPrevPage: boolean;
  hasNextPage: boolean;
  onPageChange: (nextPage: number) => void;
}

function formatMinutesAsHoursAndMinutes(totalMinutes: number): string {
  const safeMinutes = Number.isFinite(totalMinutes)
    ? Math.max(0, Math.trunc(totalMinutes))
    : 0;
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;
  return hours === 0 ? `${minutes} min` : `${hours} h ${minutes} min`;
}

export function QuarterlyBalancesTable({
  quarter,
  rows,
  isLoading,
  ordering,
  onToggleOrdering,
  page,
  hasPrevPage,
  hasNextPage,
  onPageChange,
}: QuarterlyBalancesTableProps) {
  const renderSortIndicator = (field: string) => {
    if (ordering === field) return " ↑";
    if (ordering === `-${field}`) return " ↓";
    return "";
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Kwartał {quarter} ({rows.length})
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onToggleOrdering("last_name")}
                  className="cursor-pointer font-semibold uppercase hover:text-slate-900 dark:hover:text-white"
                >
                  Pracownik (wydział){renderSortIndicator("last_name")}
                </button>
              </th>
              <th className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onToggleOrdering("total_minutes")}
                  className="cursor-pointer font-semibold uppercase hover:text-slate-900 dark:hover:text-white"
                >
                  Czas wyjść (min){renderSortIndicator("total_minutes")}
                </button>
              </th>
              <th className="px-4 py-3 text-right">Czas wyjść (h + min)</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                >
                  Ładowanie danych dla kwartału {quarter}...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                >
                  Brak wpisów wyjść dla kwartału {quarter}.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const label =
                  row.worker_label ||
                  `${row.last_name ?? ""} ${row.first_name ?? ""}`.trim() ||
                  `Pracownik #${row.worker_id}`;

                return (
                  <tr
                    key={row.worker_id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {label}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-sky-600 dark:text-sky-400">
                      {row.total_minutes} min
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">
                      {formatMinutesAsHoursAndMinutes(row.total_minutes)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {(hasPrevPage || hasNextPage) && (
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm dark:border-slate-800">
          <button
            type="button"
            disabled={!hasPrevPage || isLoading}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Poprzednia
          </button>
          <span className="text-slate-600 dark:text-slate-400">
            Strona {page}
          </span>
          <button
            type="button"
            disabled={!hasNextPage || isLoading}
            onClick={() => onPageChange(page + 1)}
            className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Następna
          </button>
        </div>
      )}
    </div>
  );
}
