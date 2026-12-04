import { useState } from "react";
import type { CreateWorkerPayload } from "../api/workers";
import { WorkerForm } from "../components/organisms/WorkerForm";

export function WorkerCreatePage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleCreateWorker = async (payload: CreateWorkerPayload) => {
    setIsSubmitting(true);
    setMessage(null);
    try {
      // TODO: podepnij wywołanie POST /api/workers/ przez warstwę src/api/workers.ts
      setMessage(
        `Przygotowano pracownika: ${payload.first_name} ${payload.last_name}`,
      );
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

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <WorkerForm onSubmit={handleCreateWorker} isSubmitting={isSubmitting} />
    </section>
  );
}
