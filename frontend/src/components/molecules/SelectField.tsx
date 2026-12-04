import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Label } from "../atoms/Label";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  id: string;
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

function ChevronDownIcon({ className = "h-4 w-4" }: { className?: string }) {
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
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CheckIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function SelectField({
  id,
  label,
  options,
  value,
  onChange,
  placeholder = "Wybierz opcję",
  error,
  disabled = false,
  className = "",
}: SelectFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (
      event.key === "ArrowDown" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();
      setIsOpen((prev) => !prev);
    }
  };

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative space-y-1.5 ${className}`}>
      <Label htmlFor={id}>{label}</Label>

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all duration-150 focus:outline-none focus:ring-2 ${
          error
            ? "border-rose-500 bg-white text-slate-900 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-rose-950"
            : isOpen
              ? "border-sky-500 bg-white text-slate-900 ring-2 ring-sky-500/15 dark:border-sky-400 dark:bg-slate-900 dark:text-slate-100 dark:ring-sky-400/15"
              : "border-slate-200 bg-slate-50/60 text-slate-900 hover:border-slate-300 hover:bg-white focus:border-sky-500 focus:ring-sky-500/15 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:border-slate-700 dark:hover:bg-slate-900 dark:focus:border-sky-400 dark:focus:ring-sky-400/15"
        } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
      >
        <span
          className={`min-w-0 truncate ${
            selectedOption
              ? "font-medium text-slate-900 dark:text-slate-100"
              : "text-slate-400 dark:text-slate-500"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
            isOpen ? "rotate-180 text-sky-600 dark:text-sky-400" : ""
          }`}
        />
      </button>

      {/* Lista zawsze rozwijana w dół pod przyciskiem */}
      <div
        role="listbox"
        aria-labelledby={id}
        className={`absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 origin-top overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg transition-all duration-150 ease-out dark:border-slate-800 dark:bg-slate-900 ${
          isOpen
            ? "visible translate-y-0 scale-100 opacity-100"
            : "pointer-events-none invisible -translate-y-1 scale-95 opacity-0"
        }`}
      >
        <button
          type="button"
          role="option"
          aria-selected={value === ""}
          onClick={() => handleSelect("")}
          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
            value === ""
              ? "bg-slate-100 font-medium text-slate-900 dark:bg-slate-800 dark:text-white"
              : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200"
          }`}
        >
          <span>{placeholder}</span>
          {value === "" && (
            <CheckIcon className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
          )}
        </button>

        {options.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => handleSelect(opt.value)}
              className={`mt-0.5 flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                isSelected
                  ? "bg-sky-50 font-medium text-sky-900 dark:bg-sky-950/60 dark:text-sky-300"
                  : "text-slate-700 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800/70 dark:hover:text-white"
              }`}
            >
              <span className="leading-snug">{opt.label}</span>
              {isSelected && (
                <CheckIcon className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}
