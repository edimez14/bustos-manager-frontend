// código nuevo edizon
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";

export function ArchiveContent({ id, lockVersion, published, article }: { id: string; lockVersion: number; published: boolean; article?: boolean }) {
  const router = useRouter();
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"saving" | "error">();
  const [message, setMessage] = useState<string>();

  async function archive() {
    setTrigger(undefined);
    setState("saving");
    setMessage("Eliminando contenido…");
    try {
      const response = await fetch(`/api/admin/catalog/${encodeURIComponent(id)}/archive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, lockVersion }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(response.status < 500 && typeof error?.message === "string" ? error.message : "No se pudo eliminar el contenido.");
      }
      router.replace(article ? "/articulos?archivado=1" : "/paginas?archivado=1");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo eliminar el contenido.");
    }
  }
  return (
    <section className="space-y-2 pt-2">
      <button type="button"
        className="inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-cms-error transition hover:bg-red-100 disabled:opacity-50"
        disabled={state === "saving"}
        onClick={(event) => setTrigger(event.currentTarget)}>
        <Trash2 className="h-4 w-4" />
        <span>{article ? "Eliminar artículo" : "Eliminar página"}</span>
      </button>
      <Feedback state={state} message={message} />
      {trigger && <Confirmation title={article ? "¿Eliminar este artículo?" : "¿Eliminar este contenido?"}
        description={published ? "El contenido saldrá del sitio público y pasará a la papelera. Sus revisiones se conservarán." : "Saldrá del catálogo activo y pasará a la papelera."}
        confirmLabel="Sí, eliminar" returnFocus={trigger}
        onCancel={() => setTrigger(undefined)} onConfirm={() => void archive()} />}
    </section>
  );
}
