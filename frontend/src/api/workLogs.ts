import { apiClient } from "./client";
export interface WorkLog {
  id: number;
  worker: number;
  worker_name?: string;
  start_time: string;
  end_time: string;
  total_time: number;
  description: string;
}

export interface CreateWorkLogPayload {
  worker: number;
  start_time: string;
  end_time: string;
  description: string;
}

const WORK_LOGS_ENDPOINT = "/work_logs/";

export async function fetchWorkLogs(): Promise<WorkLog[]> {
  const { data } = await apiClient.get<WorkLog[]>(WORK_LOGS_ENDPOINT);
  return data;
}

export async function bulkCreateWorkLogs(
  items: CreateWorkLogPayload[],
): Promise<WorkLog[]> {
  const base = WORK_LOGS_ENDPOINT.replace(/\/+$/, "");
  const { data } = await apiClient.post<WorkLog[]>(
    `${base}/bulk-create/`,
    items,
  );
  return data;
}

export interface QuarterlySummaryRow {
  worker_id: number;
  first_name: string;
  last_name: string;
  department: string | null;
  worker_label: string;
  total_minutes: number;
}

export interface PaginatedResponse<T> {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results?: T[];
}

export async function fetchQuarterlySummary(params: {
  quarter: string;
  ordering?: string;
  page?: number;
}): Promise<QuarterlySummaryRow[] | PaginatedResponse<QuarterlySummaryRow>> {
  const response = await apiClient.get("/work_logs/quarterly_summary/", {
    params: {
      quarter: params.quarter,
      ...(params.ordering ? { ordering: params.ordering } : {}),
      ...(params.page ? { page: params.page } : {}),
    },
  });
  return response.data;
}

function extractFilenameFromDisposition(
  headerValue: string | undefined,
  fallback: string,
): string {
  if (!headerValue) return fallback;

  const utf8Match = /filename\*=UTF-8''([^;\r\n]+)/i.exec(headerValue);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]).replace(/["/\\]/g, "");
    } catch {}
  }

  const asciiMatch = /filename="?([^";\r\n]+)"?/i.exec(headerValue);
  if (asciiMatch?.[1]) {
    return asciiMatch[1].replace(/[/\\]/g, "");
  }

  return fallback;
}

interface ExportTaskStartResponse {
  task_id: string;
  status: string;
}

interface ExportTaskStatusResponse {
  task_id: string;
  status: "PENDING" | "STARTED" | "RETRY" | "SUCCESS" | "FAILURE" | string;
  result?: {
    quarter: string;
    filename: string;
    stored_name: string;
  };
  error?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function downloadQuarterlySummaryXlsxFromApi(params: {
  quarter: string;
  ordering?: string;
}): Promise<string> {
  // 1. Zlecenie wygenerowania raportu w tle
  const { data: startData } = await apiClient.post<ExportTaskStartResponse>(
    "/work_logs/quarterly_summary/export_xlsx/",
    {
      quarter: params.quarter,
      ...(params.ordering ? { ordering: params.ordering } : {}),
    },
  );

  const taskId = startData.task_id;
  if (!taskId) {
    throw new Error("Brak identyfikatora zadania eksportu.");
  }

  // 2. Polling statusu (maks. ~60 s: 60 prób co 1000 ms)
  const maxAttempts = 60;
  let isReady = false;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { data: statusData } = await apiClient.get<ExportTaskStatusResponse>(
      `/work_logs/quarterly_summary/export_xlsx/status/${encodeURIComponent(taskId)}/`,
    );

    if (statusData.status === "SUCCESS") {
      isReady = true;
      break;
    }

    if (statusData.status === "FAILURE") {
      throw new Error(
        statusData.error || "Generowanie raportu XLSX zakończyło się błędem.",
      );
    }

    await sleep(1000);
  }

  if (!isReady) {
    throw new Error("Przekroczono czas oczekiwania na wygenerowanie raportu.");
  }

  // 3. Pobranie gotowego pliku jako Blob
  const response = await apiClient.get<Blob>(
    `/work_logs/quarterly_summary/export_xlsx/download/${encodeURIComponent(taskId)}/`,
    {
      responseType: "blob",
    },
  );

  const fallbackFilename = `bilans-kwartalny-${params.quarter}.xlsx`;
  const disposition = response.headers?.["content-disposition"] as
    | string
    | undefined;
  const filename = extractFilenameFromDisposition(
    disposition,
    fallbackFilename,
  );

  const blob = new Blob([response.data], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}

// Wysyłka raportów mailem
export interface SendDepartmentReportsResponse {
  task_id: string;
  status: string;
}

export async function sendDepartmentQuarterlyReports(params: {
  quarter: string;
  ordering?: string;
}): Promise<SendDepartmentReportsResponse> {
  const { data } = await apiClient.post<SendDepartmentReportsResponse>(
    "/work_logs/quarterly_summary/send_departments/",
    {
      quarter: params.quarter,
      ...(params.ordering ? { ordering: params.ordering } : {}),
    },
  );
  return data;
}
