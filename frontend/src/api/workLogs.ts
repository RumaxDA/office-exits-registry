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

export async function downloadQuarterlySummaryXlsxFromApi(params: {
  quarter: string;
  ordering?: string;
}): Promise<string> {
  const response = await apiClient.get<Blob>(
    "/work_logs/quarterly_summary/export_xlsx/",
    {
      params: {
        quarter: params.quarter,
        ...(params.ordering ? { ordering: params.ordering } : {}),
      },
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
