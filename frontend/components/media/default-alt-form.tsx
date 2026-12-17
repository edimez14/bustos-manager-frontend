"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Feedback } from "../feedback/feedback";
import { Field } from "../forms/field";

export function DefaultAltForm({ id, alt }: { id: string; alt: string | null }) {
  const router = useRouter();
  const [state, setState] = useState<"saving" | "saved" | "error">();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "saving") return;
    const alt = String(new FormData(event.currentTarget).get("alt") ?? "").trim() || null;
    setState("saving");
    try {
      const response = await fetch(`/api/admin/media/${id}/alt`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alt }),
      });
      if (!response.ok) throw new Error("No se pudo guardar");
      setState("saved");
      router.refresh();
    } catch {
      setState("error");
    }
  }

  return (
    <details className="mt-1">
      <summary className="min-h-touch cursor-pointer py-2 underline">Texto alternativo predeterminado</summary>
      <form method="post" onSubmit={save} className="mt-2 grid gap-3">
        <Field id={`alt-${id}`} name="alt" label="Descripción de la imagen" defaultValue={alt ?? ""} maxLength={250} />
        <button className="min-h-touch w-fit rounded border border-cms-border px-3" disabled={state === "saving"}>Guardar descripción</button>
        <Feedback state={state} />
      </form>
    </details>
  );
}
