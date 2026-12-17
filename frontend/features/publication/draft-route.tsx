"use client";

import { useRouter } from "next/navigation";
// código nuevo edizon
import { useEffect, useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";

export function DraftRoute({ id, published, pending, lockVersion, onUpdated }: {
  id: string; published?: string; pending?: string; lockVersion: number;
  onUpdated?: (update: { lockVersion: number; path: string | null }) => void;
}) {
  const router = useRouter();
  const [value, setValue] = useState(pending ?? published ?? "");
  useEffect(() => {
    setValue(pending ?? published ?? "");
  }, [pending, published]);
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();

  async function reserve(path: string | null) {
    setState("saving");
    setMessage("Guardando ruta…");
    try {
      const response = await fetch(`/api/admin/drafts/${encodeURIComponent(id)}/route`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path, lockVersion }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status < 500 && typeof result?.message === "string" ? result.message : "No se pudo guardar la ruta.");
      setValue(result.path ?? published ?? "");
      if (typeof result.lockVersion === "number") {
        onUpdated?.({ lockVersion: result.lockVersion, path: result.path ?? null });
      }
      setState("saved");
      setMessage(result.path ? "Ruta reservada en el borrador." : "Reserva retirada.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo guardar la ruta.");
      router.refresh();
    }
  }

  return <section className="mt-6 space-y-3" aria-labelledby="draft-route-title">
    <h2 id="draft-route-title" className="text-xl font-semibold">Ruta del contenido</h2>
    {published && <p className="break-words">Ruta vigente · {published}</p>}
    {pending && <p className="break-words">Siguiente publicación · {pending}</p>}
    {published !== "/" && published !== "/en" && <>
      <form onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void reserve(value); }} className="grid max-w-lg gap-2">
        <Field id="draft-route" label="Nueva ruta" required value={value} maxLength={200}
          hint="La ruta anterior redirigirá al publicar el cambio de una página pública."
          onChange={(event) => setValue(event.target.value)} />
        <button className="min-h-touch w-fit rounded-lg border px-3" disabled={state === "saving"}>Reservar nueva ruta</button>
      </form>
      {pending && <button type="button" className="min-h-touch underline" disabled={state === "saving"}
        onClick={() => void reserve(null)}>Retirar reserva</button>}
    </>}
    <Feedback state={state} message={message} />
  </section>;
}
