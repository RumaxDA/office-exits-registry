import axios from "axios";
import { apiClient } from "./client";

export const LOGIN_ENDPOINT = "/api/token/";

export interface LoginRequestPayload {
  username: string;
  password: string;
}

export interface AuthSession {
  accessToken: string | null;
  refreshToken: string | null;
  username: string;
}

function looksLikeHtml(value: string): boolean {
  const trimmed = value.trim().toLowerCase();
  return (
    trimmed.startsWith("<!doctype") ||
    trimmed.startsWith("<html") ||
    trimmed.startsWith("<body") ||
    /<\/?[a-z][\s\S]*>/i.test(trimmed)
  );
}

function extractToken(data: unknown, keys: string[]): string | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  for (const key of keys) {
    const val = record[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val;
    }
  }
  return null;
}
export function extractAuthErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return "Brak połączenia z serwerem API. Sprawdź, czy backend działa i czy proxy/CORS jest poprawnie skonfigurowany.";
    }

    const status = error.response.status;
    const data = error.response.data;

    if (typeof data === "string" && data.trim().length > 0) {
      if (looksLikeHtml(data)) {
        return `Serwer zwrócił odpowiedź HTML zamiast JSON (kod ${status}). Sprawdź adres endpointu logowania i proxy /api.`;
      }
      return data.trim();
    }

    if (data && typeof data === "object") {
      const record = data as Record<string, unknown>;

      if (typeof record.detail === "string" && record.detail.trim()) {
        return record.detail;
      }

      if (
        Array.isArray(record.non_field_errors) &&
        record.non_field_errors.length > 0
      ) {
        return String(record.non_field_errors[0]);
      }

      for (const field of ["username", "password", "email"]) {
        const fieldErr = record[field];
        if (Array.isArray(fieldErr) && fieldErr.length > 0) {
          return String(fieldErr[0]);
        }
        if (typeof fieldErr === "string" && fieldErr.trim()) {
          return fieldErr;
        }
      }
    }

    if (status === 401 || status === 400) {
      return "Nieprawidłowy login lub hasło.";
    }
    if (status === 404) {
      return "Nie znaleziono endpointu logowania (404). Sprawdź ścieżkę API w backendzie.";
    }
    if (status >= 500) {
      return `Błąd serwera (${status}) podczas logowania.`;
    }
    return `Logowanie nie powiodło się (kod ${status}).`;
  }

  return "Wystąpił nieoczekiwany błąd podczas logowania.";
}

export async function loginRequest(
  payload: LoginRequestPayload,
): Promise<AuthSession> {
  const response = await apiClient.post(LOGIN_ENDPOINT, {
    username: payload.username,
    password: payload.password,
  });

  const accessToken = extractToken(response.data, [
    "access",
    "access_token",
    "token",
    "key",
  ]);
  const refreshToken = extractToken(response.data, [
    "refresh",
    "refresh_token",
  ]);

  return {
    accessToken,
    refreshToken,
    username: payload.username,
  };
}
