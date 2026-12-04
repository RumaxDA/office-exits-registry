import { apiClient } from "./client";

export interface Worker {
  id: number;
  first_name: string;
  last_name: string;
  department: string;
  is_active: boolean;
}

export interface CreateWorkerPayload {
  first_name: string;
  last_name: string;
  department?: string;
  is_active?: boolean;
}

export const getWorkers = async (): Promise<Worker[]> => {
  const { data } = await apiClient.get<Worker[]>("/workers/");
  return data;
};

export const bulkCreateWorkers = async (
  workers: CreateWorkerPayload[],
): Promise<Worker[]> => {
  const { data } = await apiClient.post<Worker[]>(
    "/workers/bulk-create/",
    workers,
  );
  return data;
};
