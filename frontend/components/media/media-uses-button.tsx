/*
Por qué te di este código: permite consultar directamente dónde se usa un archivo de /multimedia antes de intentar borrarlo o reemplazarlo.
Qué lógica usé: consulta GET /api/admin/media/:id/uses bajo demanda al pulsar el botón y muestra la lista de páginas o artículos vinculados o confirma que está libre.
Por qué este enfoque: evita cargar consultas pesadas por tarjeta al renderizar la galería y le da visibilidad inmediata al editor.
Qué hace paso a paso: al hacer clic, solicita los usos al backend, alterna un panel compacto debajo del botón y reporta cualquier error de red.
*/
"use client";

import { useState } from "react";
import { Eye } from "lucide-react";

type MediaUseItem = {
  id: string;
  title?: string;
  state: string;
  sequence?: number;
};

// Qué hace: botón interactivo que consulta y muestra en qué borradores o revisiones está en uso un archivo multimedia.
// Para qué: advertir al usuario antes de mover o reemplazar un archivo y evitar errores inesperados.
// Pasos: solicita GET /api/admin/media/:id/uses al hacer clic, guarda el resultado y lo despliega en una lista legible.
// Cómo cambiarla: agrega enlaces directos a /borradores/:id si quieres saltar directo desde aquí a cada contenido.
export function MediaUsesButton({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [uses, setUses] = useState<{ total: number; items: MediaUseItem[] }>();

  async function inspectUses() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setLoading(true);
    setError(undefined);
    try {
      const response = await fetch(`/api/admin/media/${encodeURIComponent(id)}/uses`, { cache: "no-store" });
      if (!response.ok) throw new Error("No se pudieron consultar los usos.");
      setUses((await response.json()) as { total: number; items: MediaUseItem[] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron consultar los usos.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => void inspectUses()}
        aria-expanded={open}
        className="inline-flex min-h-touch w-fit items-center gap-1.5 rounded border border-cms-border bg-cms-surface-alt px-3 text-xs font-semibold text-cms-text hover:border-cms-action"
      >
        <Eye className="h-3.5 w-3.5 text-cms-action" aria-hidden="true" />
        <span>{open ? "Ocultar usos" : "Ver dónde se usa"}</span>
      </button>

      {open && (
        <div className="rounded-lg border border-cms-border bg-cms-surface-alt p-2.5 text-xs text-cms-text">
          {loading ? (
            <p className="text-cms-muted">Consultando usos…</p>
          ) : error ? (
            <p className="text-cms-error">{error}</p>
          ) : uses && uses.total > 0 ? (
            <div className="space-y-1">
              <p className="font-semibold">
                {uses.total} {uses.total === 1 ? "uso encontrado" : "usos encontrados"}:
              </p>
              <ul className="list-disc space-y-0.5 pl-4 text-cms-muted">
                {uses.items.map((item) => (
                  <li key={`${item.id}-${item.state}-${item.sequence ?? ""}`}>
                    {item.title ? `${item.title} · ` : ""}
                    {item.state}
                    {item.sequence ? ` #${item.sequence}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-emerald-800">Sin usos activos. Libre para mover a papelera.</p>
          )}
        </div>
      )}
    </div>
  );
}
