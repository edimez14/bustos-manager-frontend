"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";
import { ImagePicker } from "../../components/media/image-picker";

export type AdvancedSeoData = {
  canonical?: string;
  indexable?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  imageId?: string;
};

// código nuevo edizon
export function AdvancedSeo({ id, path, seo, lockVersion, canReadMedia, onVersionChange }: {
  id: string; path?: string; seo: AdvancedSeoData; lockVersion: number; canReadMedia: boolean;
  onVersionChange?: (lockVersion: number) => void;
}) {
  const router = useRouter();
  const [image, setImage] = useState<{ id: string; alt: string } | null>();
  const [picker, setPicker] = useState(false);
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const displayedImage = image === undefined ? seo.imageId : image?.id;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setState("saving");
    setMessage("Guardando opciones avanzadas…");
    try {
      const response = await fetch(`/api/admin/drafts/${encodeURIComponent(id)}/seo/advanced`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, indexable: fields.indexable === "on", image, lockVersion }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status < 500 && typeof result?.message === "string" ? result.message : "No se pudieron guardar los ajustes.");
      // código nuevo edizon
      if (typeof result?.lockVersion === "number") onVersionChange?.(result.lockVersion);
      setState("saved");
      setMessage("Opciones avanzadas guardadas en el borrador.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudieron guardar los ajustes.");
      router.refresh();
    }
  }

  return <details className="mt-5 space-y-3 rounded-lg border p-3">
    <summary className="min-h-touch cursor-pointer py-2 font-semibold">Opciones SEO avanzadas</summary>
    {canReadMedia && <div className="space-y-2">
      <p>Imagen para compartir</p>
      {displayedImage && <img src={`/api/admin/media/${encodeURIComponent(displayedImage)}/file`} alt="Imagen para compartir" className="max-h-28 object-contain" />}
      <button type="button" className="min-h-touch rounded-lg border px-3" aria-expanded={picker} onClick={() => setPicker(!picker)}>
        {picker ? "Cerrar biblioteca" : "Elegir imagen para compartir"}
      </button>
      {displayedImage && <button type="button" className="min-h-touch px-3 underline" onClick={() => setImage(null)}>Quitar imagen</button>}
      {picker && <ImagePicker onSave={async ({ mediaId, alt }) => {
        setImage({ id: mediaId, alt: alt ?? "" });
        setPicker(false);
      }} />}
    </div>}
    <form onSubmit={save} className="grid max-w-lg gap-3">
      <Field id="seo-canonical" name="canonical" label="URL canónica" type="url" maxLength={1800} defaultValue={seo.canonical}
        hint={path ? `En blanco usa la ruta pública ${path}.` : "En blanco usa la ruta que se publique."} />
      <label className="flex min-h-touch items-center gap-2">
        <input type="checkbox" name="indexable" defaultChecked={seo.indexable !== false} /> Permitir la indexación
      </label>
      <Field id="seo-og-title" name="ogTitle" label="Título al compartir" maxLength={180} defaultValue={seo.ogTitle} />
      <label className="grid gap-1">Descripción al compartir
        <textarea name="ogDescription" maxLength={400} defaultValue={seo.ogDescription} className="min-h-24 rounded-lg border p-2" />
      </label>
      <button className="min-h-touch w-fit rounded-lg border px-3" disabled={state === "saving"}>Guardar opciones avanzadas</button>
    </form>
    <Feedback state={state} message={message} />
  </details>;
}
