"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";
import { draftDate } from "../../lib/drafts";

export type ScheduleData = {
  lockVersion: number;
  baseRevisionId: string | null;
  content: { locale: string; routes: { path: string }[] };
  job: { id: string; dueAt: string; revision: { sequence: number } } | null;
};

type Action = { kind: "save"; button: HTMLButtonElement; local: string } | { kind: "cancel"; button: HTMLButtonElement };
const timezone = "America/Bogota";
const utc = new Intl.DateTimeFormat("es-CO", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" });

// código nuevo edizon
export function ArticleSchedule({ id, title, data, lockVersion, baseRevisionId, onVersionChange }: {
  id: string; title: string; data: ScheduleData; lockVersion?: number; baseRevisionId?: string | null;
  onVersionChange?: (lockVersion: number) => void;
}) {
  const router = useRouter();
  const [local, setLocal] = useState("");
  const [action, setAction] = useState<Action>();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const effectiveVersion = lockVersion ?? data.lockVersion;
  const effectiveBaseRevisionId = baseRevisionId !== undefined ? baseRevisionId : data.baseRevisionId;
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-+|-+$/g, "") || "articulo";
  const path = data.content.routes[0]?.path ?? `${data.content.locale === "en" ? "/en" : ""}/recursos/${slug}`;
  const utcTime = local ? Date.parse(local + ":00-05:00") : NaN;

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter;
    const submitted = new FormData(event.currentTarget).get("local");
    if (button instanceof HTMLButtonElement && typeof submitted === "string") {
      setAction({ kind: "save", button, local: submitted });
    }
  }

  async function submit(action: Action) {
    const { kind } = action;
    setAction(undefined);
    setState("saving");
    setMessage(kind === "save" ? "Guardando programación…" : "Cancelando programación…");
    try {
      const base = `/api/admin/posts/${encodeURIComponent(id)}/schedule`;
      const response = await fetch(kind === "cancel" ? `${base}/${encodeURIComponent(data.job!.id)}/cancel` : base, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          confirm: true, path, local: action.kind === "save" ? action.local : undefined, timezone,
          // código nuevo edizon
          lockVersion: effectiveVersion, baseRevisionId: effectiveBaseRevisionId,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status < 500 && typeof result?.message === "string"
        ? result.message : "No se pudo actualizar la programación.");
      // código nuevo edizon
      if (typeof result?.lockVersion === "number") onVersionChange?.(result.lockVersion);
      setState("saved");
      setMessage(kind === "save" ? "Publicación programada." : "Programación cancelada.");
      setLocal("");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar la programación.");
      router.refresh();
    }
  }

  return (
    <section className="mt-8 space-y-3" aria-labelledby="schedule-title">
      <h2 id="schedule-title" className="text-xl font-semibold">Programación</h2>
      {data.job && <p>Revisión {data.job.revision.sequence} programada para{" "}
        <time dateTime={data.job.dueAt}>{draftDate.format(new Date(data.job.dueAt))} (Bogotá)</time>.</p>}
      <form onSubmit={prepare} className="grid max-w-lg gap-2">
        <Field name="local" id="schedule-date" label="Fecha y hora de Bogotá" type="datetime-local" value={local}
          onChange={(event) => setLocal(event.target.value)} required />
        {Number.isFinite(utcTime) && <p>Equivalencia UTC · {utc.format(utcTime)}</p>}
        <p className="break-all">Ruta · {path}</p>
        <button className="min-h-touch w-fit rounded-lg border px-3" disabled={state === "saving"}>
          {data.job ? "Cambiar programación" : "Programar publicación"}
        </button>
      </form>
      {data.job && <button type="button" className="min-h-touch rounded-lg border px-3" disabled={state === "saving"}
        onClick={(event) => setAction({ kind: "cancel", button: event.currentTarget })}>Cancelar programación</button>}
      <Feedback state={state} message={message} />
      {action && <Confirmation
        title={action.kind === "save" ? "¿Programar esta revisión?" : "¿Cancelar la programación?"}
        description={action.kind === "save" ? "La revisión del borrador guardado se publicará a la hora elegida. Una fecha anterior será sustituida."
          : "El trabajo pendiente se cancelará. El borrador se conservará."}
        confirmLabel={action.kind === "save" ? "Confirmar programación" : "Confirmar cancelación"}
        returnFocus={action.button} onCancel={() => setAction(undefined)} onConfirm={() => void submit(action)} />}
    </section>
  );
}
