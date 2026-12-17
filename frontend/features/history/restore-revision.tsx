"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";

export function RestoreRevision({ returnTo, id, revisionId, sequence, lockVersion }: {
  returnTo?:string; id: string;
  revisionId: string;
  sequence: number;
  lockVersion: number;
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
    <section className="mt-8 grid gap-3" aria-labelledby="restore-title">
      <h2 className="text-xl font-semibold" id="restore-title">Restaurar revisión {sequence}</h2>
      {state === "saved"
        ? <Link className="inline-flex min-h-touch items-center underline" href={base}>Abrir el borrador restaurado</Link>
        : <button type="button" className="min-h-touch w-fit rounded-lg border px-3 font-medium"
          disabled={state === "saving"} onClick={(event) => setTrigger(event.currentTarget)}>Restaurar como borrador</button>}
      <Feedback state={state} message={message} />
      {trigger && <Confirmation
        title={`¿Restaurar la revisión ${sequence}?`}
        description="Al restaurar el original de una página también se restaura su traducción vinculada. Revisa el borrador y pulsa Publicar para actualizar el sitio."
        confirmLabel="Confirmar restauración"
        returnFocus={trigger}
        onCancel={() => setTrigger(undefined)}
        onConfirm={() => void restore()}
      />}
    </section>
  );
}
