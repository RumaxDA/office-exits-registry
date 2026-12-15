import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { Button } from "../components/atoms/Button";
import { FormField } from "../components/molecules/FormField";
import { SelectField } from "../components/molecules/SelectField";
import { useToast } from "../context/ToastContext";
import {
  updateReportRecipient,
  fetchReportRecipients,
  createReportRecipient,
  deleteReportRecipient,
} from "../api/reportRecipients";

export interface ReportRecipient {
  id: number;
  department: string;
  email: string;
  is_active: boolean;
}

const DEPARTMENT_OPTIONS = [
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
  { value: "PINB", label: "Powiatowy Inspektorat Nadzoru Budowlanego" },
];

export function SettingsPage() {
  const toast = useToast();

  const [recipients, setRecipients] = useState<ReportRecipient[]>([]);
  const [department, setDepartment] = useState(DEPARTMENT_OPTIONS[0].value);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadRecipients = async () => {
    setIsLoading(true);
    try {
      const data = await fetchReportRecipients();
      setRecipients(data);
    } catch {
      toast.error("Nie udało się pobrać listy odbiorców.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadRecipients();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError(undefined);

    setIsSubmitting(true);
    try {
      const created = await createReportRecipient({
        department,
        email: email.trim(),
        is_active: true,
      });
      setRecipients((prev) => [...prev, created]);
      setEmail("");
      toast.success("Dodano odbiorcę raportu.");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        const data = err.response.data as Record<string, string[] | string>;
        if (Array.isArray(data.email) && data.email[0]) {
          setEmailError(data.email[0]);
        }
        if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) {
          toast.error(data.non_field_errors[0]);
        } else if (!data.email && !data.department) {
          toast.error("Nie udało się dodać odbiorcy.");
        }
      } else {
        toast.error("Błąd sieci podczas zapisywania.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (item: ReportRecipient) => {
    try {
      const updated = await updateReportRecipient(item.id, {
        is_active: !item.is_active,
      });
      setRecipients((prev) =>
        prev.map((r) => (r.id === item.id ? updated : r)),
      );
      toast.success("Zaktualizowano status odbiorcy.");
    } catch {
      toast.error("Nie udało się zmienić statusu.");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteReportRecipient(id);
      setRecipients((prev) => prev.filter((r) => r.id !== id));
      toast.success("Usunięto odbiorcę.");
    } catch {
      toast.error("Nie udało się usunąć odbiorcy.");
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Ustawienia wysyłki raportów
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Konfiguracja adresów e-mail naczelników wydziałów do wysyłki raportów
          XLSX.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="grid gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-[1fr_1fr_auto]"
      >
        <SelectField
          id="recipient-department"
          label="Wydział"
          options={DEPARTMENT_OPTIONS}
          value={department}
          onChange={(nextValue) => {
            setDepartment(nextValue);
          }}
        />

        <FormField
          id="recipient-email"
          label="Adres e-mail"
          type="email"
          required
          placeholder="naczelnik@powiatlidzbarski.pl"
          value={email}
          error={emailError}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailError(undefined);
          }}
        />

        <Button
          type="submit"
          variant="primary"
          disabled={isSubmitting}
          className="h-9 w-full justify-center sm:mt-6.5 sm:w-auto"
        >
          {isSubmitting ? "Zapisywanie..." : "Dodaj odbiorcę"}
        </Button>
      </form>

      {isLoading ? (
        <p className="text-sm text-slate-500">Ładowanie odbiorców...</p>
      ) : recipients.length === 0 ? (
        <p className="text-sm text-slate-500">
          Brak skonfigurowanych odbiorców.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-3 font-medium">Wydział</th>
                <th className="px-4 py-3 font-medium">E-mail</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Akcje</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {recipients.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">{item.department}</td>
                  <td className="px-4 py-3">{item.email}</td>
                  <td className="px-4 py-3">
                    {item.is_active ? "Aktywny" : "Nieaktywny"}
                  </td>
                  <td className="flex justify-end gap-2 px-4 py-3">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => void handleToggleActive(item)}
                    >
                      {item.is_active ? "Wyłącz" : "Włącz"}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="text-rose-600 dark:text-rose-400"
                      onClick={() => void handleDelete(item.id)}
                    >
                      Usuń
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
