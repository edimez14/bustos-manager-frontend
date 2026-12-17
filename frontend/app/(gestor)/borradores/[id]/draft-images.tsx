"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ImagePicker, type ImageSelection } from "../../../../components/media/image-picker";

export type DraftImage = {
  id: string;
  effectiveAlt: string | null;
  decorative: boolean;
  media: { id: string; name: string };
};

export function DraftImages({ draftId, items, canWrite }: { draftId: string; items: DraftImage[]; canWrite: boolean }) {
  const router = useRouter();
  const [location, setLocation] = useState<string>();

  async function attach(selection: ImageSelection) {
    if (!location) return;
    const response = await fetch(`/api/admin/drafts/${draftId}/media/${location}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(selection),
    });
    if (!response.ok) throw new Error("No se pudo adjuntar la imagen");
    setLocation(undefined);
    router.refresh();
  }

  return (
    <section className="mt-8 grid gap-3" aria-labelledby="draft-images">
      <h2 id="draft-images" className="text-xl font-semibold">Imágenes del borrador</h2>
      {items.length > 0 && (
        <ul className="grid gap-2">
          {items.map(({ id, media, decorative, effectiveAlt }) => (
            <li key={id}>
              <a className="inline-flex min-h-touch items-center underline" href={`/api/admin/media/${media.id}/file`}>{media.name}</a>
              <p>{decorative ? "Decorativa" : effectiveAlt ?? "Sin descripción"}</p>
            </li>
          ))}
        </ul>
      )}
      {canWrite && (
        <button type="button" className="min-h-touch w-fit rounded border border-cms-border px-3"
          aria-expanded={!!location} aria-controls="draft-image-picker"
          onClick={() => setLocation(location ? undefined : `biblioteca:${crypto.randomUUID()}`)}>
          {location ? "Cerrar selector" : "Añadir imagen"}
        </button>
      )}
      {location && <div id="draft-image-picker"><ImagePicker onSave={attach} /></div>}
    </section>
  );
}
