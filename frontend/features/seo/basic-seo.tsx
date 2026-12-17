"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";

import { LinkReview } from "./link-review";
import { AdvancedSeo, type AdvancedSeoData } from "./advanced-seo";

export type BasicSeoData = {
  lockVersion: number;
  seo: { title?: string; description?: string } & AdvancedSeoData;
  review: { severity: "suggestion" | "warning" | "error"; location: string; target: string; action: string }[];
  defaults: { title: string; description: string };
};

// código nuevo edizon
export function BasicSeo({ id, path, data, canReadMedia, lockVersion, onVersionChange }: {
  id: string; path?: string; data: BasicSeoData; canReadMedia: boolean;
  lockVersion?: number; onVersionChange?: (lockVersion: number) => void;
}) {
  const router = useRouter();
  const effectiveVersion = lockVersion ?? data.lockVersion;
  const [title, setTitle] = useState(data.seo.title ?? "");
  const [description, setDescription] = useState(data.seo.description ?? "");
  const [mobile, setMobile] = useState(false);
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const displayTitle = title.trim().replace(/\s+/g, " ") || data.defaults.title;
  const displayDescription = description.trim().replace(/\s+/g, " ") || data.defaults.description;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("saving");
    setMessage("Guardando SEO…");
    try {
      const response = await fetch(`/api/admin/drafts/${encodeURIComponent(id)}/seo/basic`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        // código nuevo edizon
        body: JSON.stringify({ title, description, lockVersion: effectiveVersion }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status < 500 && typeof result?.message === "string"
        ? result.message : "No se pudo guardar el SEO.");
      // código nuevo edizon
      if (typeof result?.lockVersion === "number") onVersionChange?.(result.lockVersion);
      setTitle(result.seo.title ?? "");
      setDescription(result.seo.description ?? "");
      setState("saved");
      setMessage("SEO guardado en el borrador.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo guardar el SEO.");
      router.refresh();
    }
  }

  return (
    <section className="mt-8 space-y-4" aria-labelledby="basic-seo-title">
      <h2 id="basic-seo-title" className="text-xl font-semibold">SEO</h2>
      <form onSubmit={save} className="grid max-w-lg gap-3">
        <Field id="seo-title" label="Título SEO" value={title} maxLength={180}
          hint={`Déjalo vacío para usar el título del contenido (${title.length}/180 caracteres).`}
          onChange={(event) => setTitle(event.target.value)} />
        <label htmlFor="seo-description" className="grid gap-1">
          Descripción SEO
          <textarea id="seo-description" aria-describedby="seo-description-help" className="min-h-24 rounded-lg border p-2"
            maxLength={400} value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <p id="seo-description-help" className="text-sm">Déjala vacía para usar un extracto del contenido.</p>
        <button className="min-h-touch w-fit rounded-lg border px-3" disabled={state === "saving"}>Guardar SEO</button>
      </form>
      <Feedback state={state} message={message} />
      <section className="space-y-3" aria-labelledby="seo-preview-title">
        <h3 id="seo-preview-title" className="font-semibold">Simulación de resultado de búsqueda</h3>
        <div role="group" aria-label="Tamaño del resultado" className="flex flex-wrap gap-2">
          <button aria-pressed={!mobile} className="min-h-touch rounded-lg border px-3" type="button" onClick={() => setMobile(false)}>Escritorio</button>
          <button aria-pressed={mobile} className="min-h-touch rounded-lg border px-3" type="button" onClick={() => setMobile(true)}>Móvil</button>
        </div>
        <div className={`grid gap-1 rounded-lg border p-3 [overflow-wrap:anywhere] ${mobile ? "max-w-80" : "max-w-xl"}`}>
          {path && <p className="text-sm">{path}</p>}
          <p className="text-lg font-semibold text-cms-action">{displayTitle}</p>
          <p>{displayDescription}</p>
        </div>
        <p className="text-sm">Título: {displayTitle.length} caracteres · Descripción: {displayDescription.length} caracteres.</p>
      </section>
      <details className="rounded-lg border p-3">
        <summary className="min-h-touch cursor-pointer py-2 font-semibold">Revisión editorial SEO</summary>
        {data.review.length ? <ul className="divide-y">
          {data.review.map((finding, index) => <li className="space-y-1 py-2" key={index}>
            <p><strong>{finding.severity === "error" ? "Error" : finding.severity === "warning" ? "Advertencia" : "Sugerencia"}</strong> · {finding.location}</p>
            <p>{finding.action}</p>
            <a href={`#${finding.target}`} className="inline-flex min-h-touch items-center underline">Ir a {finding.location}</a>
          </li>)}
        </ul> : <p>La revisión editorial no encontró advertencias.</p>}
      </details>
      <LinkReview id={id} />
      {/* código nuevo edizon */}
      <AdvancedSeo id={id} path={path} seo={data.seo} lockVersion={effectiveVersion} canReadMedia={canReadMedia} onVersionChange={onVersionChange} />
    </section>
  );
}
