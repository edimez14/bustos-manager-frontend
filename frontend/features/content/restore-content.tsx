"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";

export function RestoreContent({ id, title, lockVersion }: { id: string; title: string; lockVersion: number }) {
  const router = useRouter();
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"saving" | "error">();
  const [message, setMessage] = useState<string>();

  async function restore() {
    setTrigger(undefined);
    setState("saving");
    setMessage("Recuperando borrador…");
    try {
      const response = await fetch(`/api/admin/catalog/${encodeURIComponent(id)}/restore`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, lockVersion }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(response.status < 500 && typeof error?.message === "string" ? error.message : "No se pudo recuperar el borrador.");
      }
      router.push(`/borradores/${encodeURIComponent(id)}?recuperado=1`);
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo recuperar el borrador.");
    }
  }

  return (
    <>
      <button type="button" className="min-h-touch rounded-lg border px-3" disabled={state === "saving"}
        onClick={(event) => setTrigger(event.currentTarget)}>Recuperar como borrador</button>
      <Feedback state={state} message={message} />
      {trigger && <Confirmation title={`¿Recuperar «${title}»?`}
        description="El contenido volverá al catálogo como borrador. Podrás revisarlo antes de publicarlo."
        confirmLabel="Confirmar recuperación" returnFocus={trigger}
        onCancel={() => setTrigger(undefined)} onConfirm={() => void restore()} />}
    </>
  );
}
