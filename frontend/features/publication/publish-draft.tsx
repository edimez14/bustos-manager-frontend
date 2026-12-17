"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";

type PublishContext = {
  id: string;
  title: string;
  kind: string;
  locale: string;
  lockVersion: number;
  baseRevisionId: string | null;
  path: string | null;
};

function suggestedPath({ title, kind, locale }: PublishContext) {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-+|-+$/g, "") || "contenido";
  const prefix = locale === "en" ? "/en" : "";
  const section = kind === "PRACTICE_AREA" ? "/areas-de-practica"
    : kind === "PROFILE" ? "/abogados"
    : kind === "FAQ" ? "/preguntas-frecuentes"
    : kind === "ARTICLE" ? "/recursos" : "";
  return `${prefix}${section}/${slug}`;
}

export function PublishDraft({ context }: { context: PublishContext }) {
  const router = useRouter();
  const [enteredPath, setEnteredPath] = useState(context.path ?? suggestedPath(context));
  const path = context.path ?? enteredPath;
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter;
    if (button instanceof HTMLButtonElement) setTrigger(button);
  }

  async function publish() {
    setTrigger(undefined);
    setState("saving");
    try {
      const response = await fetch(`/api/admin/drafts/${context.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, confirm: true, lockVersion: context.lockVersion, baseRevisionId: context.baseRevisionId }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 409) router.refresh();
        throw new Error(typeof body?.message === "string" && response.status < 500 ? body.message : "No se pudo publicar el borrador.");
      }
      setState("saved");
      setMessage(body.repeated ? `La revisión ${body.sequence} ya está disponible en ${body.path}.` : `Revisión ${body.sequence} publicada en ${body.path}.`);
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo publicar el borrador.");
    }
  }

  return (
    <section className="mt-8 grid gap-4" aria-labelledby="publish-draft-heading">
      <h2 id="publish-draft-heading" className="text-xl font-semibold">Publicación</h2>
      <form method="post" onSubmit={prepare} className="grid max-w-lg gap-3">
        <Field id="publication-path" label="Ruta pública" type="text" value={path} required maxLength={200}
          readOnly={!!context.path} onChange={(event) => setEnteredPath(event.target.value)}
          hint="La publicación usará los cambios guardados en el borrador." />
        <button className="min-h-touch w-fit rounded bg-cms-action px-4 text-white" disabled={state === "saving"}>Publicar revisión</button>
      </form>
      <Feedback state={state} message={state === "saving" ? "Publicando revisión…" : message} />
      {trigger && <Confirmation
        title={`¿Publicar «${context.title}»?`} description={`La versión guardada estará disponible en ${path}.`}
        confirmLabel="Confirmar publicación" returnFocus={trigger}
        onCancel={() => setTrigger(undefined)} onConfirm={() => void publish()}
      />}
    </section>
  );
}
