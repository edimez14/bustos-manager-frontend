"use client";

import { useState } from "react";
import { Field } from "../../components/forms/field";
import { ImagePicker } from "../../components/media/image-picker";

export type BrandDraft = { palette: "marino" | "grafito"; logoId: string | null; alt: string };
const fallback: BrandDraft = { palette: "marino", logoId: null, alt: "" };

export function BrandFields({ value = fallback, onChange, disabled }: {
  value?: BrandDraft;
  onChange: (brand: BrandDraft) => void;
  disabled: boolean;
}) {
  const [picking, setPicking] = useState(false);
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 rounded-lg border p-3">
      <legend className="px-1 font-semibold">Identidad visual</legend>
      <label className="grid gap-1">
        Paleta del sitio
        <select className="min-h-touch rounded-lg border px-3" value={value.palette}
          onChange={(event) => onChange({ ...value, palette: event.target.value as BrandDraft["palette"] })}>
          <option value="marino">Azul marino</option>
          <option value="grafito">Grafito</option>
        </select>
      </label>
      {value.logoId && <>
        {/* Existing private delivery route covers the selected logo. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/admin/media/${encodeURIComponent(value.logoId)}/file`} alt={value.alt} className="max-h-24 max-w-full object-contain" />
        <Field id="brand-logo-alt" label="Texto alternativo del logo" value={value.alt} required maxLength={250}
          onChange={(event) => onChange({ ...value, alt: event.target.value })} />
        <button type="button" className="min-h-touch rounded-lg border px-3"
          onClick={() => onChange({ ...value, logoId: null, alt: "" })}>Quitar logo</button>
      </>}
      <button type="button" className="min-h-touch rounded-lg border px-3"
        aria-expanded={picking} onClick={() => setPicking(!picking)}>{picking ? "Cerrar biblioteca" : "Elegir logo de la biblioteca"}</button>
      {picking && <ImagePicker onSave={async ({ mediaId, alt }) => {
        onChange({ ...value, logoId: mediaId, alt: alt ?? "" });
        setPicking(false);
      }} />}
    </fieldset>
  );
}
