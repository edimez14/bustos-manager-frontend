/*
Por qué te di este código: permite personalizar por completo el Encabezado (Header) global del sitio en escritorio y celulares: barra superior, logotipo, colores, menú con submenús desplegables, botón principal y menú móvil.
Qué lógica usé: administra un objeto HeaderConfig controlado y ofrece un botón de carga inicial con la estructura real del menú de Bustos Abogados para editar sobre él sin empezar en blanco.
Por qué este enfoque: da control absoluto sobre cada enlace, desplegable, destino y apariencia en celular desde un único formulario ordenado por bloques desplegables.
Qué hace paso a paso: muestra secciones para Barra superior, Logo y colores, Botón de acción, Menú y desplegables, y Encabezado en celulares, actualizando el estado padre en cada cambio.
*/
"use client";

import { ArrowDown, ArrowUp, Image as ImageIcon, Plus, Smartphone, Trash2 } from "lucide-react";
import { ICON_OPTIONS } from "../editor/section-builder-types";
import { type OpenMediaModalFn } from "../editor/section-elements-canva-inspector";

export type GlobalNavChild = {
  label: string;
  href: string;
  icon?: string;
  openInNewTab?: boolean;
};

export type GlobalNavItem = {
  label: string;
  href: string;
  icon?: string;
  openInNewTab?: boolean;
  children?: GlobalNavChild[];
};

export type HeaderConfig = {
  showTopbar?: boolean;
  topbarBg?: string;
  topbarText?: string;
  topbarLocationText?: string;
  topbarLocationHref?: string;
  topbarPhone?: string;
  topbarEmail?: string;
  showLanguageSwitch?: boolean;
  headerBg?: string;
  headerText?: string;
  accentColor?: string;
  logoId?: string | null;
  logoHeightPx?: number;
  logoAlt?: string;
  ctaVisible?: boolean;
  ctaLabel?: string;
  ctaHref?: string;
  ctaBg?: string;
  ctaColor?: string;
  items?: GlobalNavItem[];
  mobile?: {
    style?: "dropdown" | "drawer" | "fullscreen";
    showTopbar?: boolean;
    bgColor?: string;
    textColor?: string;
    menuLabel?: string;
    ctaVisible?: boolean;
    ctaLabel?: string;
    ctaHref?: string;
  };
};

export type PageRouteOption = { contentId?:string; title: string; path: string };

// código nuevo edizon
export const BUSTOS_DEFAULT_MENU: GlobalNavItem[] = [
  { label: "Inicio", href: "/" },
  { label: "Nosotros", href: "/firma" },
  {
    label: "Áreas de práctica",
    href: "/areas-de-practica",
    children: [
      { label: "Todas las áreas", href: "/areas-de-practica", icon: "briefcase" },
      { label: "Marcas y signos distintivos", href: "/areas-de-practica/marcas", icon: "award" },
      { label: "Patentes e invenciones", href: "/areas-de-practica/patentes", icon: "lightbulb" },
      { label: "Derechos de autor", href: "/areas-de-practica/derechos-de-autor", icon: "book-open" },
    ],
  },
  { label: "Equipo", href: "/firma#equipo" },
  {
    label: "Recursos",
    href: "/recursos",
    children: [
      { label: "AutorIA Blog", href: "/recursos", icon: "book-open" },
      { label: "Entrevistas y videos", href: "/#videos", icon: "video" },
    ],
  },
  { label: "Preguntas frecuentes", href: "/preguntas-frecuentes" },
];

// Qué hace: renderiza el editor completo de Encabezado (Header) para escritorio y móvil.
// Para qué: que el cliente pueda cambiar botones, menús desplegables, enlaces, colores, logo y menú móvil.
// Pasos: divide las opciones en 5 secciones claras y propaga cambios de HeaderConfig al espacio de trabajo global.
// Cómo cambiarla: agrega más campos a HeaderConfig y añade los controles dentro del fieldset correspondiente.
// código nuevo edizon
export function GlobalHeaderEditor({
  value,
  defaultMenu = BUSTOS_DEFAULT_MENU,
  canReadMedia,
  pageOptions,
  liveContact,
  liveLocations,
  openImagePicker,
  onChange,
}: {
  value: HeaderConfig;
  defaultMenu?: GlobalNavItem[];
  canReadMedia: boolean;
  pageOptions: PageRouteOption[];
  liveContact?: { label: string; href: string }[];
  liveLocations?: { label: string; address: string; href?: string }[];
  openImagePicker: OpenMediaModalFn;
  onChange: (next: HeaderConfig) => void;
}) {
  const items = value.items ?? [];
  const mobile = value.mobile ?? {};
  const patch = (partial: Partial<HeaderConfig>) => onChange({ ...value, ...partial });
  const patchMobile = (partial: NonNullable<HeaderConfig["mobile"]>) =>
    patch({ mobile: { ...mobile, ...partial } });
  const effectiveLocation = liveLocations?.map((l) => l.label).join(" · ") || "Bogotá · Fort Lauderdale";
  const effectivePhone = liveContact?.find((c) => c.href.startsWith("tel:"))?.label || "+57 310 523 4507";
  const effectiveEmail = liveContact?.find((c) => c.href.startsWith("mailto:"))?.label || "contacto@bustosabogados.com";

  return (
    <div className="grid gap-4 text-xs">
      {/* Barra superior */}
      <details className="rounded-xl border border-cms-border bg-cms-surface p-3.5" open>
        <summary className="min-h-touch cursor-pointer py-1 text-sm font-bold text-cms-text">
          1. Barra superior (Topbar)
        </summary>
        <div className="mt-3 grid gap-2.5">
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={value.showTopbar !== false}
              onChange={(e) => patch({ showTopbar: e.target.checked })}
            />
            <span>Mostrar barra superior con sedes, teléfono y correo</span>
          </label>
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={value.showLanguageSwitch !== false}
              onChange={(e) => patch({ showLanguageSwitch: e.target.checked })}
            />
            <span>Mostrar selector de idioma (ES / EN)</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 font-semibold">
              <span>Texto ubicaciones</span>
              <input
                type="text"
                placeholder={effectiveLocation}
                value={value.topbarLocationText ?? ""}
                onChange={(e) => patch({ topbarLocationText: e.target.value })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
              />
              {/* código nuevo edizon */}
              {!value.topbarLocationText && <span className="text-[11px] font-normal text-cms-muted">En vivo ahora: {effectiveLocation}</span>}
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Enlace ubicaciones</span>
              <input
                type="text"
                placeholder="/contacto#ubicaciones"
                value={value.topbarLocationHref ?? ""}
                onChange={(e) => patch({ topbarLocationHref: e.target.value })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Teléfono visible</span>
              <input
                type="text"
                placeholder={effectivePhone}
                value={value.topbarPhone ?? ""}
                onChange={(e) => patch({ topbarPhone: e.target.value })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
              />
              {!value.topbarPhone && <span className="text-[11px] font-normal text-cms-muted">En vivo ahora: {effectivePhone}</span>}
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Correo visible</span>
              <input
                type="email"
                placeholder={effectiveEmail}
                value={value.topbarEmail ?? ""}
                onChange={(e) => patch({ topbarEmail: e.target.value })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
              />
              {!value.topbarEmail && <span className="text-[11px] font-normal text-cms-muted">En vivo ahora: {effectiveEmail}</span>}
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Fondo barra superior</span>
              <input
                type="color"
                value={value.topbarBg || "#201915"}
                onChange={(e) => patch({ topbarBg: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Texto barra superior</span>
              <input
                type="color"
                value={value.topbarText || "#f5efe6"}
                onChange={(e) => patch({ topbarText: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
          </div>
        </div>
      </details>

      {/* Logo, colores y botón CTA */}
      <details className="rounded-xl border border-cms-border bg-cms-surface p-3.5" open>
        <summary className="min-h-touch cursor-pointer py-1 text-sm font-bold text-cms-text">
          2. Logotipo, colores y botón principal
        </summary>
        <div className="mt-3 grid gap-3">
          {value.logoId && canReadMedia && (
            <img
              src={`/api/admin/media/${encodeURIComponent(value.logoId)}/file`}
              alt={value.logoAlt || "Logo"}
              className="max-h-20 rounded-lg border border-cms-border bg-white p-2 object-contain"
            />
          )}
          {canReadMedia && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  openImagePicker(value.logoId ?? undefined, (sel) =>
                    patch({ logoId: sel.mediaId, ...(sel.alt ? { logoAlt: sel.alt } : {}) }),
                  )
                }
                className="cms-btn-secondary min-h-touch flex-1 text-xs"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{value.logoId ? "Cambiar logotipo" : "Subir o elegir logotipo"}</span>
              </button>
              {value.logoId && (
                <button
                  type="button"
                  onClick={() => patch({ logoId: null })}
                  className="cms-btn-secondary min-h-touch text-xs text-red-700"
                >
                  Usar logo original
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 font-semibold">
              <span>Alto del logo ({value.logoHeightPx ?? 48} px)</span>
              <input
                type="range"
                min={24}
                max={120}
                value={value.logoHeightPx ?? 48}
                onChange={(e) => patch({ logoHeightPx: Number(e.target.value) })}
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Fondo encabezado</span>
              <input
                type="color"
                value={value.headerBg || "#fbf7f0"}
                onChange={(e) => patch({ headerBg: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Color texto enlaces</span>
              <input
                type="color"
                value={value.headerText || "#201915"}
                onChange={(e) => patch({ headerText: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Color acento</span>
              <input
                type="color"
                value={value.accentColor || "#690e13"}
                onChange={(e) => patch({ accentColor: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
          </div>

          <div className="grid gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
            <label className="flex min-h-touch items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={value.ctaVisible !== false}
                onChange={(e) => patch({ ctaVisible: e.target.checked })}
              />
              <span>Mostrar botón destacado derecho (CTA)</span>
            </label>
            {value.ctaVisible !== false && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Texto (ej. Hablemos)"
                  value={value.ctaLabel ?? ""}
                  onChange={(e) => patch({ ctaLabel: e.target.value })}
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                />
                <input
                  type="text"
                  placeholder="Destino (ej. /contacto)"
                  value={value.ctaHref ?? ""}
                  onChange={(e) => patch({ ctaHref: e.target.value })}
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                />
                <label className="grid gap-1">
                  <span>Fondo botón</span>
                  <input
                    type="color"
                    value={value.ctaBg || "#690e13"}
                    onChange={(e) => patch({ ctaBg: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
                <label className="grid gap-1">
                  <span>Texto botón</span>
                  <input
                    type="color"
                    value={value.ctaColor || "#ffffff"}
                    onChange={(e) => patch({ ctaColor: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </details>

      {/* Menú principal y desplegables */}
      <details className="rounded-xl border border-cms-border bg-cms-surface p-3.5" open>
        <summary className="min-h-touch cursor-pointer py-1 text-sm font-bold text-cms-text">
          3. Botones del menú y desplegables ({items.length || "Original"})
        </summary>
        <div className="mt-3 grid gap-3">
          <div className="flex flex-wrap gap-2">
            {!items.length && (
              <button
                type="button"
                onClick={() => patch({ items: defaultMenu })}
                className="cms-btn-secondary min-h-touch flex-1 text-xs"
              >
                Cargar menú actual para editarlo
              </button>
            )}
            <button
              type="button"
              onClick={() => patch({ items: [...items, { label: "Nuevo enlace", href: "/" }] })}
              className="cms-btn-secondary min-h-touch text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Agregar botón</span>
            </button>
          </div>

          {items.map((item, idx) => (
            <div key={idx} className="grid gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-cms-action">#{idx + 1}</span>
                <input
                  type="text"
                  placeholder="Texto del botón"
                  value={item.label}
                  onChange={(e) =>
                    patch({ items: items.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)) })
                  }
                  className="min-h-touch flex-1 rounded border border-cms-border bg-white px-2 py-1 font-semibold"
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => {
                    const next = [...items];
                    [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                    patch({ items: next });
                  }}
                  className="grid h-9 w-9 place-items-center rounded border border-cms-border bg-white disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => {
                    const next = [...items];
                    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                    patch({ items: next });
                  }}
                  className="grid h-9 w-9 place-items-center rounded border border-cms-border bg-white disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => patch({ items: items.filter((_, i) => i !== idx) })}
                  className="grid h-9 w-9 place-items-center rounded border border-cms-border bg-white text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Destino (ej. /firma o https://...)"
                  value={item.href}
                  onChange={(e) =>
                    patch({ items: items.map((row, i) => (i === idx ? { ...row, href: e.target.value } : row)) })
                  }
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                />
                {pageOptions.length > 0 && (
                  <select
                    value=""
                    aria-label="Elegir página existente"
                    onChange={(e) => {
                      if (!e.target.value) return;
                      patch({ items: items.map((row, i) => (i === idx ? { ...row, href: e.target.value } : row)) });
                    }}
                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                  >
                    <option value="">Elegir página del sitio…</option>
                    {pageOptions.map((opt) => (
                      <option key={opt.path} value={opt.path}>
                        {opt.title} ({opt.path})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={item.icon ?? ""}
                  onChange={(e) =>
                    patch({
                      items: items.map((row, i) => (i === idx ? { ...row, icon: e.target.value || undefined } : row)),
                    })
                  }
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value || "none"} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <label className="flex min-h-touch items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(item.openInNewTab)}
                    onChange={(e) =>
                      patch({
                        items: items.map((row, i) => (i === idx ? { ...row, openInNewTab: e.target.checked } : row)),
                      })
                    }
                  />
                  <span>Nueva pestaña</span>
                </label>
              </div>

              {/* Submenú desplegable */}
              <div className="mt-1 grid gap-1.5 rounded-lg border border-cms-border bg-white p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-cms-muted">
                    Desplegable ({item.children?.length ?? 0} opciones)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        items: items.map((row, i) =>
                          i === idx
                            ? { ...row, children: [...(row.children ?? []), { label: "Subenlace", href: "/" }] }
                            : row,
                        ),
                      })
                    }
                    className="text-[11px] font-bold text-cms-action hover:underline"
                  >
                    + Agregar opción al desplegable
                  </button>
                </div>

                {(item.children ?? []).map((sub, subIdx) => (
                  <div key={subIdx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                    <input
                      type="text"
                      placeholder="Etiqueta"
                      value={sub.label}
                      onChange={(e) =>
                        patch({
                          items: items.map((row, i) =>
                            i === idx
                              ? {
                                  ...row,
                                  children: (row.children ?? []).map((c, ci) =>
                                    ci === subIdx ? { ...c, label: e.target.value } : c,
                                  ),
                                }
                              : row,
                          ),
                        })
                      }
                      className="min-h-touch rounded border border-cms-border px-2 py-1"
                    />
                    <input
                      type="text"
                      placeholder="/ruta"
                      value={sub.href}
                      onChange={(e) =>
                        patch({
                          items: items.map((row, i) =>
                            i === idx
                              ? {
                                  ...row,
                                  children: (row.children ?? []).map((c, ci) =>
                                    ci === subIdx ? { ...c, href: e.target.value } : c,
                                  ),
                                }
                              : row,
                          ),
                        })
                      }
                      className="min-h-touch rounded border border-cms-border px-2 py-1"
                    />
                    <button
                      type="button"
                      aria-label="Quitar subenlace"
                      onClick={() =>
                        patch({
                          items: items.map((row, i) =>
                            i === idx
                              ? { ...row, children: (row.children ?? []).filter((_, ci) => ci !== subIdx) }
                              : row,
                          ),
                        })
                      }
                      className="grid h-10 w-10 place-items-center rounded border border-cms-border text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </details>

      {/* Encabezado en celulares */}
      <details className="rounded-xl border border-cms-border bg-cms-surface p-3.5" open>
        <summary className="flex min-h-touch cursor-pointer items-center gap-2 py-1 text-sm font-bold text-cms-text">
          <Smartphone className="h-4 w-4 text-cms-action" />
          <span>4. Cómo se ve el Header en celulares</span>
        </summary>
        <div className="mt-3 grid gap-2.5">
          <label className="grid gap-1 font-semibold">
            <span>Estilo de apertura del menú móvil</span>
            <select
              value={mobile.style ?? "dropdown"}
              onChange={(e) =>
                patchMobile({ style: e.target.value as "dropdown" | "drawer" | "fullscreen" })
              }
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
            >
              <option value="dropdown">Desplegable debajo del header (Clásico)</option>
              <option value="drawer">Panel lateral deslizante (Drawer)</option>
              <option value="fullscreen">Pantalla completa centrada</option>
            </select>
          </label>
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={mobile.showTopbar !== false}
              onChange={(e) => patchMobile({ showTopbar: e.target.checked })}
            />
            <span>Mostrar barra superior en celular</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 font-semibold">
              <span>Fondo menú móvil</span>
              <input
                type="color"
                value={mobile.bgColor || "#ffffff"}
                onChange={(e) => patchMobile({ bgColor: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Texto menú móvil</span>
              <input
                type="color"
                value={mobile.textColor || "#201915"}
                onChange={(e) => patchMobile({ textColor: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
            <input
              type="text"
              placeholder="Texto botón CTA móvil"
              value={mobile.ctaLabel ?? ""}
              onChange={(e) => patchMobile({ ctaLabel: e.target.value })}
              className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
            />
            <input
              type="text"
              placeholder="Enlace CTA móvil (/contacto)"
              value={mobile.ctaHref ?? ""}
              onChange={(e) => patchMobile({ ctaHref: e.target.value })}
              className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
            />
          </div>
        </div>
      </details>
    </div>
  );
}
