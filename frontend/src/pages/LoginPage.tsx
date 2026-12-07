import { useState, type FormEvent } from "react";
import { Button } from "../components/atoms/Button";
import { FormField } from "../components/molecules/FormField";

export interface LoginFormValues {
  username: string;
  password: string;
  rememberSession: boolean;
}

interface LoginPageProps {
  onSubmit?: (values: LoginFormValues) => Promise<void> | void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

interface LoginErrors {
  username?: string;
  password?: string;
}

function EyeIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

export function LoginPage({
  onSubmit,
  isSubmitting = false,
  errorMessage = null,
}: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberSession, setRememberSession] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);

  const validate = (): LoginErrors => {
    const nextErrors: LoginErrors = {};
    if (!username.trim()) {
      nextErrors.username = "Podaj login lub e-mail.";
    }
    if (!password.trim()) {
      nextErrors.password = "Podaj hasło.";
    }
    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setAuthError("Błędne dane logowania");
      return;
    }

    const payload: LoginFormValues = {
      username: username.trim(),
      password,
      rememberSession,
    };

    if (!onSubmit) {
      console.error("[LoginPage] Brak przekazanego handlera onSubmit.");
      setAuthError("Błędne dane logowania");
      return;
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      console.error(
        "[LoginPage] Błąd podczas wysyłania formularza logowania:",
        err,
      );
      setAuthError("Błędne dane logowania");
    }
  };

  const displayedError = errorMessage ?? authError;

  return (
    <section className="mx-auto flex w-full max-w-md items-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="w-full min-w-0 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Panel wewnętrzny
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Logowanie
          </h1>
        </div>

        {displayedError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {displayedError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormField
            id="login-username"
            label="Login lub e-mail"
            type="text"
            autoComplete="username"
            placeholder="np. jan.kowalski"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            error={errors.username}
            required
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Hasło{" "}
                <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              >
                {showPassword ? (
                  <>
                    <EyeOffIcon className="h-3.5 w-3.5" />
                    <span>Ukryj hasło</span>
                  </>
                ) : (
                  <>
                    <EyeIcon className="h-3.5 w-3.5" />
                    <span>Pokaż hasło</span>
                  </>
                )}
              </button>
            </div>

            <FormField
              id="login-password"
              label=""
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Wpisz hasło"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
              onKeyUp={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
              onBlur={() => setCapsLockOn(false)}
              error={errors.password}
              required
            />

            {capsLockOn && (
              <p
                role="status"
                className="text-xs font-medium text-amber-600 dark:text-amber-400"
              >
                Włączony klawisz Caps Lock.
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2 pt-1 text-sm text-slate-700 select-none dark:text-slate-300">
            <input
              type="checkbox"
              checked={rememberSession}
              onChange={(e) => setRememberSession(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 accent-slate-900 focus:ring-2 focus:ring-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:accent-slate-100 dark:focus:ring-slate-700"
            />
            Zapamiętaj sesję na tym urządzeniu
          </label>

          <div className="pt-2">
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Logowanie..." : "Zaloguj się"}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
