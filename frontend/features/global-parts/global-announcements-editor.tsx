/*
Por qué te di este código: permite crear, activar, diseñar y ubicar anuncios o banners globales en cualquier página elegida del sitio web, con imagen, texto y botón de enlace.
Qué lógica usé: gestiona el arreglo SiteAnnouncement[] con selector de colocación (barra superior, después del Hero, antes del Footer, flotante o modal) y selector de páginas reales obtenidas del catálogo del CMS.
Por qué este enfoque: ofrece flexibilidad total para campañas o avisos importantes sin editar manualmente cada página individual.
Qué hace paso a paso: lista los anuncios existentes, permite crear o eliminar anuncios y muestra los controles de contenido, imagen, colores, tamaño, ubicación y páginas destino.
*/
"use client";

import { Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { type OpenMediaModalFn } from "../editor/section-elements-canva-inspector";
import { type PageRouteOption } from "./global-header-editor";

export type SiteAnnouncement = {
  id: string;
  enabled: boolean;
  title: string;
  message?: string;
  imageId?: string | null;
  imageAlt?: string;
  imagePosition?: "left" | "top" | "background";
  placement: "top-bar" | "after-hero" | "before-footer" | "floating-bottom" | "modal";
  scope: "all" | "home" | "selected";
  pages?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  openInNewTab?: boolean;
  bgColor?: string;
  textColor?: string;
  buttonBg?: string;
  buttonColor?: string;
  dismissible?: boolean;
  size?: "compact" | "normal" | "large";
};

// Qué hace: renderiza el constructor completo de anuncios para las páginas del sitio.
// Para qué: que el usuario pueda crear anuncios con imagen y enlace y decidir exactamente en qué zona y páginas aparecen.
// Pasos: añade anuncios nuevos, despliega sus campos de contenido/estilo y ofrece checkboxes de las páginas publicadas del sitio.
// Cómo cambiarla: agrega nuevas ubicaciones en el selector placement si creas más zonas en el layout de la landing.
export function GlobalAnnouncementsEditor({
  value,
  canReadMedia,
  pageOptions,
  openImagePicker,
  onChange,
}: {
  value: SiteAnnouncement[];
  canReadMedia: boolean;
  pageOptions: PageRouteOption[];
  openImagePicker: OpenMediaModalFn;
  onChange: (next: SiteAnnouncement[]) => void;
}) {
  function addAnnouncement(preset: Partial<SiteAnnouncement> = {}) {
    const created: SiteAnnouncement = {
      id: `ann-${Date.now().toString(36)}`,
      enabled: true,
      title: "Nuevo anuncio destacado",
      message: "Describe aquí tu novedad, evento o servicio especial.",
      placement: "after-hero",
      scope: "all",
      ctaLabel: "Conocer más",
      ctaHref: "/contacto",
      bgColor: "#690e13",
      textColor: "#ffffff",
      buttonBg: "#c99354",
      buttonColor: "#1e130b",
      dismissible: true,
      size: "normal",
      ...preset,
    };
    onChange([...value, created]);
  }

  function update(index: number, patch: Partial<SiteAnnouncement>) {
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function togglePage(index: number, path: string) {
    const current = value[index]?.pages ?? [];
    const next = current.includes(path)
      ? current.filter((p) => p !== path)
      : [...current, path];
    update(index, { pages: next });
  }

  return (
    <div className="grid gap-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-3">
        <p className="text-xs text-cms-muted">
          Crea anuncios promocionales o informativos y elige exactamente dónde mostrarlos.
        </p>
        <div className="grid w-full gap-2">
          <strong>Plantillas de anuncios</strong>
          {([{title:"Agenda tu consulta",placement:"top-bar",message:"Reserva una reunión con el equipo.",ctaLabel:"Agendar"},
             {title:"Nuevo artículo",placement:"before-footer",message:"Consulta las novedades de AutorIA.",ctaHref:"/recursos",bgColor:"#102b59"},
             {title:"Horario especial",placement:"modal",message:"Consulta nuestros horarios de atención."}] as const).map(item=>
            <button key={item.title} className="rounded-lg p-3 text-left text-white" style={{background:"bgColor" in item ? item.bgColor : "#690e13"}} type="button" onClick={()=>addAnnouncement(item)}>{item.title} +</button>)}
        </div>
        <button type="button" onClick={()=>addAnnouncement()} className="cms-btn-primary min-h-touch text-xs">
          <Plus className="h-4 w-4" />
          <span>Crear anuncio</span>
        </button>
      </div>

      {!value.length ? (
        <div className="rounded-xl border border-dashed border-cms-border-strong p-6 text-center text-xs text-cms-muted">
          No hay anuncios creados todavía. Haz clic en “Crear anuncio” para añadir uno.
        </div>
      ) : (
        value.map((ann, idx) => (
          <details key={ann.id} open={idx === 0} className="rounded-xl border border-cms-border bg-cms-surface p-3.5">
            <summary className="flex min-h-touch cursor-pointer items-center justify-between gap-2 font-bold">
              <span className="flex items-center gap-2 truncate">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    ann.enabled ? "bg-emerald-100 text-emerald-900" : "bg-neutral-200 text-neutral-700"
                  }`}
                >
                  {ann.enabled ? "Activo" : "Pausado"}
                </span>
                <span className="truncate">{ann.title}</span>
              </span>
              <button
                type="button"
                aria-label={`Eliminar anuncio ${ann.title}`}
                onClick={(e) => {
                  e.preventDefault();
                  onChange(value.filter((_, i) => i !== idx));
                }}
                className="grid h-9 w-9 place-items-center rounded border border-cms-border text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </summary>

            <div className="mt-3 grid gap-3">
              <div className="flex flex-wrap gap-4">
                <label className="flex min-h-touch items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={ann.enabled}
                    onChange={(e) => update(idx, { enabled: e.target.checked })}
                  />
                  <span>Anuncio visible</span>
                </label>
                <label className="flex min-h-touch items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={ann.dismissible !== false}
                    onChange={(e) => update(idx, { dismissible: e.target.checked })}
                  />
                  <span>Visitante puede cerrarlo (X)</span>
                </label>
              </div>

              <label className="grid gap-1 font-semibold">
                <span>Título del anuncio *</span>
                <input
                  type="text"
                  data-part-field={`${ann.id}:title`} value={ann.title}
                  onChange={(e) => update(idx, { title: e.target.value })}
                  className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5 font-semibold"
                />
              </label>

              <label className="grid gap-1 font-semibold">
                <span>Mensaje o descripción</span>
                <textarea
                  rows={2}
                  data-part-field={`${ann.id}:message`} value={ann.message ?? ""}
                  onChange={(e) => update(idx, { message: e.target.value })}
                  className="rounded-lg border border-cms-border bg-white px-2.5 py-2"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 font-semibold">
                  <span>Dónde se muestra (Ubicación)</span>
                  <select
                    value={ann.placement}
                    onChange={(e) => update(idx, { placement: e.target.value as SiteAnnouncement["placement"] })}
                    className="min-h-touch rounded-lg border border-cms-border bg-white px-2 py-1"
                  >
                    <option value="top-bar">Barra superior (arriba del menú)</option>
                    <option value="after-hero">Después de la portada (Hero)</option>
                    <option value="before-footer">Antes del pie de página</option>
                    <option value="floating-bottom">Flotante en esquina inferior</option>
                    <option value="modal">Ventana emergente (Modal)</option>
                  </select>
                </label>

                <label className="grid gap-1 font-semibold">
                  <span>Tamaño del anuncio</span>
                  <select
                    value={ann.size ?? "normal"}
                    onChange={(e) => update(idx, { size: e.target.value as "compact" | "normal" | "large" })}
                    className="min-h-touch rounded-lg border border-cms-border bg-white px-2 py-1"
                  >
                    <option value="compact">Compacto</option>
                    <option value="normal">Normal</option>
                    <option value="large">Grande / Destacado</option>
                  </select>
                </label>
              </div>

              <div className="grid gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
                <label className="grid gap-1 font-semibold">
                  <span>En qué páginas mostrarlo</span>
                  <select
                    value={ann.scope}
                    onChange={(e) => update(idx, { scope: e.target.value as SiteAnnouncement["scope"] })}
                    className="min-h-touch rounded-lg border border-cms-border bg-white px-2 py-1"
                  >
                    <option value="all">En todas las páginas del sitio</option>
                    <option value="home">Solo en la página de Inicio</option>
                    <option value="selected">Elegir páginas específicas…</option>
                  </select>
                </label>

                {ann.scope === "selected" && (
                  <div className="grid max-h-40 gap-1 overflow-y-auto rounded border border-cms-border bg-white p-2">
                    {pageOptions.length ? (
                      pageOptions.map((opt) => (
                        <label key={opt.path} className="flex min-h-touch items-center gap-2">
                          <input
                            type="checkbox"
                            checked={(ann.pages ?? []).includes(opt.path)}
                            onChange={() => togglePage(idx, opt.path)}
                          />
                          <span className="truncate font-medium">{opt.title}</span>
                          <span className="text-[11px] text-cms-muted">{opt.path}</span>
                        </label>
                      ))
                    ) : (
                      <span className="text-cms-muted">No hay páginas publicadas con ruta todavía.</span>
                    )}
                  </div>
                )}
              </div>

              {/* Imagen del anuncio */}
              {canReadMedia && (
                <div className="grid gap-2 rounded-lg border border-cms-border p-2.5">
                  <span className="font-bold text-cms-text">Imagen del anuncio</span>
                  {ann.imageId && (
                    <img
                      src={`/api/admin/media/${encodeURIComponent(ann.imageId)}/file`}
                      alt={ann.imageAlt || ann.title}
                      className="max-h-28 w-full rounded object-cover"
                    />
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openImagePicker(ann.imageId ?? undefined, (sel) =>
                          update(idx, { imageId: sel.mediaId, ...(sel.alt ? { imageAlt: sel.alt } : {}) }),
                        )
                      }
                      className="cms-btn-secondary min-h-touch flex-1 text-xs"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>{ann.imageId ? "Cambiar imagen" : "Elegir o subir imagen"}</span>
                    </button>
                    {ann.imageId && (
                      <button
                        type="button"
                        onClick={() => update(idx, { imageId: null })}
                        className="cms-btn-secondary min-h-touch text-xs text-red-700"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                  {ann.imageId && (
                    <select
                      value={ann.imagePosition ?? "left"}
                      onChange={(e) =>
                        update(idx, { imagePosition: e.target.value as "left" | "top" | "background" })
                      }
                      className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                    >
                      <option value="left">Miniatura a la izquierda</option>
                      <option value="top">Imagen arriba (banner visual)</option>
                      <option value="background">Como fondo completo del anuncio</option>
                    </select>
                  )}
                </div>
              )}

              {/* Enlace y colores */}
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Texto del botón (ej. Ver más)"
                  data-part-field={`${ann.id}:ctaLabel`} value={ann.ctaLabel ?? ""}
                  onChange={(e) => update(idx, { ctaLabel: e.target.value })}
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                />
                <input
                  type="text"
                  placeholder="Enlace (/contacto o https://...)"
                  value={ann.ctaHref ?? ""}
                  onChange={(e) => update(idx, { ctaHref: e.target.value })}
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                <label className="grid gap-1">
                  <span>Fondo</span>
                  <input
                    type="color"
                    value={ann.bgColor || "#690e13"}
                    onChange={(e) => update(idx, { bgColor: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
                <label className="grid gap-1">
                  <span>Texto</span>
                  <input
                    type="color"
                    value={ann.textColor || "#ffffff"}
                    onChange={(e) => update(idx, { textColor: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
                <label className="grid gap-1">
                  <span>Botón</span>
                  <input
                    type="color"
                    value={ann.buttonBg || "#c99354"}
                    onChange={(e) => update(idx, { buttonBg: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
                <label className="grid gap-1">
                  <span>Texto btn</span>
                  <input
                    type="color"
                    value={ann.buttonColor || "#1e130b"}
                    onChange={(e) => update(idx, { buttonColor: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
              </div>
            </div>
          </details>
        ))
      )}
    </div>
  );
}
