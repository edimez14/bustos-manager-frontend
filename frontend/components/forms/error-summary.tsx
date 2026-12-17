"use client";

import { useEffect, useId, useRef } from "react";

export type FormError = { message: string; field?: string };

export function ErrorSummary({ errors }: { errors: readonly FormError[] }) {
  const headingId = useId();
  const summary = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (errors.length) summary.current?.focus();
  }, [errors]);

  if (!errors.length) return null;

  return (
    /* código nuevo edizon */
    <div ref={summary} tabIndex={-1} role="alert" aria-live="assertive" aria-labelledby={headingId}
      className="rounded border-2 border-cms-error bg-cms-surface p-4">
      <h2 id={headingId} className="font-semibold">Revisa el formulario</h2>
      <ul className="mt-2 list-disc ps-5">
        {errors.map(({ field, message }) => (
          <li key={field ?? message}>
            {field ? <a href={`#${field}`} className="underline" onClick={(event) => {
              const control = document.getElementById(field);
              if (control) {
                event.preventDefault();
                control.focus();
              }
            }}>{message}</a> : message}
          </li>
        ))}
      </ul>
    </div>
  );
}
