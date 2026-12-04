import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({
  hasError = false,
  className = "",
  ...props
}: InputProps) {
  return (
    <input
      className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-800 ${
        hasError
          ? "border-red-500 focus:ring-red-200"
          : "border-slate-300 focus:border-slate-900 focus:ring-slate-200"
      } ${className}`}
      {...props}
    />
  );
}
