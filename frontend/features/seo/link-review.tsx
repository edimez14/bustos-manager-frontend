"use client";

import { useEffect, useState } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { draftDate } from "../../lib/drafts";

const labels = { OK: "Correcto", BROKEN: "Roto", INDETERMINATE: "Indeterminado" } as const;
type Report = {
  status: "none" | "pending" | "failed" | "done";
  sourcePath?: string;
  checkedAt?: string;
  results: { targetUrl: string; status: keyof typeof labels; httpStatus?: number }[];
};

export function LinkReview({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState<Report>();
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string>();
  const [refresh, setRefresh] = useState(0);
  const url = `/api/admin/drafts/${encodeURIComponent(id)}/links`;

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("No se pudo consultar la revisión de enlaces.");
        const next = await response.json() as Report;
        if (controller.signal.aborted) return;
        setReport(next);
        setError(undefined);
        if (next.status === "pending") timer = setTimeout(() => void read(), 3000);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "No se pudo consultar la revisión.");
      }
    }
    void read();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [open, refresh, url]);

  async function run() {
    setRequesting(true);
    setError(undefined);
    try {
      const response = await fetch(url, { method: "POST" });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof body?.message === "string" && response.status < 500 ? body.message : "No se pudo iniciar la revisión.");
      setReport({ status: "pending", results: [] });
      setRefresh((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar la revisión.");
    } finally {
      setRequesting(false);
    }
  }

  return <details className="rounded-lg border p-3" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary className="min-h-touch cursor-pointer py-2 font-semibold">Enlaces rotos</summary>
    <div className="space-y-3">
      <button type="button" className="min-h-touch rounded-lg border px-3" disabled={requesting || report?.status === "pending"}
        onClick={() => void run()}>Revisar enlaces guardados</button>
      {error && <Feedback state="error" message={error} onRetry={() => setRefresh((current) => current + 1)} />}
      {report?.status === "pending" && <Feedback state="loading" message="Revisión en curso." />}
      {report?.status === "failed" && <Feedback state="error" message="La revisión no pudo finalizar." />}
      {report?.status === "done" && <>
        <p className="break-words">{report.sourcePath?.startsWith("borrador:") ? "Borrador sin ruta" : report.sourcePath} ·{" "}
          <time dateTime={report.checkedAt}>{report.checkedAt && draftDate.format(new Date(report.checkedAt))}</time></p>
        {report.results.length ? <ul className="divide-y">
          {report.results.map((row) => <li key={row.targetUrl} className="py-2 [overflow-wrap:anywhere]">
            <p>{row.targetUrl}</p>
            <p><strong>{labels[row.status]}</strong>{row.httpStatus ? ` · HTTP ${row.httpStatus}` : ""}</p>
          </li>)}
        </ul> : <p>No se encontraron enlaces en el borrador.</p>}
      </>}
    </div>
  </details>;
}
