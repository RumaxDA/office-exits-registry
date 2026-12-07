import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiClient } from "../api/client";
import { loginRequest, type LoginRequestPayload } from "../api/auth";

interface StoredAuthState {
  accessToken: string | null;
  refreshToken: string | null;
  username: string | null;
}

interface AuthContextValue {
  isAuthenticated: boolean;
  username: string | null;
  accessToken: string | null;
  isLoggingIn: boolean;
  authError: string | null;
  login: (
    values: LoginRequestPayload & { rememberSession: boolean },
  ) => Promise<boolean>;
  logout: () => void;
  clearAuthError: () => void;
}

const STORAGE_KEY = "ewidencja_wyjsc_auth";

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredAuth(): StoredAuthState {
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<StoredAuthState>;
      return {
        accessToken: parsed.accessToken ?? null,
        refreshToken: parsed.refreshToken ?? null,
        username: parsed.username ?? null,
      };
    } catch {
      // ignorujemy uszkodzony wpis
    }
  }
  return { accessToken: null, refreshToken: null, username: null };
}

function writeStoredAuth(state: StoredAuthState, rememberSession: boolean) {
  window.localStorage.removeItem(STORAGE_KEY);
  window.sessionStorage.removeItem(STORAGE_KEY);

  if (!state.username && !state.accessToken) return;

  const target = rememberSession ? window.localStorage : window.sessionStorage;
  target.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => readStoredAuth(), []);
  const [authState, setAuthState] = useState<StoredAuthState>(initial);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const logout = useCallback(() => {
    setAuthState({ accessToken: null, refreshToken: null, username: null });
    window.localStorage.removeItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  useEffect(() => {
    const reqInterceptor = apiClient.interceptors.request.use((config) => {
      if (authState.accessToken && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${authState.accessToken}`;
      }
      return config;
    });

    const resInterceptor = apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error?.response?.status === 401 && authState.accessToken) {
          logout();
        }
        return Promise.reject(error);
      },
    );

    return () => {
      apiClient.interceptors.request.eject(reqInterceptor);
      apiClient.interceptors.response.eject(resInterceptor);
    };
  }, [authState.accessToken, logout]);

  const login = useCallback(
    async ({
      username,
      password,
      rememberSession,
    }: LoginRequestPayload & {
      rememberSession: boolean;
    }): Promise<boolean> => {
      setIsLoggingIn(true);
      setAuthError(null);
      try {
        const session = await loginRequest({ username, password });
        const nextState: StoredAuthState = {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          username: session.username,
        };
        setAuthState(nextState);
        writeStoredAuth(nextState, rememberSession);
        return true;
      } catch (err) {
        console.error("[AuthContext] Błąd podczas logowania:", err);
        setAuthError("Błędne dane logowania");
        return false;
      } finally {
        setIsLoggingIn(false);
      }
    },
    [],
  );

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(authState.accessToken || authState.username),
      username: authState.username,
      accessToken: authState.accessToken,
      isLoggingIn,
      authError,
      login,
      logout,
      clearAuthError,
    }),
    [
      authState.accessToken,
      authState.username,
      isLoggingIn,
      authError,
      login,
      logout,
      clearAuthError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth musi być użyty wewnątrz AuthProvider.");
  }
  return ctx;
}
