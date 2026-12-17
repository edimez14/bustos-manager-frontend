"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { contactStates, type ContactState } from "./contact-labels";

export function ContactStatus({ id, current, version }: { id: string; current: ContactState; version: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(current);
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("saving");
    setMessage("Actualizando estado…");
    try {
      const result = await fetch(`/api/admin/contacts/${encodeURIComponent(id)}/status`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, version }),
      });
      const body = await result.json().catch(() => null);
      if (!result.ok) throw new Error(result.status < 500 && typeof body?.message === "string" ? body.message : "No se pudo actualizar el estado.");
      setState("saved");
      setMessage("Estado actualizado.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar el estado.");
      router.refresh();
    }
  }

  return <div className="space-y-3">
    <form onSubmit={save} className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1">Estado de seguimiento
        <select value={status} onChange={(event) => setStatus(event.target.value as ContactState)} className="min-h-touch rounded-lg border px-3">
          {Object.entries(contactStates).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </label>
      <button className="min-h-touch rounded-lg border px-3" disabled={state === "saving" || status === current}>Actualizar estado</button>
    </form>
    <Feedback state={state} message={message} />
  </div>;
}
