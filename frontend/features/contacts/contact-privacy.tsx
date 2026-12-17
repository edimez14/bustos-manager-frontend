"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";

type Action = { type: "hold" | "remove"; button: HTMLButtonElement };

export function ContactPrivacy({ id, hold }: { id: string; hold: boolean }) {
  const router = useRouter();
  const [action, setAction] = useState<Action>();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();

  async function submit(type: Action["type"]) {
    setAction(undefined);
    setState("saving");
    setMessage("Aplicando cambios…");
    try {
      const response = await fetch(`/api/admin/contacts/${encodeURIComponent(id)}${type === "hold" ? "/retention" : ""}`, {
        method: type === "hold" ? "PUT" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, ...(type === "hold" && { hold: !hold }) }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status < 500 && typeof result?.message === "string" ? result.message : "No se pudo aplicar el cambio.");
      if (type === "remove") {
        router.replace("/contactos");
      } else {
        setState("saved");
        setMessage(hold ? "Retención excepcional retirada." : "Retención excepcional aplicada.");
      }
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo aplicar el cambio.");
    }
  }

  return <details className="space-y-3 rounded-lg border p-3">
    <summary className="min-h-touch cursor-pointer py-2 font-semibold">Privacidad y retención</summary>
    <p>{hold ? "Consulta protegida por una retención excepcional." : "Consulta sin retención excepcional."}</p>
    <div className="flex flex-wrap gap-3">
      <button type="button" className="min-h-touch rounded-lg border px-3" disabled={state === "saving"}
        onClick={(event) => setAction({ type: "hold", button: event.currentTarget })}>{hold ? "Retirar retención excepcional" : "Aplicar retención excepcional"}</button>
      <button type="button" className="min-h-touch rounded-lg border px-3 text-cms-error" disabled={hold || state === "saving"}
        onClick={(event) => setAction({ type: "remove", button: event.currentTarget })}>Eliminar definitivamente</button>
    </div>
    <Feedback state={state} message={message} />
    {action && <Confirmation
      title={action.type === "remove" ? "¿Eliminar la consulta?" : hold ? "¿Retirar la retención excepcional?" : "¿Aplicar retención excepcional?"}
      description={action.type === "remove" ? "Se eliminarán la consulta y sus datos de seguimiento. Esta acción es definitiva."
        : hold ? "La consulta volverá a estar sujeta al plazo configurado." : "Solo aplica la retención si hay una obligación vigente."}
      confirmLabel={action.type === "remove" ? "Confirmar eliminación definitiva" : "Confirmar cambio de retención"}
      returnFocus={action.button} onCancel={() => setAction(undefined)} onConfirm={() => void submit(action.type)} />}
  </details>;
}
