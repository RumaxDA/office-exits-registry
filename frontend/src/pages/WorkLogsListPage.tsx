import { useCallback, useEffect, useState } from "react";
import { fetchWorkers, type Worker } from "../api/workers";
import { fetchWorkLogs, type WorkLog } from "../api/workLogs";
import { useToast } from "../context/ToastContext";

export function WorkLogsListPage() {
  const toast = useToast();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [workersData, logsData] = await Promise.all([
        fetchWorkers(),
        fetchWorkLogs(),
      ]);
      setWorkers(workersData);
      setLogs(logsData);
    } catch (error) {
      console.error("[WorkLogsListPage] Błąd pobierania danych:", error);
      toast.error("Nie udało się pobrać listy wyjść.");
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const workerMap = new Map<number, Worker>(workers.map((w) => [w.id, w]));

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Lista wyjść prywatnych
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Zapisane wyjścia pracowników i czas do odrobienia w minutach.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={isLoading}
          className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {isLoading ? "Odświeżanie..." : "Odśwież"}
        </button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Zapisane wyjścia ({logs.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Pracownik</th>
                <th className="px-4 py-3">Od</th>
                <th className="px-4 py-3">Do</th>
                <th className="px-4 py-3">Czas</th>
                <th className="px-4 py-3">Opis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-slate-500 dark:text-slate-400"
                  >
                    {isLoading
                      ? "Ładowanie wpisów..."
                      : "Brak zapisanych wyjść."}
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const w = workerMap.get(log.worker);
                  return (
                    <tr key={log.id}>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                        {w
                          ? `${w.last_name} ${w.first_name}`
                          : `Pracownik #${log.worker}`}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {new Date(log.start_time).toLocaleString("pl-PL")}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {new Date(log.end_time).toLocaleString("pl-PL")}
                      </td>
                      <td className="px-4 py-3 font-semibold text-sky-600 dark:text-sky-400">
                        {log.total_time} min
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {log.description || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
