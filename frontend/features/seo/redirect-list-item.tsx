/*
Por qué te di este código: agrega controles para editar y eliminar reglas existentes en /redirecciones directamente desde la tabla de reglas activas.
Qué lógica usé: mantiene el modo lectura por fila y abre edición en línea (PATCH) o confirmación de borrado (DELETE) actualizando la vista mediante router.refresh().
Por qué este enfoque: da autoservicio completo al administrador sin salir de /redirecciones y evita errores al exigir confirmación antes de borrar.
Qué hace paso a paso: muestra Origen/Destino y botones Editar/Eliminar, envía PATCH o DELETE al backend de redirecciones y presenta mensajes claros de éxito o error.
*/
"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";

// Qué hace: renderiza una fila de redirección 301 con edición inline y eliminación confirmada.
// Para qué: corregir rutas antiguas o eliminar redirecciones obsoletas sin usar soporte técnico.
// Pasos: alterna modo edición o modal de confirmación, ejecuta PATCH o DELETE en /api/admin/redirects/:id y refresca la lista.
// Cómo cambiarla: añade campos de código HTTP si en el futuro se soportan redirecciones 302 o 308.
export function RedirectListItem({
  sourceId,
  initialSource,
  initialTarget,
}: {
  sourceId: string;
  initialSource: string;
  initialTarget: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [source, setSource] = useState(initialSource);
  const [target, setTarget] = useState(initialTarget);
  const [confirmTrigger, setConfirmTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();

  async function saveUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "saving") return;
    setState("saving");
    setMessage("Actualizando redirección…");
    try {
      const response = await fetch(`/api/admin/redirects/${encodeURIComponent(sourceId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, target }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo actualizar la redirección.");
      }
      setEditing(false);
      setState("saved");
      setMessage("Redirección actualizada.");
      router.refresh();
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "No se pudo actualizar la redirección.");
    }
  }

  async function removeRule() {
    setConfirmTrigger(undefined);
    setState("saving");
    setMessage("Eliminando redirección…");
    try {
      const response = await fetch(`/api/admin/redirects/${encodeURIComponent(sourceId)}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo eliminar la redirección.");
      }
      setState("saved");
      setMessage("Redirección eliminada.");
      router.refresh();
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "No se pudo eliminar la redirección.");
    }
  }

  return (
    <li className="space-y-2 py-3 text-sm [overflow-wrap:anywhere]">
      {editing ? (
        <form onSubmit={saveUpdate} className="grid gap-3 rounded-xl border border-cms-border bg-cms-surface-alt p-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-medium text-cms-muted">
            Ruta anterior (origen)
            <input
              type="text"
              required
              maxLength={500}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="cms-input"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-cms-muted">
            Ruta destino publicada
            <input
              type="text"
              required
              maxLength={200}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="cms-input"
            />
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" disabled={state === "saving"} className="cms-btn-primary text-xs">
              Guardar cambios
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setSource(initialSource);
                setTarget(initialTarget);
              }}
              className="cms-btn-secondary text-xs"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-2">
            <p className="min-w-0"><span className="font-semibold text-cms-muted">Origen:</span> {initialSource}</p>
            <p className="min-w-0"><span className="font-semibold text-cms-action">Destino:</span> {initialTarget}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setState(undefined);
                setMessage(undefined);
              }}
              className="cms-btn-secondary min-h-11 px-3 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Editar</span>
            </button>
            <button
              type="button"
              disabled={state === "saving"}
              onClick={(e) => setConfirmTrigger(e.currentTarget)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-cms-error px-3 text-xs font-semibold text-cms-error hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Eliminar</span>
            </button>
          </div>
        </div>
      )}

      {message && <Feedback state={state} message={message} />}

      {confirmTrigger && (
        <Confirmation
          title={`¿Eliminar redirección «${initialSource}»?`}
          description={`Dejará de redirigir hacia «${initialTarget}» de inmediato.`}
          confirmLabel="Sí, eliminar regla"
          returnFocus={confirmTrigger}
          onCancel={() => setConfirmTrigger(undefined)}
          onConfirm={() => void removeRule()}
        />
      )}
    </li>
  );
}
