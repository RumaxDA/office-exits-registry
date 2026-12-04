import { useState, type FormEvent } from "react";
import type { CreateWorkerPayload } from "../../api/workers";
import { Button } from "../atoms/Button";
import { FormField } from "../molecules/FormField";
import { SelectField, type SelectOption } from "../molecules/SelectField";

interface WorkerFormProps {
  onSubmit: (payload: CreateWorkerPayload) => Promise<void> | void;
  isSubmitting?: boolean;
}

interface FormErrors {
  first_name?: string;
  last_name?: string;
  department?: string;
}

const DEPARTMENT_OPTIONS: SelectOption[] = [
  { value: "OR", label: "Wydział Organizacyjny" },
  { value: "RP", label: "Biuro Radców Prawnych" },
  { value: "SPK", label: "Specjalista ds. Kontroli" },
  { value: "AW", label: "Audytor Wewnętrzny" },
  { value: "IZP", label: "Wydział Inwestycji i Zamówień Publicznych" },
  {
    value: "RDN",
    label: "Wydział Zarządzania Ruchem Drogowym i Nieruchomościami",
  },
  { value: "FN", label: "Wydział Finansowy" },
  { value: "OKP", label: "Wydział Oświaty, Kultury i Promocji" },
  { value: "OS", label: "Wydział Ochrony Środowiska" },
  { value: "BIA", label: "Wydział Budownictwa i Architektury" },
  { value: "KMIT", label: "Wydział Komunikacji i Transportu" },
  {
    value: "GKK",
    label:
      "Wydział Geodezji, Kartografii, Katastru i Gospodarki Nieruchomościami",
  },
  {
    value: "PODGK",
    label: "Powiatowy Ośrodek Dokumentacji Geodezyjno-Kartograficznej",
  },
  {
    value: "PINB",
    label: "Powiatowy Inspektorat Nadzoru Budowlanego",
  },
];

export function WorkerForm({
  onSubmit,
  isSubmitting = false,
}: WorkerFormProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [department, setDepartment] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!firstName.trim()) {
      nextErrors.first_name = "Imię jest wymagane.";
    }
    if (!lastName.trim()) {
      nextErrors.last_name = "Nazwisko jest wymagane.";
    }
    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    await onSubmit({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      department: department || undefined,
      is_active: isActive,
    });

    setFirstName("");
    setLastName("");
    setDepartment("");
    setIsActive(true);
    setErrors({});
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      noValidate
    >
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Nowy pracownik
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Dodaj pracownika do ewidencji wyjść bez konta w systemie.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="worker-first-name"
          label="Imię"
          placeholder="np. Jan"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          error={errors.first_name}
          required
        />
        <FormField
          id="worker-last-name"
          label="Nazwisko"
          placeholder="np. Kowalski"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          error={errors.last_name}
          required
        />
      </div>

      <SelectField
        id="worker-department"
        label="Wydział / komórka organizacyjna"
        placeholder="— Wybierz wydział —"
        options={DEPARTMENT_OPTIONS}
        value={department}
        onChange={setDepartment}
        error={errors.department}
      />

      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 select-none dark:text-slate-300">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-slate-900 accent-slate-900 focus:ring-2 focus:ring-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:accent-slate-100 dark:focus:ring-slate-700"
        />
        Aktywny pracownik
      </label>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto"
        >
          {isSubmitting ? "Zapisywanie..." : "Dodaj pracownika"}
        </Button>
      </div>
    </form>
  );
}
