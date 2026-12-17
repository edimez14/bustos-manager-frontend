/*
Por qué te di este código: permite purgar definitivamente borradores archivados obsoletos desde /papelera previa confirmación protegida.
Qué lógica usé: abre una ventana modal de confirmación indicando que el borrado es irreversible y envía DELETE /api/admin/catalog/:id/purge.
Por qué este enfoque: evita acumular páginas o artículos de prueba en la papelera protegiendo contra borrados accidentales con doble confirmación.
Qué hace paso a paso: muestra el botón destructivo, solicita confirmación explícita al usuario y actualiza /papelera tras completar la eliminación.
*/
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";

// Qué hace: botón protegido con confirmación para eliminar definitivamente un elemento archivado de /papelera.
// Para qué: permitir a administradores limpiar pruebas o borradores viejos sin usar base de datos externa.
// Pasos: abre Confirmation al pulsar, llama a DELETE /api/admin/catalog/:id/purge con { confirm: true } y refresca la vista.
// Cómo cambiarla: exige escribir el título en el modal si deseas protección adicional para equipos grandes.
export function PurgeContentButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"saving" | "error">();
  const [message, setMessage] = useState<string>();

  async function confirmPurge() {
    setTrigger(undefined);
    setState("saving");
    setMessage(undefined);
    try {
      const response = await fetch(`/api/admin/catalog/${encodeURIComponent(id)}/purge`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof body?.message === "string" && response.status < 500 ? body.message : "No se pudo eliminar definitivamente.");
      }
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "No se pudo eliminar definitivamente.");
      setState("error");
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={state === "saving"}
        onClick={(e) => setTrigger(e.currentTarget)}
        className="inline-flex min-h-touch items-center gap-1.5 rounded-lg border border-cms-error px-3 text-xs font-semibold text-cms-error hover:bg-red-50 disabled:opacity-50"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{state === "saving" ? "Eliminando…" : "Eliminar definitivamente"}</span>
      </button>
      {state === "error" && <Feedback state="error" message={message} />}
      {trigger && (
        <Confirmation
          title={`¿Eliminar definitivamente «${title || "Borrador sin título"}»?`}
          description="Esta acción eliminará el borrador y su historial de forma irreversible."
          confirmLabel="Sí, eliminar para siempre"
          returnFocus={trigger}
          onCancel={() => setTrigger(undefined)}
          onConfirm={() => void confirmPurge()}
        />
      )}
    </>
  );
}
