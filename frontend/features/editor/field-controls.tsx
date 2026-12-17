// código nuevo edizon
"use client";

import { useId } from "react";
import { Image as ImageIcon, Plus, Trash2 } from "lucide-react";

export type FieldSchema = {
  type: "object" | "array" | "string" | "integer" | "number" | "boolean";
  properties?: Record<string, FieldSchema>;
  required?: string[];
  items?: FieldSchema;
  enum?: string[];
  maxLength?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  format?: string;
};

type Controls = {
  featuredImage?: boolean;
  defaultImagePreview?: string;
  canReadMedia: boolean;
  openImage: (path: string, change: (id: string) => void, trigger: HTMLButtonElement) => void;
  clearImage: (path: string) => void;
  removeItem: (path: string, index: number) => void;
};

const labels: Record<string, string> = {
  heading: "Título", eyebrow: "Antetítulo", intro: "Descripción / Bajada", content: "Contenido",
  caption: "Pie de imagen", imageId: "Imagen", posterId: "Imagen de portada", logoId: "Logotipo",
  links: "Botones", link: "Botón", label: "Texto del botón", href: "Destino (ej. /contacto o #consulta)", url: "Enlace",
  ids: "Referencias", items: "Elementos", title: "Título", text: "Texto", name: "Nombre",
  author: "Autor", role: "Cargo", quote: "Cita / Testimonio", question: "Pregunta", answer: "Respuesta",
  rating: "Valoración (1 a 5)",
  address: "Dirección", mapUrl: "Enlace al mapa", notice: "Aviso del formulario",
  submitLabel: "Texto del botón de envío", successHeading: "Título de confirmación",
  // código nuevo edizon
  minHeightPx: "Altura mínima (px)",
  taxonomyId: "Categoría", siteName: "Nombre del sitio",
  navigation: "Navegación", contact: "Canales de contacto", social: "Redes sociales", legalLinks: "Enlaces legales",
};

export function cleanFields(value: unknown, schema: FieldSchema): unknown {
  if (schema.type === "object") {
    const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
    return Object.fromEntries(Object.entries(schema.properties ?? {}).flatMap(([key, child]) => {
      const item = data[key];
      const required = schema.required?.includes(key);
      if (!required && (item === undefined || item === null || item === "")) return [];
      const cleaned = cleanFields(item, child);
      if (!required && (cleaned === undefined || cleaned === "")) return [];
      return [[key, cleaned]];
    }));
  }
  if (schema.type === "array") {
    return Array.isArray(value) && schema.items ? value.map((item) => cleanFields(item, schema.items!)) : [];
  }
  // código nuevo edizon
  if (schema.type === "boolean") {
    return typeof value === "boolean" ? value : undefined;
  }
  if (schema.type === "integer") {
    return typeof value === "number" && Number.isInteger(value) ? value : undefined;
  }
  if (schema.type === "number") {
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
  }
  return typeof value === "string" ? value.trim() : "";
}

export function ObjectFields({ schema, value, path = "", change, controls }: {
  schema: FieldSchema;
  value: unknown;
  path?: string;
  change: (value: unknown) => void;
  controls: Controls;
}) {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return (
    <div className="grid min-w-0 gap-3.5">
      {Object.entries(schema.properties ?? {}).map(([key, child]) => (
        <FieldControl key={key} field={key} schema={child} value={data[key]}
          path={path ? `${path}.${key}` : key} required={schema.required?.includes(key)}
          change={(next) => change({ ...data, [key]: next })} controls={controls} />
      ))}
    </div>
  );
}

function FieldControl({ field, schema, value, path, required, change, controls }: {
  field: string; schema: FieldSchema; value: unknown; path: string; required?: boolean;
  change: (value: unknown) => void; controls: Controls;
}) {
  const id = useId();
  const label = controls.featuredImage && path === "imageId" ? "Imagen destacada (portada)" : labels[field] ?? (field === "entry" ? "Elemento" : field);
  if (field === "imageId" || field === "posterId" || field === "logoId") {
    return (
      <fieldset className="grid min-w-0 gap-2.5 rounded-lg border border-cms-border bg-cms-surface-alt p-3">
        <legend className="px-1 text-xs font-semibold text-cms-text">{label}</legend>
        {value && controls.canReadMedia ? (
          <div className="overflow-hidden rounded-lg border border-cms-border bg-cms-surface">
            <img alt="" className="max-h-40 w-full object-contain" src={`/api/admin/media/${encodeURIComponent(String(value))}/file`} />
          </div>
        ) : controls.defaultImagePreview && path === "imageId" ? (
          // código nuevo edizon
          <div className="space-y-1.5 overflow-hidden rounded-lg border border-cms-border bg-cms-surface p-2">
            <img alt="Imagen actual de la portada" className="max-h-40 w-full rounded object-cover" src={controls.defaultImagePreview} />
            <p className="text-[11px] text-cms-muted">Imagen actual de la portada — haz clic abajo para cambiarla.</p>
          </div>
        ) : (
          <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-cms-border-strong bg-cms-surface text-xs text-cms-muted">
            Sin imagen asignada
          </div>
        )}
        {controls.canReadMedia && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={(event) => controls.openImage(path, change, event.currentTarget)}
              className="cms-btn-secondary flex-1 text-xs" aria-haspopup="dialog">
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{value ? "Cambiar o subir" : "Elegir o subir imagen"}</span>
            </button>
            {value && !required ? (
              <button type="button" className="cms-btn-secondary text-xs text-cms-error hover:bg-red-50" onClick={() => {
                controls.clearImage(path);
                change(undefined);
              }}>
                <Trash2 className="h-3.5 w-3.5" />
                <span>Quitar</span>
              </button>
            ) : null}
          </div>
        )}
      </fieldset>
    );
  }
  if (schema.type === "object") {
    return (
      <fieldset className="min-w-0 rounded-lg border border-cms-border bg-cms-surface-alt p-3">
        <legend className="px-1 text-xs font-semibold text-cms-text">{label}</legend>
        <ObjectFields schema={schema} value={value} path={path} change={change} controls={controls} />
      </fieldset>
    );
  }
  if (schema.type === "array" && schema.items) {
    const values = Array.isArray(value) ? value : [];
    const item = schema.items;
    return (
      <fieldset className="grid min-w-0 gap-2.5 rounded-lg border border-cms-border bg-cms-surface-alt p-3">
        <legend className="px-1 text-xs font-semibold text-cms-text">{label} ({values.length})</legend>
        {values.map((entry, index) => (
          <div className="grid gap-2 rounded-lg border border-cms-border bg-cms-surface p-3" key={index}>
            <div className="flex items-center justify-between gap-2 border-b border-cms-border pb-1.5">
              <span className="text-xs font-semibold text-cms-muted">
                {field === "links" ? `Botón ${index + 1}` : `Elemento ${index + 1}`}
              </span>
              <button type="button" className="inline-flex items-center gap-1 text-xs font-medium text-cms-error hover:underline" onClick={() => {
                controls.removeItem(path, index);
                change(values.filter((_, position) => position !== index));
              }}>
                <Trash2 className="h-3.5 w-3.5" />
                <span>Quitar</span>
              </button>
            </div>
            <FieldControl field="entry" schema={item} value={entry} path={`${path}.${index}`} required
              change={(next) => change(values.map((current, position) => position === index ? next : current))}
              controls={controls} />
          </div>
        ))}
        {values.length < (schema.maxItems ?? 12) && (
          <button type="button" className="cms-btn-secondary w-full text-xs"
            onClick={() => change([...values, item.type === "object" ? {} : ""])}>
            <Plus className="h-3.5 w-3.5" />
            <span>{field === "links" ? "Añadir botón" : "Añadir elemento"}</span>
          </button>
        )}
      </fieldset>
    );
  }
  const text = typeof value === "string" ? value : "";
  if (schema.type === "integer") {
    return (
      <label htmlFor={id} className="grid min-w-0 gap-1 text-xs font-medium text-cms-text">
        <span>{label}{required ? " *" : ""}</span>
        <input id={id} className="cms-input" type="number" step={1} required={required}
          min={schema.minimum} max={schema.maximum} value={Number.isInteger(value) ? String(value) : ""}
          onChange={event => change(event.target.value === "" ? undefined : event.target.valueAsNumber)} />
      </label>
    );
  }
  return (
    <label htmlFor={id} className="grid min-w-0 gap-1 text-xs font-medium text-cms-text">
      <span>{label}{required ? " *" : ""}</span>
      {(schema.maxLength ?? 0) > 280 && schema.format !== "editorial-link" ? (
        <textarea id={id} rows={3} required={required} maxLength={schema.maxLength} value={text}
          className="cms-input min-h-20 py-2 leading-relaxed" onChange={(event) => change(event.target.value)} />
      ) : (
        <input id={id} required={required} pattern={schema.pattern} maxLength={schema.maxLength} value={text}
          className="cms-input" onChange={(event) => change(event.target.value)} />
      )}
    </label>
  );
}
