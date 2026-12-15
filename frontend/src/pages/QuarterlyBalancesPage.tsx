import { useCallback, useEffect, useMemo, useState } from "react";
import {
  downloadQuarterlySummaryXlsxFromApi,
  fetchQuarterlySummary,
  type PaginatedResponse,
  type QuarterlySummaryRow,
  sendDepartmentQuarterlyReports,
} from "../api/workLogs";
import { QuarterlyBalancesTable } from "../components/organisms/QuarterlyBalancesTable";
import { useToast } from "../context/ToastContext";
import { Button } from "../components/atoms/Button";
import { ConfirmModal } from "../components/atoms/ConfirmModal";

function getCurrentQuarter(date = new Date()): string {
  const year = date.getFullYear();
  const quarter = Math.floor(date.getMonth() / 3) + 1;
  return `${year}-Q${quarter}`;
}

function buildQuarterOptions(
  centerQuarter: string,
  pastCount = 6,
  futureCount = 2,
): string[] {
  const match = /^(\d{4})-Q([1-4])$/.exec(centerQuarter);
  const baseYear = match ? Number(match[1]) : new Date().getFullYear();
  const baseQuarter = match
    ? Number(match[2])
    : Math.floor(new Date().getMonth() / 3) + 1;

  const centerIndex = baseYear * 4 + (baseQuarter - 1);
  const startIndex = centerIndex - pastCount;
  const endIndex = centerIndex + futureCount;

  const options: string[] = [];
  for (let idx = endIndex; idx >= startIndex; idx--) {
    const year = Math.floor(idx / 4);
    const q = (idx % 4) + 1;
    options.push(`${year}-Q${q}`);
  }
  return options;
}

function extractRows(
  data:
    | QuarterlySummaryRow[]
    | PaginatedResponse<QuarterlySummaryRow>
    | null
    | undefined,
): QuarterlySummaryRow[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && Array.isArray(data.results)) {
    return data.results;
  }
  return [];
}

export function QuarterlyBalancesPage() {
  const toast = useToast();
  const defaultQuarter = useMemo(() => getCurrentQuarter(), []);
  const quarterOptions = useMemo(
    () => buildQuarterOptions(defaultQuarter, 6, 2),
    [defaultQuarter],
  );

  const [selectedQuarter, setSelectedQuarter] =
    useState<string>(defaultQuarter);
  const [ordering, setOrdering] = useState<string>("last_name");
  const [page, setPage] = useState<number>(1);
  const [hasNextPage, setHasNextPage] = useState<boolean>(false);
  const [hasPrevPage, setHasPrevPage] = useState<boolean>(false);
  const [rows, setRows] = useState<QuarterlySummaryRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isSendingReports, setIsSendingReports] = useState(false);
  const [isConfirmSendOpen, setIsConfirmSendOpen] = useState(false);

  const executeSendDepartmentReports = async () => {
    if (!selectedQuarter) return;
    setIsConfirmSendOpen(false);
    setIsSendingReports(true);
    try {
      await sendDepartmentQuarterlyReports({
        quarter: selectedQuarter,
        ordering,
      });
      toast.success(
        "Zlecono wysyłkę raportów kwartalnych do odbiorców wydziałowych.",
      );
    } catch {
      toast.error("Nie udało się zlecić wysyłki raportów do wydziałów.");
    } finally {
      setIsSendingReports(false);
    }
  };

  const loadSummary = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchQuarterlySummary({
        quarter: selectedQuarter,
        ordering,
        page,
      });

      const list = extractRows(data);
      setRows(list);

      if (data && !Array.isArray(data)) {
        setHasNextPage(Boolean(data.next));
        setHasPrevPage(Boolean(data.previous));
      } else {
        setHasNextPage(false);
        setHasPrevPage(false);
      }
    } catch (error) {
      console.error("[QuarterlyBalancesPage] Błąd pobierania bilansu:", error);
      toast.error("Nie udało się pobrać bilansu kwartalnego.");
      setRows([]);
      setHasNextPage(false);
      setHasPrevPage(false);
    } finally {
      setIsLoading(false);
    }
  }, [selectedQuarter, ordering, page, toast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleQuarterChange = (nextQuarter: string) => {
    setSelectedQuarter(nextQuarter);
    setPage(1);
  };

  const handleToggleOrdering = (field: string) => {
    setOrdering((prev) => (prev === field ? `-${field}` : field));
    setPage(1);
  };

  const handleExportXlsx = async () => {
    if (rows.length === 0 || isExporting || isLoading) return;

    setIsExporting(true);
    try {
      await downloadQuarterlySummaryXlsxFromApi({
        quarter: selectedQuarter,
        ordering,
      });
      toast.success(`Pobrano plik XLSX dla kwartału ${selectedQuarter}.`);
    } catch (error) {
      console.error("[QuarterlyBalancesPage] Błąd eksportu XLSX:", error);
      toast.error("Nie udało się wygenerować pliku XLSX.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">
            Bilans kwartalny
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Zestawienie wyjść pracowników w wybranym kwartale (bez uwzględnienia
            nadgodzin).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="quarter-select"
            className="text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Kwartał:
          </label>
          <select
            id="quarter-select"
            value={selectedQuarter}
            onChange={(e) => handleQuarterChange(e.target.value)}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 shadow-sm transition focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {quarterOptions.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadSummary}
            disabled={isLoading || isExporting}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isLoading ? "Ładowanie..." : "Odśwież"}
          </button>

          {/* <button
            type="button"
            onClick={handleExportXlsx}
            disabled={isLoading || isExporting || rows.length === 0}
            className="cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isExporting ? "Generowanie XLSX..." : "Eksportuj XLSX"}
          </button> */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="primary"
              disabled={isExporting || isSendingReports}
              onClick={() => void handleExportXlsx()}
            >
              {isExporting ? "Generowanie..." : "Generuj raport"}
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={isSendingReports || isExporting}
              onClick={() => setIsConfirmSendOpen(true)}
            >
              {isSendingReports ? "Zlecanie..." : "Prześlij do naczelników"}
            </Button>
            <ConfirmModal
              isOpen={isConfirmSendOpen}
              title="Potwierdzenie wysyłki"
              description="Czy na pewno chcesz wysłać raporty do naczelników ?"
              confirmLabel="Wyślij"
              cancelLabel="Anuluj"
              isSubmitting={isSendingReports}
              onConfirm={() => void executeSendDepartmentReports()}
              onCancel={() => setIsConfirmSendOpen(false)}
            />
          </div>
        </div>
      </div>

      <QuarterlyBalancesTable
        quarter={selectedQuarter}
        rows={rows}
        isLoading={isLoading}
        ordering={ordering}
        onToggleOrdering={handleToggleOrdering}
        page={page}
        hasPrevPage={hasPrevPage}
        hasNextPage={hasNextPage}
        onPageChange={setPage}
      />
    </section>
  );
}
