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
