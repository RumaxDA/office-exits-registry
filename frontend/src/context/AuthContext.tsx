import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  AUTH_STORAGE_KEY,
  readAuthSession,
  registerAuthHandlers,
  writeAuthSession,
  type StoredAuthSession,
} from "../api/client";
import { loginRequest, type LoginRequestPayload } from "../api/auth";

type StoredAuthState = StoredAuthSession;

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

const EMPTY_AUTH_STATE: StoredAuthState = {
  accessToken: null,
  refreshToken: null,
  username: null,
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredAuth(): StoredAuthState {
  return readAuthSession().session;
}

function writeStoredAuth(state: StoredAuthState, rememberSession: boolean) {
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.sessionStorage.removeItem(AUTH_STORAGE_KEY);

  if (!state.username && !state.accessToken) return;

  const target = rememberSession ? window.localStorage : window.sessionStorage;
  writeAuthSession(state, target);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => readStoredAuth(), []);
  const [authState, setAuthState] = useState<StoredAuthState>(initial);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const logout = useCallback(() => {
    setAuthState(EMPTY_AUTH_STATE);
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
  }, []);

  useEffect(() => {
    registerAuthHandlers({
      onRefreshed: (nextSession) => {
        setAuthState(nextSession);
      },
      onFailed: () => {
        logout();
      },
    });

    return () => {
      registerAuthHandlers({
        onRefreshed: () => {},
        onFailed: () => {},
      });
    };
  }, [logout]);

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
