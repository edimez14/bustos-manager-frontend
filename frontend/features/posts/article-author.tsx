"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";

export type AuthorChoices = { authorId: string | null; lockVersion: number; choices: { id: string; name: string }[] };

// código nuevo edizon
export function ArticleAuthor({ article, data, lockVersion, onVersionChange }: {
  article: string; data: AuthorChoices; lockVersion?: number; onVersionChange?: (lockVersion: number) => void;
}) {
  const router = useRouter();
  const [value, setValue] = useState(data.authorId ?? "");
  const [savedAuthorId, setSavedAuthorId] = useState(data.authorId ?? "");
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const effectiveVersion = lockVersion ?? data.lockVersion;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("saving");
    setMessage("Guardando autoría…");
    try {
      const response = await fetch(`/api/admin/posts/${encodeURIComponent(article)}/author`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorId: value || null, lockVersion: effectiveVersion }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status < 500 && typeof body?.message === "string"
        ? body.message : "No se pudo guardar el autor.");
      if (typeof body?.lockVersion === "number") onVersionChange?.(body.lockVersion);
      setSavedAuthorId(value);
      setState("saved");
      setMessage("Autoría guardada.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo guardar el autor.");
      router.refresh();
    }
  }

  const unavailable = data.authorId && !data.choices.some(({ id }) => id === data.authorId) ? data.authorId : null;
  return (
    <section className="mt-8 space-y-3" aria-labelledby="author-title">
      <h2 id="author-title" className="text-xl font-semibold">Autoría</h2>
      <form onSubmit={save} className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 gap-1">
          Perfil de autor
          <select className="min-h-touch rounded-lg border px-3" value={value}
            onChange={(event) => setValue(event.target.value)}>
            <option value="">Sin autor seleccionado</option>
            {unavailable && <option value={unavailable} disabled>Perfil anterior sin publicación</option>}
            {data.choices.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <button className="min-h-touch rounded-lg border px-3" disabled={state === "saving" || value === savedAuthorId}>Guardar autoría</button>
      </form>
      {!data.choices.length && <p>Publica un perfil en el idioma del artículo para seleccionarlo como autor.</p>}
      <Feedback state={state} message={message} />
    </section>
  );
}
