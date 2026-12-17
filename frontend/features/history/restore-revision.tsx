"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";

export function RestoreRevision({ returnTo, id, revisionId, sequence, lockVersion, original = false }: {
  returnTo?:string; id: string;
  revisionId: string;
  sequence: number;
  lockVersion: number;
  original?: boolean;
}) {
  const router = useRouter();
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const base = returnTo || `/borradores/${encodeURIComponent(id)}`;

  async function restore() {
    setTrigger(undefined);
    setState("saving");
    setMessage("Restaurando borrador…");
    try {
      const response = await fetch(`/api/admin/drafts/${encodeURIComponent(id)}/revisions/${encodeURIComponent(revisionId)}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, lockVersion }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 409) router.refresh();
        throw new Error(response.status < 500 && typeof body?.message === "string" ? body.message : "No se pudo restaurar la revisión.");
      }
      try {
        for(const key of Object.keys(localStorage)) if(key.startsWith("cms-draft-backup:"+id+":") || key==="cms-article-backup:"+id) localStorage.removeItem(key);
      } catch {}
      setState("saved");
      const target=new URL(base,window.location.origin);
      target.searchParams.set("restaurada",String(sequence));
      window.location.assign(target.href);
      setMessage(`La revisión ${sequence} se restauró como borrador.`);
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo restaurar la revisión.");
    }
  }

  return (
    <section className="grid gap-3" aria-label={original ? "Restaurar original" : `Restaurar revisión ${sequence}`}>
      {state === "saved"
        ? <Link className="inline-flex min-h-touch items-center underline" href={base}>Abrir el borrador restaurado</Link>
        : <button type="button" className="min-h-touch w-fit rounded-lg border px-3 font-medium"
          disabled={state === "saving"} onClick={(event) => setTrigger(event.currentTarget)}>{original ? "Restaurar original como borrador" : `Restaurar revisión ${sequence} como borrador`}</button>}
      <Feedback state={state} message={message} />
      {trigger && <Confirmation
        title={`¿Restaurar la revisión ${sequence}?`}
        description={original
          ? "La copia reemplazará el borrador actual y puede restaurar también su traducción vinculada. Revisa el resultado antes de publicar."
          : "La revisión reemplazará el borrador actual. Revisa el resultado antes de publicar."}
        confirmLabel="Confirmar restauración"
        returnFocus={trigger}
        onCancel={() => setTrigger(undefined)}
        onConfirm={() => void restore()}
      />}
    </section>
  );
}
