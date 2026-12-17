"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmation } from "../dialogs/confirmation";
import { Feedback } from "../feedback/feedback";

export function PurgeMedia({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();

  async function purge() {
    setTrigger(undefined);
    setState("saving");
    try {
      const response = await fetch(`/api/admin/media/${id}/purge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      if (response.status !== 202) {
        const body = await response.json().catch(() => null);
        throw new Error(typeof body?.message === "string" && response.status < 500 ? body.message : "No se pudo programar la eliminación.");
      }
      setState("saved");
      document.getElementById("trash-library-heading")?.focus();
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo programar la eliminación.");
      setState("error");
    }
  }

  return (
    <>
      <button type="button" className="min-h-touch w-fit rounded border border-cms-error px-3 text-cms-error"
        aria-disabled={state === "saving" || state === "saved"} onClick={(event) => {
          if (state !== "saving" && state !== "saved") setTrigger(event.currentTarget);
        }}>Eliminar definitivamente</button>
      <Feedback state={state} message={state === "saved" ? "Eliminación programada." : state === "error" ? message : undefined} />
      {trigger && (
        <Confirmation title={`¿Eliminar definitivamente «${name}»?`}
          description="La eliminación borrará el original y sus variantes. Después de confirmar, no podrás restaurar este archivo."
          confirmLabel="Confirmar eliminación" returnFocus={trigger}
          onCancel={() => setTrigger(undefined)} onConfirm={() => void purge()} />
      )}
    </>
  );
}
