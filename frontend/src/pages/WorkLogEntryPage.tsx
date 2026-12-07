import { useCallback, useEffect, useState } from "react";
import { fetchWorkers, type Worker } from "../api/workers";
import { bulkCreateWorkLogs, type CreateWorkLogPayload } from "../api/workLogs";
import { WorkLogCarouselForm } from "../components/organisms/WorkLogCarouselForm";
import { useToast } from "../context/ToastContext";

export function WorkLogEntryPage() {
  const toast = useToast();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadWorkers = useCallback(async () => {
    try {
      const workersData = await fetchWorkers();
      setWorkers(workersData);
    } catch (error) {
      console.error("[WorkLogEntryPage] Błąd pobierania pracowników:", error);
      toast.error("Nie udało się pobrać listy pracowników.");
    }
  }, [toast]);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  const handleBulkCreate = async (payload: CreateWorkLogPayload[]) => {
    setIsSubmitting(true);
    try {
      await bulkCreateWorkLogs(payload);
      toast.success(`Zapisano ${payload.length} wpisów wyjść.`);
    } catch (error) {
      console.error("[WorkLogEntryPage] Błąd bulk-create:", error);
      toast.error("Nie udało się zapisać paczki wyjść. Sprawdź dane.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Wpis wyjść prywatnych
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Przełączaj się między kartami wpisów, korzystaj z konwertera obok i
          wyślij całą paczkę jednym kliknięciem.
        </p>
      </div>

      <WorkLogCarouselForm
        workers={workers}
        onSubmitBulk={handleBulkCreate}
        isSubmitting={isSubmitting}
      />
    </main>
  );
}
