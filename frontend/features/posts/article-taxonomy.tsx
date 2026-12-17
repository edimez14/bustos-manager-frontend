"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";

export type Term = { id: string; kind: "CATEGORY" | "TAG"; name: string; slug: string };
export type TermSelection = { lockVersion: number; ids: string[] };
const button = "min-h-touch rounded-lg border px-3";

// código nuevo edizon
export function ArticleTaxonomy({ article, locale, terms, selection, lockVersion, onVersionChange }: {
  article: string;
  locale: string;
  terms: Term[];
  selection: TermSelection;
  lockVersion?: number;
  onVersionChange?: (lockVersion: number) => void;
}) {
  const effectiveVersion = lockVersion ?? selection.lockVersion;
  const router = useRouter();
  const [catalog, setCatalog] = useState(terms);
  const [ids, setIds] = useState(selection.ids);
  const [state, setState] = useState<"saving" | "error" | "saved">();
  const [message, setMessage] = useState<string>();
  const [editing, setEditing] = useState<Term>();

  async function send(endpoint: string, method: string, body: unknown) {
    const response = await fetch(endpoint, {
      method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(typeof result?.message === "string" && response.status < 500
      ? result.message : "No se pudo guardar la clasificación.");
    return result;
  }

  async function saveSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("saving");
    setMessage("Guardando clasificación…");
    try {
      // código nuevo edizon
      const result = await send(`/api/admin/posts/${encodeURIComponent(article)}/taxonomy`, "PUT", { ids, lockVersion: effectiveVersion }) as { lockVersion?: number } | null;
      if (typeof result?.lockVersion === "number") onVersionChange?.(result.lockVersion);
      setState("saved");
      setMessage("Clasificación guardada.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo guardar la clasificación.");
      router.refresh();
    }
  }

  async function saveTerm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setState("saving");
    setMessage("Guardando término…");
    try {
      const endpoint = editing ? `/api/admin/taxonomy/${encodeURIComponent(editing.id)}` : "/api/admin/taxonomy";
      const saved = await send(endpoint, editing ? "PATCH" : "POST", { ...values, locale }) as Term;
      setCatalog((current) => [...current.filter(({ id }) => id !== saved.id), saved]
        .sort((a, b) => a.name.localeCompare(b.name, "es")));
      setEditing(undefined);
      form.reset();
      setState("saved");
      setMessage("Término guardado.");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo guardar el término.");
    }
  }

  // código nuevo edizon
  async function deleteTerm() {
    if (!editing) return;
    if (typeof window !== "undefined" && !window.confirm(`¿Eliminar "${editing.name}"? Solo se eliminará si no está asignado a ningún artículo.`)) {
      return;
    }
    setState("saving");
    setMessage("Eliminando término…");
    try {
      await send(`/api/admin/taxonomy/${encodeURIComponent(editing.id)}`, "DELETE", { confirm: true });
      const removedId = editing.id;
      setCatalog((current) => current.filter((item) => item.id !== removedId));
      setIds((current) => current.filter((id) => id !== removedId));
      setEditing(undefined);
      setState("saved");
      setMessage("Término eliminado.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo eliminar el término.");
    }
  }

  return (
    <section className="mt-8 space-y-4" aria-labelledby="article-taxonomy-title">
      <h2 className="text-xl font-semibold" id="article-taxonomy-title">Categorías y etiquetas</h2>
      <form onSubmit={saveSelection} className="space-y-3">
        {([["CATEGORY", "Categorías"], ["TAG", "Etiquetas"]] as const).map(([kind, title]) => {
          const group = catalog.filter((item) => item.kind === kind);
          return <fieldset className="rounded-lg border p-3" key={kind} disabled={state === "saving"}>
            <legend className="px-1 font-semibold">{title}</legend>
            {group.length ? group.map((item) => (
              <label key={item.id} className="flex min-h-touch items-center gap-2 break-words">
                <input type="checkbox" checked={ids.includes(item.id)} onChange={(event) =>
                  setIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} />
                {item.name}
              </label>
            )) : <p>Aún no hay términos de este tipo.</p>}
          </fieldset>;
        })}
        <button className={button} disabled={state === "saving" || ids.length > 30}>Guardar clasificación</button>
      </form>
      <details className="rounded-lg border p-3">
        <summary className="min-h-touch cursor-pointer py-2 font-semibold">Gestionar términos</summary>
        {catalog.length > 0 && <label className="grid gap-1">
          Término para editar
          <select className={button} value={editing?.id ?? ""} onChange={(event) =>
            setEditing(catalog.find((item) => item.id === event.target.value))}>
            <option value="">Crear término</option>
            {catalog.map((item) => <option key={item.id} value={item.id}>
              {item.name} · {item.kind === "CATEGORY" ? "Categoría" : "Etiqueta"}
            </option>)}
          </select>
        </label>}
        <form key={editing?.id ?? "new"} onSubmit={saveTerm} className="mt-3 grid gap-3">
          {!editing && <label className="grid gap-1">
            Tipo
            <select name="kind" className={button}><option value="CATEGORY">Categoría</option><option value="TAG">Etiqueta</option></select>
          </label>}
          <Field id="taxonomy-name" name="name" label="Nombre del término" required maxLength={100} defaultValue={editing?.name} />
          <Field id="taxonomy-slug" name="slug" label="URL corta del término" hint="Usa letras minúsculas, números y guiones."
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required maxLength={100} defaultValue={editing?.slug} />
          <div className="flex flex-wrap gap-2">
            <button className={button} disabled={state === "saving"}>{editing ? "Guardar término" : "Crear término"}</button>
            {/* código nuevo edizon */}
            {editing && (
              <button
                type="button"
                className="min-h-touch rounded-lg border border-cms-error px-3 text-cms-error"
                disabled={state === "saving"}
                onClick={() => void deleteTerm()}
              >
                Eliminar término
              </button>
            )}
          </div>
        </form>
      </details>
      <Feedback state={state} message={message} />
    </section>
  );
}
