/*
Por qué te di este código: permite editar completamente el Pie de página (Footer) global del sitio: colores, marca, descripción, redes sociales, columnas reordenables con enlaces, datos de contacto/sedes y barra inferior legal.
Qué lógica usé: gestiona FooterConfig junto con contactDetails de SITE_SETTINGS y ofrece un botón para precargar las columnas reales actuales de Bustos Abogados.
Por qué este enfoque: da control visual completo para reordenar columnas, cambiar cualquier texto o enlace y personalizar colores sin alterar el footer original hasta que el usuario guarde cambios.
Qué hace paso a paso: renderiza 4 secciones desplegables (Colores y marca, Columnas de enlaces, Contacto y sedes, Barra inferior) y emite las actualizaciones hacia el estudio global.
*/
"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

export type FooterColumn = {
  id: string;
  title: string;
  links: { label: string; href: string; openInNewTab?: boolean }[];
};

export type FooterConfig = {
  bgColor?: string;
  textColor?: string;
  accentColor?: string;
  brandTitle?: string;
  brandAccent?: string;
  brandDescription?: string;
  showSocials?: boolean;
  socials?: { label: string; href: string }[];
  columns?: FooterColumn[];
  showContactColumn?: boolean;
  contactTitle?: string;
  showOffices?: boolean;
  contacts?: { label: string; href: string }[];
  offices?: { label: string; address: string; href?: string }[];
  disclaimer?: string;
  privacyLabel?: string;
  privacyHref?: string;
  showBackToTop?: boolean;
  backToTopLabel?: string;
};

const BUSTOS_DEFAULT_COLUMNS: FooterColumn[] = [
  {
    id: "col-explore",
    title: "Explore",
    links: [
      { label: "La firma y el equipo", href: "/firma" },
      { label: "Recursos", href: "/recursos" },
      { label: "Videos", href: "/#videos" },
      { label: "Preguntas frecuentes", href: "/preguntas-frecuentes" },
      { label: "Contacto", href: "/contacto" },
    ],
  },
  {
    id: "col-practices",
    title: "Áreas de práctica",
    links: [
      { label: "Marcas y signos distintivos", href: "/areas-de-practica/marcas" },
      { label: "Patentes e invenciones", href: "/areas-de-practica/patentes" },
      { label: "Derechos de autor", href: "/areas-de-practica/derechos-de-autor" },
      { label: "Litigio y oposiciones", href: "/areas-de-practica/litigio" },
    ],
  },
];

// Qué hace: renderiza el editor completo del Pie de página (Footer) para el idioma seleccionado.
// Para qué: personalizar columnas, orden, enlaces, redes, sedes, textos legales y paleta del footer.
// Pasos: agrupa los ajustes en secciones ordenadas y permite mover columnas y enlaces arriba/abajo.
// Cómo cambiarla: agrega más controles si incorporas formularios de newsletter o sellos en el footer.
export function GlobalFooterEditor({
  value,
  defaults,
  onChange,
}: {
  value: FooterConfig;
  defaults?: FooterColumn[];
  onChange: (next: FooterConfig) => void;
}) {
  const columns = value.columns?.length ? value.columns : defaults ?? [];
  const socials = value.socials ?? [];
  const patch = (partial: Partial<FooterConfig>) => onChange({ ...value, ...partial });

  return (
    <div className="grid gap-4 text-xs">
      <details className="rounded-xl border border-cms-border bg-cms-surface p-3.5" open>
        <summary className="min-h-touch cursor-pointer py-1 text-sm font-bold text-cms-text">
          1. Colores, marca y redes sociales
        </summary>
        <div className="mt-3 grid gap-2.5">
          <div className="grid grid-cols-3 gap-2">
            <label className="grid gap-1 font-semibold">
              <span>Fondo footer</span>
              <input
                type="color"
                value={value.bgColor || "#181412"}
                onChange={(e) => patch({ bgColor: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Texto footer</span>
              <input
                type="color"
                value={value.textColor || "#f3ede3"}
                onChange={(e) => patch({ textColor: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Color acento</span>
              <input
                type="color"
                value={value.accentColor || "#c99354"}
                onChange={(e) => patch({ accentColor: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Marca (ej. Bustos)"
              data-part-field="brandTitle" value={value.brandTitle ?? ""}
              onChange={(e) => patch({ brandTitle: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5 font-semibold"
            />
            <input
              type="text"
              placeholder="Subtítulo marca (ej. Abogados)"
              data-part-field="brandAccent" value={value.brandAccent ?? ""}
              onChange={(e) => patch({ brandAccent: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Descripción corta de la firma"
            data-part-field="brandDescription" value={value.brandDescription ?? ""}
            onChange={(e) => patch({ brandDescription: e.target.value })}
            className="rounded-lg border border-cms-border bg-white px-2.5 py-2"
          />

          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={value.showSocials !== false}
              onChange={(e) => patch({ showSocials: e.target.checked })}
            />
            <span>Mostrar iconos de redes sociales</span>
          </label>

          {value.showSocials !== false && (
            <div className="grid gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-cms-muted">Redes sociales ({socials.length})</span>
                <button
                  type="button"
                  onClick={() =>
                    patch({ socials: [...socials, { label: "Instagram", href: "https://www.instagram.com/" }] })
                  }
                  className="text-[11px] font-bold text-cms-action hover:underline"
                >
                  + Agregar red
                </button>
              </div>
              {socials.map((soc, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_auto] gap-1.5 [&_input]:col-span-2 [&_input]:row-start-2">
                  <select
                    value={soc.label}
                    onChange={(e) =>
                      patch({
                        socials: socials.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)),
                      })
                    }
                    className="min-h-touch rounded border border-cms-border bg-white px-2"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="Facebook">Facebook</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="YouTube">YouTube</option>
                    <option value="WhatsApp">WhatsApp</option>
                  </select>
                  <input
                    type="url"
                    data-part-field={"social-"+idx} value={soc.href}
                    placeholder="https://..."
                    onChange={(e) =>
                      patch({
                        socials: socials.map((s, i) => (i === idx ? { ...s, href: e.target.value } : s)),
                      })
                    }
                    className="min-h-touch rounded border border-cms-border bg-white px-2"
                  />
                  <button
                    type="button"
                    onClick={() => patch({ socials: socials.filter((_, i) => i !== idx) })}
                    className="grid h-10 w-10 place-items-center rounded border border-cms-border bg-white text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </details>

      {/* Columnas de enlaces reordenables */}
      <details className="rounded-xl border border-cms-border bg-cms-surface p-3.5" open>
        <summary className="min-h-touch cursor-pointer py-1 text-sm font-bold text-cms-text">
          2. Columnas y enlaces ({columns.length || "Original"})
        </summary>
        <div className="mt-3 grid gap-3">
          <div className="flex flex-wrap gap-2">
            {!columns.length && (
              <button
                type="button"
                onClick={() => patch({ columns: defaults ?? BUSTOS_DEFAULT_COLUMNS })}
                className="cms-btn-secondary min-h-touch flex-1 text-xs"
              >
                Cargar columnas actuales para editarlas
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                patch({
                  columns: [
                    ...columns,
                    { id: `col-${Date.now().toString(36)}`, title: "Nueva columna", links: [{ label: "Enlace", href: "/" }] },
                  ],
                })
              }
              className="cms-btn-secondary min-h-touch text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Agregar columna</span>
            </button>
          </div>

          {columns.map((col, colIdx) => (
            <div key={col.id} className="grid gap-2.5 rounded-xl border border-cms-border bg-cms-surface-alt p-3">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  data-part-field={`column-${colIdx}`} value={col.title}
                  placeholder="Título columna"
                  onChange={(e) =>
                    patch({
                      columns: columns.map((c, i) => (i === colIdx ? { ...c, title: e.target.value } : c)),
                    })
                  }
                  className="min-h-touch flex-1 rounded border border-cms-border bg-white px-2.5 font-bold"
                />
                <button
                  type="button"
                  disabled={colIdx === 0}
                  onClick={() => {
                    const next = [...columns];
                    [next[colIdx], next[colIdx - 1]] = [next[colIdx - 1], next[colIdx]];
                    patch({ columns: next });
                  }}
                  className="grid h-9 w-9 place-items-center rounded border border-cms-border bg-white disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={colIdx === columns.length - 1}
                  onClick={() => {
                    const next = [...columns];
                    [next[colIdx], next[colIdx + 1]] = [next[colIdx + 1], next[colIdx]];
                    patch({ columns: next });
                  }}
                  className="grid h-9 w-9 place-items-center rounded border border-cms-border bg-white disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => patch({ columns: columns.filter((_, i) => i !== colIdx) })}
                  className="grid h-9 w-9 place-items-center rounded border border-cms-border bg-white text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {col.links.map((item, lIdx) => (
                <div key={lIdx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                  <input
                    type="text"
                    placeholder="Texto"
                    data-part-field={`column-${colIdx}-${lIdx}`} value={item.label}
                    onChange={(e) =>
                      patch({
                        columns: columns.map((c, i) =>
                          i === colIdx
                            ? {
                                ...c,
                                links: c.links.map((l, li) => (li === lIdx ? { ...l, label: e.target.value } : l)),
                              }
                            : c,
                        ),
                      })
                    }
                    className="min-h-touch rounded border border-cms-border bg-white px-2"
                  />
                  <input
                    type="text"
                    placeholder="/ruta o https://..."
                    value={item.href}
                    onChange={(e) =>
                      patch({
                        columns: columns.map((c, i) =>
                          i === colIdx
                            ? {
                                ...c,
                                links: c.links.map((l, li) => (li === lIdx ? { ...l, href: e.target.value } : l)),
                              }
                            : c,
                        ),
                      })
                    }
                    className="min-h-touch rounded border border-cms-border bg-white px-2"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        columns: columns.map((c, i) =>
                          i === colIdx ? { ...c, links: c.links.filter((_, li) => li !== lIdx) } : c,
                        ),
                      })
                    }
                    className="grid h-10 w-10 place-items-center rounded border border-cms-border bg-white text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  patch({
                    columns: columns.map((c, i) =>
                      i === colIdx ? { ...c, links: [...c.links, { label: "Nuevo enlace", href: "/" }] } : c,
                    ),
                  })
                }
                className="text-left text-[11px] font-bold text-cms-action hover:underline"
              >
                + Agregar enlace a esta columna
              </button>
            </div>
          ))}
        </div>
      </details>

      {/* Contacto y barra inferior */}
      <details className="rounded-xl border border-cms-border bg-cms-surface p-3.5" open>
        <summary className="min-h-touch cursor-pointer py-1 text-sm font-bold text-cms-text">
          3. Columna de contacto y barra inferior
        </summary>
        <div className="mt-3 grid gap-2.5">
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={value.showContactColumn !== false}
              onChange={(e) => patch({ showContactColumn: e.target.checked })}
            />
            <span>Mostrar columna de contacto y ubicaciones</span>
          </label>
          <input
            type="text"
            placeholder="Título columna contacto (ej. Contacto y ubicaciones)"
            data-part-field="contactTitle" value={value.contactTitle ?? ""}
            onChange={(e) => patch({ contactTitle: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          />
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={value.showOffices !== false}
              onChange={(e) => patch({ showOffices: e.target.checked })}
            />
            <span>Mostrar sedes y direcciones en el pie</span>
          </label>
          {(["contacts","offices"] as const).map(group => <div key={group} className="grid gap-3">
            <strong>{group === "contacts" ? "Datos de contacto" : "Sedes y mapas"}</strong>
            {value[group]?.map((item,i) => <div key={i} className="grid gap-2 border-b pb-3">
              {(group === "contacts" ? ["label","href"] : ["label","address","href"]).map(key =>
                <label key={key}>{key==="href"?"Enlace":key==="label"?"Texto":"Dirección"}
                  <input className="cms-input" data-part-field={group+"-"+i+"-"+key}
                    value={String(item[key as keyof typeof item] ?? "")}
                    onChange={e=>patch({[group]:value[group]?.map((row,j)=>j===i?{...row,[key]:e.target.value}:row)})}/>
                </label>)}
            </div>)}
          </div>)}
          <p>El copyright y el crédito de diseño están protegidos.</p>
          <textarea
            rows={2}
            placeholder="Aviso legal al pie"
            data-part-field="disclaimer" value={value.disclaimer ?? ""}
            onChange={(e) => patch({ disclaimer: e.target.value })}
            className="rounded-lg border border-cms-border bg-white px-2.5 py-2"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Texto enlace Privacidad"
              data-part-field="privacyLabel" value={value.privacyLabel ?? ""}
              onChange={(e) => patch({ privacyLabel: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
            />
            <input
              type="text"
              placeholder="Ruta Privacidad (/privacidad)"
              value={value.privacyHref ?? ""}
              onChange={(e) => patch({ privacyHref: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
            />
          </div>
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={value.showBackToTop !== false}
              onChange={(e) => patch({ showBackToTop: e.target.checked })}
            />
            <span>Mostrar botón “Volver arriba”</span>
          </label>
        </div>
      </details>
    </div>
  );
}
