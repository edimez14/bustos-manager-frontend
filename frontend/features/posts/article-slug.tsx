"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";

// código nuevo edizon
export function ArticleSlug({ id, locale, path, lockVersion, published, onUpdated }: {
  id: string; locale: string; path?: string; lockVersion: number; published: boolean;
  onUpdated?: (update: { lockVersion: number; path: string }) => void;
}) {
  const router = useRouter();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const prefix = `${locale === "en" ? "/en" : ""}/recursos/`;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const slug = new FormData(event.currentTarget).get("slug");
    setState("saving");
    setMessage("Guardando URL corta…");
    try {
      const response = await fetch(`/api/admin/posts/${encodeURIComponent(id)}/slug`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, lockVersion }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.message === "string" && response.status < 500
        ? result.message : "No se pudo guardar la URL.");
      if (typeof result.lockVersion === "number" && typeof result.path === "string") {
        onUpdated?.({ lockVersion: result.lockVersion, path: result.path });
      }
      setState("saved");
      setMessage(`URL reservada: ${result.path}`);
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo guardar la URL.");
      router.refresh();
    }
  }

  return <section className="mt-6 space-y-3" aria-labelledby="slug-title">
    <h2 className="text-xl font-semibold" id="slug-title">URL del artículo</h2>
    {published ? <p className="break-words">{path}</p> : <form onSubmit={save} className="grid max-w-lg gap-2">
      <Field id="article-slug" name="slug" label="URL corta" hint={`Ruta del artículo: ${prefix}`}
        required maxLength={120} defaultValue={path?.startsWith(prefix) ? path.slice(prefix.length) : ""} />
      <button className="min-h-touch w-fit rounded-lg border px-3" disabled={state === "saving"}>Guardar URL corta</button>
    </form>}
    <Feedback state={state} message={message} />
  </section>;
}
