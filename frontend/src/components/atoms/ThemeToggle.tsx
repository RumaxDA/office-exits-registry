import { useTheme } from "../../context/ThemeContext";

function SunIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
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
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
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
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      onClick={toggleTheme}
      aria-checked={isDark}
      aria-label={isDark ? "Przełącz na tryb jasny" : "Przełącz na tryb ciemny"}
      className="group relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border border-slate-200 bg-slate-100 p-1 transition-colors duration-200 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600 dark:focus:ring-slate-700"
    >
      {/* Ikony w tle toru */}
      <span className="pointer-events-none flex w-full items-center justify-between px-1">
        <SunIcon
          className={`h-3.5 w-3.5 transition-colors ${
            isDark ? "text-slate-500" : "text-amber-500"
          }`}
        />
        <MoonIcon
          className={`h-3.5 w-3.5 transition-colors ${
            isDark ? "text-indigo-300" : "text-slate-400"
          }`}
        />
      </span>

      {/* Przesuwana gałka */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-xs transition-transform duration-200 ease-out dark:bg-slate-100 ${
          isDark ? "translate-x-6" : "translate-x-0"
        }`}
      >
        {isDark ? (
          <MoonIcon className="h-3.5 w-3.5 text-slate-900" />
        ) : (
          <SunIcon className="h-3.5 w-3.5 text-amber-500" />
        )}
      </span>
    </button>
  );
}
