// código nuevo edizon
import type { ComponentPropsWithoutRef } from "react";

type FieldProps = ComponentPropsWithoutRef<"input"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function Field({ id, label, hint, error, className, ...input }: FieldProps) {
  const description = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-cms-text">{label}</label>
      <input
        {...input}
        id={id}
        aria-describedby={description || undefined}
        aria-invalid={error ? true : undefined}
        className={`cms-input aria-invalid:border-2 aria-invalid:border-cms-error ${className ?? ""}`}
      />
      {hint && <p className="text-xs text-cms-muted" id={`${id}-hint`}>{hint}</p>}
      {error && <p id={`${id}-error`} className="text-xs font-medium text-cms-error">{error}</p>}
    </div>
  );
}
