import { apiClient } from "./client";

export type DepartmentCode =
  | "OR"
  | "RP"
  | "SPK"
  | "AW"
  | "IZP"
  | "RDN"
  | "FN"
  | "OKP"
  | "OS"
  | "BIA"
  | "KMIT"
  | "GKK"
  | "PODGK"
  | "PINB";

export const DEPARTMENT_LABELS: Record<DepartmentCode, string> = {
  OR: "Wydział Organizacyjny",
  RP: "Biuro Radców Prawnych",
  SPK: "Specjalista ds. Kontroli",
  AW: "Audytor Wewnętrzny",
  IZP: "Wydział Inwestycji i Zamówień Publicznych",
  RDN: "Wydział Zarządzania Ruchem Drogowym i Nieruchomościami",
  FN: "Wydział Finansowy",
  OKP: "Wydział Oświaty, Kultury i Promocji",
  OS: "Wydział Ochrony Środowiska",
  BIA: "Wydział Budownictwa i Architektury",
  KMIT: "Wydział Komunikacji i Transportu",
  GKK: "Wydział Geodezji, Kartografii, Katastru i Gospodarki Nieruchomościami",
  PODGK: "Powiatowy Ośrodek Dokumentacji Geodezyjno-Kartograficznej",
  PINB: "Powiatowy Inspektorat Nadzoru Budowlanego",
};

export interface Worker {
  id: number;
  first_name: string;
  last_name: string;
  department: DepartmentCode | string;
  is_active: boolean;
}

export interface CreateWorkerPayload {
  first_name: string;
  last_name: string;
  department?: DepartmentCode | string;
  is_active?: boolean;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

const WORKERS_ENDPOINT = "/workers/";

export async function fetchWorkers(): Promise<Worker[]> {
  const { data } = await apiClient.get<Worker[] | PaginatedResponse<Worker>>(
    WORKERS_ENDPOINT,
  );
  return Array.isArray(data) ? data : data.results;
}

export async function createWorker(
  payload: CreateWorkerPayload,
): Promise<Worker> {
  const { data } = await apiClient.post<Worker>(WORKERS_ENDPOINT, payload);
  return data;
}

export async function toggleWorkerActive(
  id: number,
  isActive: boolean,
): Promise<Worker> {
  const { data } = await apiClient.patch<Worker>(`${WORKERS_ENDPOINT}${id}/`, {
    is_active: isActive,
  });
  return data;
}
