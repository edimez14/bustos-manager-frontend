// código nuevo edizon
"use client";

import { useRouter } from "next/navigation";
// código nuevo edizon
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Feedback } from "../../../components/feedback/feedback";
import { Field } from "../../../components/forms/field";
import { catalogLabels } from "../../../lib/drafts";

export function CatalogForm({ locale = "es", article = false, autoFocusTitle = false }: { locale?: string; article?: boolean; autoFocusTitle?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<"saving" | "error">();
  const [message, setMessage] = useState<string>();
  const [titleLength, setTitleLength] = useState(0);
  const titleContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!autoFocusTitle) return;
    const input = titleContainerRef.current?.querySelector<HTMLInputElement>("#catalog-title");
    input?.focus();
  }, [autoFocusTitle]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "saving") return;
    setState("saving");
    const data = Object.fromEntries(new FormData(event.currentTarget));

    if(article && !String(data.title || "").trim()) data.title=data.locale==="en"?"[Untitled draft]":"[Borrador sin título]";
    try {
      const response = await fetch(article ? "/api/admin/posts" : "/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await response.json().catch(() => null);
      if (response.status !== 201 || !body?.id) {
        throw new Error(typeof body?.message === "string" && response.status < 500 ? body.message : "No se pudo crear el borrador.");
      }
      router.push(`/borradores/${encodeURIComponent(body.id)}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo crear el borrador.");
      setState("error");
    }
  }

  if(article)return <form onSubmit={create} className="flex items-center gap-2">
    <input type="hidden" name="locale" value={locale}/>
    <button type="submit" autoFocus={autoFocusTitle} disabled={state==="saving"} className="cms-btn-primary">
      <Plus size={16}/>{state==="saving"?"Creando…":"Nuevo artículo"}
    </button>
    {state==="error" && <Feedback state={state} message={message}/>}
  </form>;
  return (
    <section className="cms-card p-5" aria-label={article ? "Crear nuevo artículo" : "Crear nueva página"}>
      <h2 className="text-base font-bold text-cms-text">
        {article ? "Crear nuevo artículo de blog" : "Crear nueva página o elemento"}
      </h2>
      <p className="mt-0.5 text-xs text-cms-muted">
        {/* código nuevo edizon */}
        {article
          ? "Al crearlo se abrirá directamente el editor de artículos para redactar, elegir portada y publicar con la plantilla oficial del blog."
          : "Al crearlo podrás diseñar todas sus secciones, textos, imágenes y colores viendo la página."}
      </p>
      <form method="post" onSubmit={create} className="mt-4 grid items-start gap-3 xl:grid-cols-12">
        <div ref={titleContainerRef} className={article ? "xl:col-span-7" : "xl:col-span-4"}>
          <Field
            id="catalog-title"
            name="title"
            label={article ? "Título del artículo (opcional)" : "Título"}
            placeholder={article ? "Ej. Cómo registrar una marca en 2026" : "Ej. Derecho Corporativo"}
            hint={`${titleLength}/180 caracteres`}
            required={!article}
            maxLength={180}
            onChange={(event) => setTitleLength(event.target.value.length)}
          />
        </div>
        {!article && (
          <label className="grid gap-1.5 text-sm font-medium text-cms-text xl:col-span-3">
            Tipo
            <select name="kind" className="cms-input">
              {Object.entries(catalogLabels).map(([kind, label]) => <option value={kind} key={kind}>{label}</option>)}
            </select>
          </label>
        )}
        <label className={`grid gap-1.5 text-sm font-medium text-cms-text ${article ? "xl:col-span-2" : "xl:col-span-2"}`}>
          Idioma
          <select name="locale" defaultValue={locale} className="cms-input">
            <option value="es">Español</option>
            <option value="en">Inglés</option>
          </select>
        </label>
        <div className="xl:col-span-3 xl:pt-[1.625rem]">
          <button className="cms-btn-primary w-full" disabled={state === "saving"}>
            <Plus className="h-4 w-4" />
            <span>{state === "saving" ? "Creando…" : "Crear y editar"}</span>
          </button>
        </div>
      </form>
      <div className="mt-2">
        <Feedback state={state} message={state === "error" ? message : undefined} />
      </div>
    </section>
  );
}
