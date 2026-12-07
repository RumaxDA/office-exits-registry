import { useState } from "react";
import { createWorker, type CreateWorkerPayload } from "../api/workers";
import { WorkerForm } from "../components/organisms/WorkerForm";
import { useToast } from "../context/ToastContext";

export function WorkerCreatePage() {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleCreateWorker = async (payload: CreateWorkerPayload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await createWorker(payload);
      toast.success("Pomyślnie dodano pracownika.");
    } catch (err) {
      console.error("[Workers] Błąd podczas dodawania pracownika:", err);
      setSubmitError("Nie udało się dodać pracownika.");
      toast.error("Nie udało się dodać pracownika.");
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100 sm:text-2xl">
          Dodaj Pracownika
        </h1>
      </div>

      {submitError && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {submitError}
        </div>
      )}

      <WorkerForm onSubmit={handleCreateWorker} isSubmitting={isSubmitting} />
    </section>
  );
}
