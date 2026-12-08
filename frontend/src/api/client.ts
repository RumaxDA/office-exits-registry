import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

export const AUTH_STORAGE_KEY = "ewidencja_wyjsc_auth";

export interface StoredAuthSession {
  accessToken: string | null;
  refreshToken: string | null;
  username: string | null;
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export function readAuthSession(): {
  session: StoredAuthSession;
  storage: Storage | null;
} {
  for (const storage of [window.sessionStorage, window.localStorage]) {
    try {
      const raw = storage.getItem(AUTH_STORAGE_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
      return {
        session: {
          accessToken: parsed.accessToken ?? null,
          refreshToken: parsed.refreshToken ?? null,
          username: parsed.username ?? null,
        },
        storage,
      };
    } catch {
      // ignorujemy uszkodzony wpis
    }
  }
  return {
    session: { accessToken: null, refreshToken: null, username: null },
    storage: null,
  };
}

export function writeAuthSession(session: StoredAuthSession, storage: Storage) {
  storage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export const apiClient = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise: Promise<string | null> | null = null;
let onSessionRefreshed: ((session: StoredAuthSession) => void) | null = null;
let onRefreshFailed: (() => void) | null = null;

export function registerAuthHandlers(handlers: {
  onRefreshed: (session: StoredAuthSession) => void;
  onFailed: () => void;
}) {
  onSessionRefreshed = handlers.onRefreshed;
  onRefreshFailed = handlers.onFailed;
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const { session, storage } = readAuthSession();
    if (!session.refreshToken) {
      return null;
    }

    try {
      const { data } = await axios.post<{
        access?: string;
        refresh?: string;
      }>("/api/token/refresh/", {
        refresh: session.refreshToken,
      });

      if (!data?.access) {
        return null;
      }

      const nextSession: StoredAuthSession = {
        ...session,
        accessToken: data.access,
        refreshToken: data.refresh ?? session.refreshToken,
      };

      if (storage) {
        writeAuthSession(nextSession, storage);
      }
      onSessionRefreshed?.(nextSession);
      return data.access;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

apiClient.interceptors.request.use((config) => {
  const { session } = readAuthSession();
  if (session.accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const isRefreshEndpoint = originalRequest?.url?.includes("/token/refresh");

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isRefreshEndpoint
    ) {
      originalRequest._retry = true;
      const newAccessToken = await refreshAccessToken();

      if (newAccessToken) {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      }

      onRefreshFailed?.();
    }

    return Promise.reject(error);
  },
);
