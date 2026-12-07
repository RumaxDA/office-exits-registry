import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  DEPARTMENT_LABELS,
  fetchWorkers,
  toggleWorkerActive,
  type DepartmentCode,
  type Worker,
} from "../api/workers";
import { useToast } from "../context/ToastContext";

type StatusFilter = "all" | "active" | "inactive";

function getInitials(firstName: string, lastName: string): string {
  const first = firstName.trim().charAt(0).toUpperCase();
  const last = lastName.trim().charAt(0).toUpperCase();
  return `${first}${last}` || "?";
}

function getDepartmentLabel(code: string): string {
  return DEPARTMENT_LABELS[code as DepartmentCode] ?? code;
}

export function WorkersPage() {
  const toast = useToast();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [updatingIds, setUpdatingIds] = useState<Record<number, boolean>>({});

  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");

  const loadWorkers = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const data = await fetchWorkers();
      setWorkers(data);
    } catch (err) {
      console.error("[WorkersPage] Błąd podczas pobierania pracowników:", err);
      setLoadError(true);
      toast.error("Nie udało się pobrać listy pracowników.");
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadWorkers();
  }, [loadWorkers]);

  const handleToggleStatus = async (worker: Worker) => {
    const nextStatus = !worker.is_active;
    setUpdatingIds((prev) => ({ ...prev, [worker.id]: true }));

    try {
      const updated = await toggleWorkerActive(worker.id, nextStatus);
      setWorkers((prev) =>
        prev.map((item) => (item.id === worker.id ? updated : item)),
      );
      toast.success(
        nextStatus
          ? `Aktywowano pracownika: ${worker.first_name} ${worker.last_name}.`
          : `Dezaktywowano pracownika: ${worker.first_name} ${worker.last_name}.`,
      );
    } catch (err) {
      console.error("[WorkersPage] Błąd zmiany statusu pracownika:", err);
      toast.error("Nie udało się zmienić statusu pracownika.");
    } finally {
      setUpdatingIds((prev) => {
        const copy = { ...prev };
        delete copy[worker.id];
        return copy;
      });
    }
  };

  const filteredWorkers = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return workers.filter((worker) => {
      if (statusFilter === "active" && !worker.is_active) return false;
      if (statusFilter === "inactive" && worker.is_active) return false;

      if (
        departmentFilter !== "ALL" &&
        worker.department !== departmentFilter
      ) {
        return false;
      }

      if (normalizedQuery) {
        const fullName =
          `${worker.first_name} ${worker.last_name}`.toLowerCase();
        const reverseName =
          `${worker.last_name} ${worker.first_name}`.toLowerCase();
        const deptName = getDepartmentLabel(worker.department).toLowerCase();
        const deptCode = worker.department.toLowerCase();

        return (
          fullName.includes(normalizedQuery) ||
          reverseName.includes(normalizedQuery) ||
          deptName.includes(normalizedQuery) ||
          deptCode.includes(normalizedQuery)
        );
      }

      return true;
    });
  }, [workers, searchQuery, departmentFilter, statusFilter]);

  const stats = useMemo(() => {
    const activeCount = workers.filter((w) => w.is_active).length;
    return {
      total: workers.length,
      active: activeCount,
      inactive: workers.length - activeCount,
    };
  }, [workers]);

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Nagłówek sekcji */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Kadry i ewidencja
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Lista pracowników
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Łącznie:{" "}
            <span className="font-semibold text-slate-900 dark:text-slate-200">
              {stats.total}
            </span>{" "}
            (aktywnych:{" "}
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {stats.active}
            </span>
            , nieaktywnych:{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {stats.inactive}
            </span>
            )
          </p>
        </div>

        <Link
          to="/workers/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 dark:bg-sky-600 dark:hover:bg-sky-500"
        >
          <span aria-hidden="true">+</span>
          <span>Dodaj pracownika</span>
        </Link>
      </div>

      {/* Pasek wyszukiwania i filtrów */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-12">
        <div className="md:col-span-5">
          <label htmlFor="workers-search" className="sr-only">
            Szukaj pracownika
          </label>
          <input
            id="workers-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Szukaj po imieniu, nazwisku lub wydziale..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div className="md:col-span-4">
          <label htmlFor="workers-department-filter" className="sr-only">
            Filtruj po wydziale
          </label>
          <select
            id="workers-department-filter"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="ALL">Wszystkie wydziały</option>
            {Object.entries(DEPARTMENT_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {code} — {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950 md:col-span-3">
          {(
            [
              { id: "active", label: "Aktywni" },
              { id: "inactive", label: "Nieaktywni" },
              { id: "all", label: "Wszyscy" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.id
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Zawartość: ładowanie / błąd / pusta lista / tabela */}
      {isLoading ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
            />
          ))}
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-6 py-10 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
          <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
            Wystąpił problem podczas ładowania listy pracowników.
          </p>
          <button
            type="button"
            onClick={() => void loadWorkers()}
            className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300"
          >
            Spróbuj ponownie
          </button>
        </div>
      ) : filteredWorkers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Brak pracowników spełniających wybrane kryteria
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Zmień filtry wyszukiwania lub dodaj nowego pracownika do bazy.
          </p>
        </div>
      ) : (
        <>
          {/* Tabela na większe ekrany */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 md:block">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
              <thead className="bg-slate-50/80 dark:bg-slate-950/60">
                <tr>
                  <th
                    scope="col"
                    className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Pracownik
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Wydział / komórka
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Akcje
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredWorkers.map((worker) => {
                  const isBusy = Boolean(updatingIds[worker.id]);
                  return (
                    <tr
                      key={worker.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                            {getInitials(worker.first_name, worker.last_name)}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              {worker.last_name} {worker.first_name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              ID #{worker.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {worker.department}
                          </span>
                          <span className="text-sm text-slate-700 dark:text-slate-300">
                            {getDepartmentLabel(worker.department)}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        {worker.is_active ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Aktywny
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Nieaktywny
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleStatus(worker)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {isBusy
                            ? "Zapisywanie..."
                            : worker.is_active
                              ? "Dezaktywuj"
                              : "Aktywuj"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Karty na urządzenia mobilne */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredWorkers.map((worker) => {
              const isBusy = Boolean(updatingIds[worker.id]);
              return (
                <article
                  key={worker.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                        {getInitials(worker.first_name, worker.last_name)}
                      </div>
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {worker.last_name} {worker.first_name}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {worker.department} •{" "}
                          {getDepartmentLabel(worker.department)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        worker.is_active
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {worker.is_active ? "Aktywny" : "Nieaktywny"}
                    </span>
                  </div>

                  <div className="flex justify-end border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleStatus(worker)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {isBusy
                        ? "Zapisywanie..."
                        : worker.is_active
                          ? "Dezaktywuj"
                          : "Aktywuj"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
