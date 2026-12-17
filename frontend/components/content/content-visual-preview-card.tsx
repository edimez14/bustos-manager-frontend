import Link from "next/link";
import type { ReactNode } from "react";
import { Globe, Pencil } from "lucide-react";
// código nuevo edizon
import { LazyPreviewFrame } from "./lazy-preview-frame";

type ContentVisualPreviewCardProps = {
  title: string;
  snippet?: string;
  draftId: string;
  previewPath?: string;
  previewImageId?: string;
  published: boolean;
  siteOrigin?: string;
  badgeText: string;
  badgeClass?: string;
  // código nuevo edizon
  metaLabel?: string;
  locale: string;
  dateIso: string;
  dateLabel: string;
  editHref: string;
  editLabel: string;
  deleteSlot?: ReactNode;
};

// Qué hace: renderiza una tarjeta de contenido con miniatura visual, resumen y botones de edición y borrado.
// Para qué: que el administrador identifique al instante el diseño o contenido real de cada página o artículo.
// Pasos: decide entre miniatura en vivo, imagen o tarjeta de texto, luego pinta metadatos, título, extracto y acciones.
// Cómo cambiarla: ajusta la relación de aspecto, escala del iframe o los estilos de insignia en las clases Tailwind.
export function ContentVisualPreviewCard({
  title,
  snippet,
  draftId,
  previewPath,
  previewImageId,
  published,
  siteOrigin,
  badgeText,
  badgeClass,
  // código nuevo edizon
  metaLabel,
  locale,
  dateIso,
  dateLabel,
  editHref,
  editLabel,
  deleteSlot,
}: ContentVisualPreviewCardProps) {

  const displayTitle = title || "Borrador sin título";

  return (
    <li className="cms-card flex flex-col overflow-hidden transition hover:border-cms-action/60">
      <Link
        href={editHref}
        aria-label={`${editLabel}: ${displayTitle}`}
        className="group relative block aspect-[16/10] w-full overflow-hidden border-b border-cms-border bg-cms-surface-alt"
      >
        {siteOrigin && (!published || previewPath) ? (
          <LazyPreviewFrame
            key={dateIso}
            origin={siteOrigin}
            draftId={published ? undefined : draftId}
            path={previewPath}
            title={`Vista previa de ${displayTitle}`}
          />
        ) : previewImageId ? (
          <img
            src={`/api/admin/media/${encodeURIComponent(previewImageId)}/file`}
            alt={displayTitle}
            loading="lazy"
            className="h-full w-full bg-white object-contain p-2 transition duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between pb-9 bg-gradient-to-br from-white via-[#faf6ef] to-[#f1e7da] p-4">
            <div className="h-1.5 w-14 rounded-full bg-cms-action" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="line-clamp-2 font-serif text-base font-bold leading-snug text-cms-text">
                {displayTitle}
              </p>
              <p className="line-clamp-3 text-xs leading-relaxed text-cms-muted">
                {snippet || "Contenido en borrador listo para editar o agregar secciones."}
              </p>
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-cms-action">
              Vista previa de borrador
            </span>
          </div>
        )}

        {previewPath && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white shadow-xs">
            <Globe className="h-3 w-3" aria-hidden="true" />
            <span className="max-w-[200px] truncate">{previewPath}</span>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                badgeClass ??
                "rounded-md bg-cms-surface-alt px-2 py-0.5 text-[11px] font-semibold text-cms-action ring-1 ring-cms-border"
              }
            >
              {badgeText}
            </span>
            <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-bold uppercase text-neutral-700">
              {locale}
            </span>
            {metaLabel && (
              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200/80">
                {metaLabel}
              </span>
            )}
            <span className="text-xs text-cms-muted">
              <time dateTime={dateIso}>{dateLabel}</time>
            </span>
          </div>

          <Link
            href={editHref}
            className="block truncate text-sm font-bold text-cms-text hover:text-cms-action"
          >
            {displayTitle}
          </Link>

          {snippet && (
            <p className="line-clamp-2 text-xs leading-relaxed text-cms-muted">
              {snippet}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {/* código nuevo edizon */}
          <Link href={editHref} className="cms-btn-secondary min-h-11 flex-1 text-xs">
            <Pencil className="h-3.5 w-3.5" />
            <span>{editLabel}</span>
          </Link>
          {deleteSlot}
        </div>
      </div>
    </li>
  );
}
