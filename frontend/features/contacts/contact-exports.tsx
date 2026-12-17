"use client";

import { useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";

export function ContactExports({ filters }: { filters: Record<string, string> }) {
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const button = "min-h-touch rounded-lg border px-3";

  async function download(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const action = (event.nativeEvent as SubmitEvent).submitter;
    const selected = action instanceof HTMLButtonElement && action.value === "selected";
    const report = action instanceof HTMLButtonElement && action.value === "report";
    const form = new FormData(event.currentTarget);
    const ids = form.getAll("contact-id");
    if (selected && !ids.length) {
      setState("error");
      setMessage("Selecciona al menos un contacto de esta página.");
      return;
    }
    if (report && (!filters.from || !filters.through)) {
      setState("error");
      setMessage("Aplica fechas inicial y final en los filtros antes de descargar el reporte.");
      return;
    }

    setState("saving");
    setMessage("Preparando archivo…");
    try {
      const response = await fetch(`/api/admin/exports/contacts${report ? "/report" : ""}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filters, ...(selected && { ids }) }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(response.status < 500 && typeof error?.message === "string" ? error.message : "No se pudo preparar el archivo.");
      }
      const file = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = file;
      link.download = report ? "bustos-reporte-contactos.csv" : "bustos-contactos.csv";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(file), 1000);
      setState("saved");
      setMessage("Descarga iniciada.");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo preparar el archivo.");
    }
  }

  return <details className="rounded-lg border p-3">
    <summary className="min-h-touch cursor-pointer py-2 font-semibold">Descargas CSV</summary>
    <form id="contact-export" className="flex flex-wrap gap-3" onSubmit={download}>
      <button className={button} name="export-mode" value="filtered" disabled={state === "saving"}>Descargar filtrados</button>
      <button className={button} name="export-mode" value="selected" disabled={state === "saving"}>Descargar seleccionados</button>
      <button className={button} name="export-mode" value="report" disabled={state === "saving"}>Descargar reporte por fecha</button>
    </form>
    <Feedback state={state} message={message} />
  </details>;
}
