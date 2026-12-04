import { useState } from "react";
import { Button } from "../components/atoms/Button";
import { FormField } from "../components/molecules/FormField";

function formatMinutesAsHoursAndMinutes(totalMinutes: number): {
  decimalHours: string;
  hmLabel: string;
} {
  const sign = totalMinutes < 0 ? "-" : "";
  const absMinutes = Math.abs(totalMinutes);
  const hours = Math.floor(absMinutes / 60);
  const mins = Math.round((absMinutes % 60) * 100) / 100;
  const decimalHours = `${sign}${(totalMinutes / 60).toFixed(2).replace(".", ",")} h`;
  const hmLabel = `${sign}${hours} h ${mins} min`;
  return { decimalHours, hmLabel };
}

export function TimeConverterPage() {
  const [hoursInput, setHoursInput] = useState("");
  const [minutesInput, setMinutesInput] = useState("");

  const parsedHours = Number(hoursInput.replace(",", "."));
  const hasValidHours =
    hoursInput.trim() !== "" && Number.isFinite(parsedHours);
  const hoursToMinutesResult = hasValidHours
    ? `${Math.round(parsedHours * 60 * 100) / 100} min`
    : "—";

  const parsedMinutes = Number(minutesInput.replace(",", "."));
  const hasValidMinutes =
    minutesInput.trim() !== "" && Number.isFinite(parsedMinutes);
  const minutesToHoursResult = hasValidMinutes
    ? formatMinutesAsHoursAndMinutes(parsedMinutes)
    : null;

  const handleClear = () => {
    setHoursInput("");
    setMinutesInput("");
  };

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">
            Konwerter czasu: godziny ↔ minuty
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Szybkie przeliczanie czasu wyjść i nadgodzin na potrzeby ewidencji.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={handleClear}
          className="w-full shrink-0 sm:w-auto"
        >
          Wyczyść pola
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
        {/* Godziny -> Minuty */}
        <div className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Godziny na minuty
          </h2>
          <FormField
            id="hours-to-minutes"
            label="Liczba godzin"
            type="text"
            inputMode="decimal"
            placeholder="np. 1.5 lub 2,25"
            value={hoursInput}
            onChange={(e) => setHoursInput(e.target.value)}
          />
          <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800/70">
            <span className="block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Wynik w minutach
            </span>
            <p className="mt-1 wrap-break-word text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">
              {hoursToMinutesResult}
            </p>
          </div>
        </div>

        {/* Minuty -> Godziny */}
        <div className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Minuty na godziny
          </h2>
          <FormField
            id="minutes-to-hours"
            label="Liczba minut"
            type="text"
            inputMode="decimal"
            placeholder="np. 90 lub 135"
            value={minutesInput}
            onChange={(e) => setMinutesInput(e.target.value)}
          />
          <div className="space-y-1 rounded-lg bg-slate-50 p-4 dark:bg-slate-800/70">
            <span className="block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Wynik w godzinach
            </span>
            {minutesToHoursResult ? (
              <>
                <p className="mt-1 wrap-break-word text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">
                  {minutesToHoursResult.hmLabel}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Ułamek dziesiętny: {minutesToHoursResult.decimalHours}
                </p>
              </>
            ) : (
              <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">
                —
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
