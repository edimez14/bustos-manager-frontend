"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmation } from "../dialogs/confirmation";
import { Feedback } from "../feedback/feedback";

type Usage = { total: number; items: { id: string; title?: string; state: string; sequence?: number }[] };

export function ArchiveMedia({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"loading" | "saving" | "error">();
  const [error, setError] = useState<string>();
  const [usage, setUsage] = useState<Usage>();
  const busy = state === "loading" || state === "saving";

  async function fetchUses(): Promise<Usage> {
    const response = await fetch(`/api/admin/media/${id}/uses`, { cache: "no-store" });
    if (!response.ok) throw new Error("No se pudieron consultar los usos.");
    return await response.json() as Usage;
  }

  async function prepare(button: HTMLButtonElement) {
    if (busy) return;
    setState("loading");
    setUsage(undefined);
    try {
      const result = await fetchUses();
      if (result.total) {
        setUsage(result);
        setError("El archivo está en uso y no se puede mover a la papelera.");
        setState("error");
      } else {
        setState(undefined);
        setTrigger(button);
      }
    } catch {
      setError("No se pudieron consultar los usos del archivo.");
      setState("error");
    }
  }

  async function archive() {
    setTrigger(undefined);
    setState("saving");
    try {
      const response = await fetch(`/api/admin/media/${id}/archive`, { method: "POST" });
      if (response.status === 409) {
        setUsage(await fetchUses());
        throw new Error("El archivo no está libre para moverlo a la papelera.");
      }
      if (!response.ok) throw new Error("No se pudo mover el archivo a la papelera.");
      setState(undefined);
      document.getElementById("library-heading")?.focus();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo mover el archivo a la papelera.");
      setState("error");
    }
  }

  return (
    <>
      <button type="button" aria-disabled={busy} onClick={(event) => void prepare(event.currentTarget)}
        className="mt-1 min-h-touch w-fit rounded border border-cms-border px-3">
        Mover a papelera
      </button>
      <Feedback state={state} message={state === "error" ? error : undefined} />
      {usage && usage.total > 0 && (
        <div>
          <p>{usage.total} {usage.total === 1 ? "uso encontrado" : "usos encontrados"}</p>
          <ul className="list-disc pl-5">
            {usage.items.map((item) => (
              <li key={item.id}>{item.title ? `${item.title} · ` : ""}{item.state}{item.sequence ? ` ${item.sequence}` : ""}</li>
            ))}
          </ul>
        </div>
      )}
      {trigger && (
        <Confirmation
          title={`¿Mover «${name}» a la papelera?`}
          description="Dejará de aparecer en la biblioteca. El archivo se conservará para poder restaurarlo."
          confirmLabel="Mover a papelera"
          returnFocus={trigger}
          onCancel={() => setTrigger(undefined)}
          onConfirm={() => void archive()}
        />
      )}
    </>
  );
}
