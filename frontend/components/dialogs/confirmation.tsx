// código nuevo edizon
"use client";

import { useEffect, useId, useRef } from "react";

type ConfirmationProps = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "primary";
  onCancel: () => void;
  onConfirm: () => void;
  returnFocus: HTMLElement | null;
};

export function Confirmation({ title, description, confirmLabel, tone = "danger", onCancel, onConfirm, returnFocus }: ConfirmationProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    cancel.current?.focus();
    return () => {
      if (element.open) element.close();
      if (returnFocus?.isConnected) returnFocus.focus();
    };
  }, [returnFocus]);

  return (
    <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-cms-border bg-cms-surface p-6 text-cms-text shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-xs"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}>
      <h2 id={titleId} className="text-lg font-semibold text-cms-text">{title}</h2>
      <p id={descriptionId} className="mt-2 text-sm text-cms-muted">{description}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-2.5">
        <button ref={cancel} type="button" className="cms-btn-secondary" onClick={onCancel}>
          Cancelar
        </button>
        <button type="button"
          className={`inline-flex min-h-touch items-center justify-center rounded-lg px-4 text-sm font-semibold text-white transition ${
            tone === "primary" ? "bg-cms-action hover:bg-cms-action-hover" : "bg-cms-error hover:bg-red-800"
          }`}
          onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
