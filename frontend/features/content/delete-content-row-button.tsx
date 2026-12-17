/*
Por qué te di este código: agrega un botón rojo directo de Eliminar en cada tarjeta de artículo o página sin obligar a entrar al editor primero.
Qué lógica usé: abre un diálogo de confirmación y llama al endpoint seguro de archivado (/api/admin/catalog/:id/archive) usando el lockVersion actual del borrador.
Por qué este enfoque: retira el contenido del sitio público y del listado activo al instante, conservando la integridad de revisiones y permitiendo recuperarlo desde la papelera.
Qué hace paso a paso: muestra el botón con icono de papelera, solicita confirmación al hacer clic, envía la petición POST, refresca la lista o muestra un aviso si el contenido está protegido.
*/
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";

export function DeleteContentRowButton({
  id,
  title,
  lockVersion,
  published = false,
  article = false,
}: {
  id: string;
  title: string;
  lockVersion: number;
  published?: boolean;
  article?: boolean;
}) {
  const router = useRouter();
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function confirmDelete() {
    setTrigger(undefined);
    setBusy(true);
    setError(undefined);
    try {
      const response = await fetch(`/api/admin/catalog/${encodeURIComponent(id)}/archive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, lockVersion }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(response.status < 500 && typeof body?.message === "string"
          ? body.message
          : "No se pudo eliminar.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={busy}
        title={article ? "Eliminar artículo" : "Eliminar página"}
        onClick={(e) => setTrigger(e.currentTarget)}
        className="inline-flex min-h-touch items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-cms-error transition hover:bg-red-100 disabled:opacity-50"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span>{busy ? "Eliminando…" : "Eliminar"}</span>
      </button>
      {error && (
        <span role="alert" className="text-[11px] font-medium text-cms-error">
          {error}
        </span>
      )}
      {trigger && (
        <Confirmation
          title={`¿Eliminar «${title || "Sin título"}»?`}
          description={published
            ? "Se quitará del sitio público y del listado activo. Si lo necesitas después, podrás recuperarlo desde la papelera."
            : "Se quitará del listado activo y pasará a la papelera."}
          confirmLabel="Sí, eliminar"
          returnFocus={trigger}
          onCancel={() => setTrigger(undefined)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </>
  );
}
