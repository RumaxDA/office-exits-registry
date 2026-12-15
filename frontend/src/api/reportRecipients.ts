import { apiClient } from "./client";

export interface ReportRecipient {
  id: number;
  department: string;
  email: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateReportRecipientPayload {
  department: string;
  email: string;
  is_active?: boolean;
}

export interface UpdateReportRecipientPayload {
  department?: string;
  email?: string;
  is_active?: boolean;
}

const REPORT_RECIPIENTS_ENDPOINT = "/report-recipients/";

export async function fetchReportRecipients(): Promise<ReportRecipient[]> {
  const { data } = await apiClient.get<
    ReportRecipient[] | { results: ReportRecipient[] }
  >(REPORT_RECIPIENTS_ENDPOINT);

  // Obsługa zarówno zwykłej tablicy, jak i ewentualnej paginacji DRF
  return Array.isArray(data) ? data : data.results;
}

export async function createReportRecipient(
  payload: CreateReportRecipientPayload,
): Promise<ReportRecipient> {
  const { data } = await apiClient.post<ReportRecipient>(
    REPORT_RECIPIENTS_ENDPOINT,
    payload,
  );
  return data;
}

export async function updateReportRecipient(
  id: number,
  payload: UpdateReportRecipientPayload,
): Promise<ReportRecipient> {
  const { data } = await apiClient.patch<ReportRecipient>(
    `${REPORT_RECIPIENTS_ENDPOINT}${id}/`,
    payload,
  );
  return data;
}

export async function deleteReportRecipient(id: number): Promise<void> {
  await apiClient.delete(`${REPORT_RECIPIENTS_ENDPOINT}${id}/`);
}
