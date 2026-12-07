import { useEffect, useMemo, useRef, useState } from "react";
import type { Worker } from "../../api/workers";
import type { CreateWorkLogPayload } from "../../api/workLogs";
import { useToast } from "../../context/ToastContext";

interface DraftWorkLog {
  id: string;
  workerId: number | null;
  date: string; // YYYY-MM-DD
  startClock: string; // HH:MM
  endClock: string; // HH:MM
  description: string;
}

interface WorkLogCarouselFormProps {
  workers: Worker[];
  onSubmitBulk: (payload: CreateWorkLogPayload[]) => Promise<void>;
  isSubmitting?: boolean;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseClockToMinutes(clock: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(clock.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

function formatMinutesAsClock(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMinutes)));
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function toIsoDateTime(dateStr: string, clockStr: string): string | null {
  const mins = parseClockToMinutes(clockStr);
  if (!dateStr || mins === null) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d, Math.floor(mins / 60), mins % 60, 0, 0);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString();
}

function createEmptyDraft(defaults?: Partial<DraftWorkLog>): DraftWorkLog {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    workerId: defaults?.workerId ?? null,
    date: defaults?.date ?? getTodayDateString(),
    startClock: defaults?.startClock ?? "09:00",
    endClock: defaults?.endClock ?? "09:30",
    description: defaults?.description ?? "",
  };
}

function formatWorkerLabel(worker: Worker): string {
  return `${worker.last_name} ${worker.first_name}`.trim();
}

export function WorkLogCarouselForm({
  workers,
  onSubmitBulk,
  isSubmitting = false,
}: WorkLogCarouselFormProps) {
  const toast = useToast();

  const [drafts, setDrafts] = useState<DraftWorkLog[]>(() => [
    createEmptyDraft(),
  ]);
  const [activeIndex, setActiveIndex] = useState(0);

  // Stan wyszukiwarki pracownika (combobox)
  const [workerSearch, setWorkerSearch] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const comboboxRef = useRef<HTMLDivElement | null>(null);

  // Stan podręcznego konwertera obok formularza
  const [convHours, setConvHours] = useState<string>("0");
  const [convMinutes, setConvMinutes] = useState<string>("30");

  const activeDraft = drafts[activeIndex] ?? drafts[0];

  const activeWorkers = useMemo(
    () =>
      Array.isArray(workers)
        ? workers.filter((w) => w.is_active !== false)
        : [],
    [workers],
  );

  const selectedWorker = useMemo(
    () => activeWorkers.find((w) => w.id === activeDraft.workerId) ?? null,
    [activeWorkers, activeDraft.workerId],
  );

  // Synchronizacja tekstu w comboboxie przy przełączaniu kart w karuzeli
  useEffect(() => {
    if (!selectedWorker) {
      setWorkerSearch("");
      return;
    }
    setWorkerSearch(formatWorkerLabel(selectedWorker));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDraft.id]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        comboboxRef.current &&
        !comboboxRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredWorkers = useMemo(() => {
    const q = workerSearch.trim().toLowerCase();
    if (!q) return activeWorkers;
    return activeWorkers.filter((w) => {
      const full =
        `${w.first_name} ${w.last_name} ${w.department}`.toLowerCase();
      const rev =
        `${w.last_name} ${w.first_name} ${w.department}`.toLowerCase();
      return full.includes(q) || rev.includes(q);
    });
  }, [activeWorkers, workerSearch]);

  const updateActiveDraft = (patch: Partial<DraftWorkLog>) => {
    setDrafts((prev) =>
      prev.map((item, idx) =>
        idx === activeIndex ? { ...item, ...patch } : item,
      ),
    );
  };

  // Wyliczony czas aktywnego wpisu w minutach
  const draftDurationMinutes = useMemo(() => {
    const startMin = parseClockToMinutes(activeDraft.startClock);
    const endMin = parseClockToMinutes(activeDraft.endClock);
    if (startMin === null || endMin === null) return null;
    const diff = endMin - startMin;
    return diff > 0 ? diff : null;
  }, [activeDraft.startClock, activeDraft.endClock]);

  // Wynik podręcznego konwertera w minutach
  const converterTotalMinutes = useMemo(() => {
    const h = Math.max(0, Number(convHours) || 0);
    const m = Math.max(0, Number(convMinutes) || 0);
    return Math.floor(h * 60 + m);
  }, [convHours, convMinutes]);

  // Wstawia czas z konwertera do bieżącego wpisu (ustawiając endClock względem startClock)
  const applyConverterToDraft = () => {
    if (converterTotalMinutes <= 0) {
      toast.error("Czas w konwerterze musi być większy od 0 minut.");
      return;
    }
    const startMin = parseClockToMinutes(activeDraft.startClock);
    if (startMin === null) {
      toast.error("Najpierw podaj poprawną godzinę wyjścia.");
      return;
    }
    const newEndMin = startMin + converterTotalMinutes;
    if (newEndMin > 23 * 60 + 59) {
      toast.error("Obliczona godzina powrotu przekracza 23:59.");
      return;
    }
    updateActiveDraft({ endClock: formatMinutesAsClock(newEndMin) });
    toast.info(`Ustawiono ${converterTotalMinutes} min w aktywnym wpisie.`);
  };

  // Kopiuje czas z aktualnego wpisu (start -> end) do konwertera
  const syncDraftToConverter = () => {
    if (!draftDurationMinutes) {
      toast.error("Podaj poprawne godziny wyjścia i powrotu.");
      return;
    }
    setConvHours(String(Math.floor(draftDurationMinutes / 60)));
    setConvMinutes(String(draftDurationMinutes % 60));
  };

  const handleAddSlide = () => {
    const nextDraft = createEmptyDraft({
      date: activeDraft.date,
      startClock: activeDraft.endClock,
      endClock: formatMinutesAsClock(
        (parseClockToMinutes(activeDraft.endClock) ?? 9 * 60) + 30,
      ),
    });
    setDrafts((prev) => {
      const updated = [...prev, nextDraft];
      setActiveIndex(updated.length - 1);
      return updated;
    });
  };

  const handleRemoveSlide = (indexToRemove: number) => {
    if (drafts.length === 1) {
      setDrafts([createEmptyDraft({ date: activeDraft.date })]);
      setActiveIndex(0);
      return;
    }
    setDrafts((prev) => {
      const filtered = prev.filter((_, idx) => idx !== indexToRemove);
      const nextIdx = Math.min(activeIndex, filtered.length - 1);
      setActiveIndex(Math.max(0, nextIdx));
      return filtered;
    });
  };

  const isDraftValid = (d: DraftWorkLog): boolean => {
    if (!d.workerId || !d.date) return false;
    const s = parseClockToMinutes(d.startClock);
    const e = parseClockToMinutes(d.endClock);
    return s !== null && e !== null && e > s;
  };

  const validCount = drafts.filter(isDraftValid).length;

  const handleBulkSubmit = async () => {
    const invalidIndexes = drafts
      .map((d, idx) => (!isDraftValid(d) ? idx + 1 : null))
      .filter((n): n is number => n !== null);

    if (invalidIndexes.length > 0) {
      toast.error(
        `Popraw niekompletne wpisy nr: ${invalidIndexes.join(", ")} (pracownik oraz godzina powrotu > wyjścia).`,
      );
      setActiveIndex(invalidIndexes[0] - 1);
      return;
    }

    const payload: CreateWorkLogPayload[] = [];
    for (const d of drafts) {
      const startIso = toIsoDateTime(d.date, d.startClock);
      const endIso = toIsoDateTime(d.date, d.endClock);
      if (!d.workerId || !startIso || !endIso) continue;
      payload.push({
        worker: d.workerId,
        start_time: startIso,
        end_time: endIso,
        description: d.description.trim(),
      });
    }

    await onSubmitBulk(payload);
    setDrafts([createEmptyDraft({ date: activeDraft.date })]);
    setActiveIndex(0);
  };

  return (
    <section className="space-y-4">
      {/* Pasek karuzeli i paczki bulk */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            ← Poprzedni
          </button>

          <span className="px-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            Wpis {activeIndex + 1} / {drafts.length}
          </span>

          <button
            type="button"
            disabled={activeIndex === drafts.length - 1}
            onClick={() =>
              setActiveIndex((i) => Math.min(drafts.length - 1, i + 1))
            }
            className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Następny →
          </button>

          <button
            type="button"
            onClick={handleAddSlide}
            className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-sky-700"
          >
            <span className="text-base leading-none">+</span> Dodaj wpis
          </button>
        </div>

        <button
          type="button"
          disabled={isSubmitting || validCount === 0}
          onClick={handleBulkSubmit}
          className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting
            ? "Wysyłanie..."
            : `Zapisz wszystkie (${drafts.length})`}
        </button>
      </div>

      {/* Miniatury / pigułki wpisów do szybkiego przeskakiwania */}
      <div className="flex flex-wrap items-center gap-2">
        {drafts.map((d, idx) => {
          const w = activeWorkers.find((item) => item.id === d.workerId);
          const ok = isDraftValid(d);
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={d.id}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                isCurrent
                  ? "border-sky-600 bg-sky-50 text-sky-900 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="inline-flex cursor-pointer items-center gap-1.5"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    ok ? "bg-emerald-500" : "bg-amber-400"
                  }`}
                />
                <span>#{idx + 1}</span>
                <span className="max-w-36 truncate">
                  {w ? formatWorkerLabel(w) : "Brak pracownika"}
                </span>
              </button>

              <button
                type="button"
                aria-label={`Usuń wpis ${idx + 1}`}
                onClick={() => handleRemoveSlide(idx)}
                className="ml-0.5 cursor-pointer text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>

      {/* Główny układ: Formularz wpisu (lewo) + Konwerter obok (prawo) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Karta aktywnego formularza */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Wyjście prywatne — karta #{activeIndex + 1}
            </h2>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {draftDurationMinutes !== null
                ? `Czas: ${draftDurationMinutes} min`
                : "Sprawdź godziny"}
            </span>
          </div>

          {/* Combobox wyboru pracownika z wyszukiwaniem */}
          <div ref={comboboxRef} className="relative">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Pracownik ({activeWorkers.length})
            </label>
            <input
              type="text"
              value={workerSearch}
              placeholder="Kliknij lub wpisz nazwisko, imię, wydział..."
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setWorkerSearch(e.target.value);
                setIsDropdownOpen(true);
                if (activeDraft.workerId !== null) {
                  updateActiveDraft({ workerId: null });
                }
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            {isDropdownOpen && (
              <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                {filteredWorkers.length === 0 ? (
                  <li className="px-3.5 py-2 text-sm text-slate-500">
                    {activeWorkers.length === 0
                      ? "Brak załadowanych pracowników"
                      : "Brak pasujących aktywnych pracowników"}
                  </li>
                ) : (
                  filteredWorkers.map((w) => {
                    const label = formatWorkerLabel(w);
                    return (
                      <li key={w.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            updateActiveDraft({ workerId: w.id });
                            setWorkerSearch(label);
                            setIsDropdownOpen(false);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2 text-left text-sm text-slate-800 hover:bg-sky-50 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <span className="font-medium">{label}</span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            {w.department}
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            )}
          </div>

          {/* Data oraz godziny wyjścia i powrotu */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Data
              </label>
              <input
                type="date"
                value={activeDraft.date}
                onChange={(e) => updateActiveDraft({ date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Wyjście (HH:MM)
              </label>
              <input
                type="time"
                value={activeDraft.startClock}
                onChange={(e) =>
                  updateActiveDraft({ startClock: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Powrót (HH:MM)
              </label>
              <input
                type="time"
                value={activeDraft.endClock}
                onChange={(e) =>
                  updateActiveDraft({ endClock: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {/* Opis / notatka z zeszytu */}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Opis / uwaga (opcjonalnie)
            </label>
            <input
              type="text"
              maxLength={255}
              value={activeDraft.description}
              onChange={(e) =>
                updateActiveDraft({ description: e.target.value })
              }
              placeholder="Np. sprawa urzędowa, lekarz..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        {/* Konwerter czasu obok formularza */}
        <aside className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/60 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Konwerter czasu → minuty
              </h3>
              <button
                type="button"
                onClick={syncDraftToConverter}
                className="cursor-pointer text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
              >
                Pobierz z wpisu
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Godziny
                </label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={convHours}
                  onChange={(e) => setConvHours(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Minuty
                </label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={convMinutes}
                  onChange={(e) => setConvMinutes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            <div className="rounded-xl border border-sky-200 bg-white p-3.5 text-center dark:border-sky-900/60 dark:bg-slate-950">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Wynik przeliczenia
              </div>
              <div className="mt-0.5 text-2xl font-bold text-sky-600 dark:text-sky-400">
                {converterTotalMinutes} min
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={applyConverterToDraft}
            className="w-full cursor-pointer rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            Wstaw czas do wpisu #{activeIndex + 1}
          </button>
        </aside>
      </div>
    </section>
  );
}
