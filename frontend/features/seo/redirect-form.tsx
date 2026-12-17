"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";

export function RedirectForm() {
  const router = useRouter();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState("saving");
    setMessage("Guardando redirección…");
    try {
      const response = await fetch("/api/admin/redirects", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status < 500 && typeof result?.message === "string" ? result.message : "No se pudo guardar la redirección.");
      form.reset();
      setState("saved");
      setMessage("Redirección 301 guardada.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo guardar la redirección.");
    }
  }

  return <div className="space-y-3">
    <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
      <Field id="redirect-source" name="source" label="Ruta anterior" required maxLength={500} />
      <Field id="redirect-target" name="target" label="Ruta de destino publicada" required maxLength={200} />
      <button className="min-h-touch w-fit rounded-lg border px-3" disabled={state === "saving"}>Guardar redirección</button>
    </form>
    <Feedback state={state} message={message} />
  </div>;
}
