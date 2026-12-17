/*
Por qué te di este código: abre una ventana enfocada de edición profunda solo cuando el usuario quiere cambiar datos complejos de un elemento (diapositivas de carrusel, filas de tabla, valores de gráfica, campos de formulario, ítems de lista) o el texto enriquecido completo de una sección/artículo.
Qué lógica usé: encapsula en un solo diálogo limpio los editores especializados ya existentes (CarouselFullConfigEditor, HeroSectionEditor, CardsGridSectionEditor, ContactFormSectionEditor, ArticleRichText y VisualIconPicker) junto a editores directos para tablas, gráficas y formularios.
Por qué este enfoque: mantiene la interfaz diaria estilo Canva totalmente despejada de formularios laterales sin sacrificar ni una sola capacidad de edición profunda en páginas, blogs o artículos.
Qué hace paso a paso: recibe el bloque activo y el elemento opcional seleccionado, pinta el editor correspondiente con controles amplios y sincroniza cada cambio al instante hacia el lienzo en vivo.
*/
"use client";

// código nuevo edizon
import { useEffect } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { type ImageSelection } from "../../components/media/image-picker";
import { ArticleRichText } from "../rich-text/article-rich-text";
import { CarouselFullConfigEditor } from "./carousel-full-config-editor";
import { ObjectFields, type FieldSchema } from "./field-controls";
import {
  type BlockElement,
  type CarouselConfig,
  type ContactFormConfig,
  type ListElementConfig,
  type StudioBlock,
} from "./section-builder-types";
import { type OpenMediaModalFn } from "./section-elements-canva-inspector";
import {
  BrandGridSectionEditor,
  CardsGridSectionEditor,
  CarouselSectionEditor,
  ContactFormSectionEditor,
  HeroSectionEditor,
} from "./section-specialized-editors";
import { VisualIconPicker } from "./visual-icon-picker";

// Qué hace: edita el contenido detallado de un elemento complejo o de la sección completa cuando se solicita desde la barra superior.
// Para qué: mantener las tablas, gráficas, carruseles, listas, formularios y texto Tiptap fuera de la vista principal hasta que hagan falta.
// Pasos: decide entre modo elemento o modo sección, renderiza controles directos y propaga cada cambio al estudio padre.
// Cómo cambiarla: añade un nuevo bloque condicional si incorporas más widgets en el catálogo de Elementos.
export function CanvaElementAndSectionContentModal({
  open,
  onClose,
  block,
  focusMode = "default",
  selectedElement,
  elementIndex,
  schema,
  locale,
  canReadMedia,
  liveMediaUrls,
  liveIcons,
  liveSlots,
  onUpdateElement,
  onChangeSectionData,
  onChangeSectionVariant,
  onRegisterImageChoice,
  onClearImageChoice,
  onOpenMediaModal,
  onUpdateIconOverride,
  onUpdateSlotText,
}: {
  open: boolean;
  onClose: () => void;
  block: StudioBlock;
  focusMode?: "default" | "hero-carousel";
  selectedElement?: BlockElement;
  elementIndex: number;
  schema?: { label: string; variants: string[]; data: FieldSchema };
  locale: string;
  canReadMedia: boolean;
  liveMediaUrls: Record<string, string>;
  liveIcons: { key: string; label: string }[];
  liveSlots: { key: string; label: string; text: string }[];
  onUpdateElement: (elementId: string, patch: Partial<BlockElement>) => void;
  onChangeSectionData: (nextData: Record<string, unknown>) => void;
  onChangeSectionVariant: (nextVariant: string) => void;
  onRegisterImageChoice: (path: string, selection: ImageSelection) => void;
  onClearImageChoice: (path: string) => void;
  onOpenMediaModal: OpenMediaModalFn;
  onUpdateIconOverride: (key: string, icon: string) => void;
  onUpdateSlotText: (key: string, value: string) => void;
}) {
  // código nuevo edizon
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const title = selectedElement
    ? `Editar contenido: ${selectedElement.type.toUpperCase()}`
    : focusMode === "hero-carousel"
      ? "Editor completo del Carrusel del Hero"
      : `Contenido de la sección: ${block.sectionName || schema?.label || block.type}`;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-cms-border bg-cms-surface-alt px-5 py-3.5">
          <h3 className="text-sm font-bold text-cms-text sm:text-base">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-cms-muted hover:bg-cms-surface hover:text-cms-text"
            aria-label="Cerrar ventana"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {/* EDITOR DE ELEMENTO SELECCIONADO */}
          {selectedElement ? (
            <div className="grid gap-4 text-xs">
              {selectedElement.type === "carousel" && (
                <CarouselFullConfigEditor
                  config={selectedElement.carousel ?? { style: "cards", slides: [] }}
                  canReadMedia={canReadMedia}
                  openImagePicker={onOpenMediaModal}
                  onChange={(nextCfg: CarouselConfig) => onUpdateElement(selectedElement.id, { carousel: nextCfg })}
                  onSlideImageChoice={(sIdx, selection) => {
                    onRegisterImageChoice(`elements.${elementIndex}.carousel.slides.${sIdx}.imageId`, selection);
                    const prevSlides = selectedElement.carousel?.slides ?? [];
                    const nextSlides = prevSlides.map((s, idx) => (idx === sIdx ? { ...s, imageId: selection.mediaId } : s));
                    onUpdateElement(selectedElement.id, { carousel: { ...(selectedElement.carousel ?? {}), slides: nextSlides } });
                  }}
                />
              )}

              {selectedElement.type === "list" && (() => {
                const cfg: ListElementConfig = selectedElement.listConfig ?? { style: "icons", layout: "vertical", items: [] };
                const items = cfg.items ?? [];
                const updateCfg = (p: Partial<ListElementConfig>) => onUpdateElement(selectedElement.id, { listConfig: { ...cfg, ...p } });
                return (
                  <div className="grid gap-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="grid gap-1 font-semibold">
                        <span>Estilo de lista</span>
                        <select value={cfg.style ?? "icons"} onChange={(e) => updateCfg({ style: e.target.value as ListElementConfig["style"] })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-2">
                          <option value="icons">Con iconos</option>
                          <option value="checks">Verificación (Checks)</option>
                          <option value="numbered">Numerada (01, 02...)</option>
                          <option value="pills">Pastillas / Etiquetas</option>
                          <option value="cards">Tarjetas</option>
                          <option value="timeline">Línea de tiempo</option>
                          <option value="bullets">Viñetas simples</option>
                        </select>
                      </label>
                      <label className="grid gap-1 font-semibold">
                        <span>Distribución</span>
                        <select value={cfg.layout ?? "vertical"} onChange={(e) => updateCfg({ layout: e.target.value as ListElementConfig["layout"] })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-2">
                          <option value="vertical">Vertical</option>
                          <option value="horizontal">Horizontal en fila</option>
                          <option value="grid-2">2 columnas</option>
                          <option value="grid-3">3 columnas</option>
                        </select>
                      </label>
                    </div>
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">Elementos de la lista ({items.length})</span>
                        <button
                          type="button"
                          onClick={() => updateCfg({ items: [...items, { id: `li-${Date.now()}`, text: "Nuevo punto", icon: "check" }] })}
                          className="inline-flex items-center gap-1 rounded-lg bg-cms-action px-2.5 py-1 text-white"
                        >
                          <Plus className="h-3.5 w-3.5" /> Agregar ítem
                        </button>
                      </div>
                      {items.map((it, idx) => (
                        <div key={it.id ?? idx} className="grid gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-3">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={it.text}
                              onChange={(e) => updateCfg({ items: items.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)) })}
                              placeholder="Título del punto"
                              className="min-w-0 flex-1 rounded border border-cms-border bg-cms-surface px-2.5 py-1.5"
                            />
                            <button
                              type="button"
                              onClick={() => updateCfg({ items: items.filter((_, i) => i !== idx) })}
                              className="rounded p-1.5 text-red-700 hover:bg-red-50"
                              title="Quitar ítem"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={it.description ?? ""}
                            onChange={(e) => updateCfg({ items: items.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)) })}
                            placeholder="Descripción opcional"
                            className="rounded border border-cms-border bg-cms-surface px-2.5 py-1.5"
                          />
                          <VisualIconPicker
                            label="Icono"
                            value={it.icon || "check"}
                            onChange={(icon) => updateCfg({ items: items.map((x, i) => (i === idx ? { ...x, icon } : x)) })}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {selectedElement.type === "table" && (() => {
                const tbl = selectedElement.tableConfig ?? {
                  headers: ["Columna 1", "Columna 2"],
                  rows: [["Dato 1", "Dato 2"]],
                };
                const patchTbl = (p: Partial<typeof tbl>) => onUpdateElement(selectedElement.id, { tableConfig: { ...tbl, ...p } });
                return (
                  <div className="grid gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => patchTbl({
                          headers: [...tbl.headers, `Col ${tbl.headers.length + 1}`],
                          rows: tbl.rows.map((r) => [...r, ""]),
                        })}
                        className="rounded-lg bg-cms-action px-3 py-1.5 font-semibold text-white"
                      >
                        + Columna
                      </button>
                      <button
                        type="button"
                        onClick={() => patchTbl({ rows: [...tbl.rows, tbl.headers.map(() => "Nuevo dato")] })}
                        className="rounded-lg border border-cms-border bg-cms-surface-alt px-3 py-1.5 font-semibold"
                      >
                        + Fila
                      </button>
                      <label className="ml-auto flex items-center gap-1.5">
                        <span>Cabecera:</span>
                        <input type="color" value={tbl.headerBg || "#201915"} onChange={(e) => patchTbl({ headerBg: e.target.value })} className="h-7 w-9 rounded border" />
                      </label>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-cms-border">
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="bg-cms-surface-alt">
                            {tbl.headers.map((h, cIdx) => (
                              <th key={cIdx} className="border-b border-cms-border p-2">
                                <div className="flex gap-1">
                                  <input
                                    type="text"
                                    value={h}
                                    onChange={(e) => patchTbl({ headers: tbl.headers.map((x, i) => (i === cIdx ? e.target.value : x)) })}
                                    className="w-full rounded border border-cms-border bg-white px-2 py-1 font-bold"
                                  />
                                  {tbl.headers.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => patchTbl({
                                        headers: tbl.headers.filter((_, i) => i !== cIdx),
                                        rows: tbl.rows.map((r) => r.filter((_, i) => i !== cIdx)),
                                      })}
                                      className="text-red-700"
                                      title="Quitar columna"
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              </th>
                            ))}
                            <th className="w-8 border-b border-cms-border" />
                          </tr>
                        </thead>
                        <tbody>
                          {tbl.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="border-b border-cms-border p-1.5">
                                  <input
                                    type="text"
                                    value={cell}
                                    onChange={(e) => patchTbl({
                                      rows: tbl.rows.map((r, ri) => (ri === rIdx ? r.map((c, ci) => (ci === cIdx ? e.target.value : c)) : r)),
                                    })}
                                    className="w-full rounded border border-cms-border bg-white px-2 py-1"
                                  />
                                </td>
                              ))}
                              <td className="border-b border-cms-border p-1 text-center">
                                <button type="button" onClick={() => patchTbl({ rows: tbl.rows.filter((_, i) => i !== rIdx) })} className="text-red-700" title="Quitar fila">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {selectedElement.type === "chart" && (() => {
                const ch = selectedElement.chartConfig ?? {
                  chartType: "bar" as const,
                  title: "Indicadores",
                  items: [{ label: "Marcas", value: 80, color: "#690e13" }],
                };
                const patchCh = (p: Partial<typeof ch>) => onUpdateElement(selectedElement.id, { chartConfig: { ...ch, ...p } });
                return (
                  <div className="grid gap-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="grid gap-1 font-semibold">
                        <span>Tipo de gráfica</span>
                        <select value={ch.chartType} onChange={(e) => patchCh({ chartType: e.target.value as typeof ch.chartType })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-2">
                          <option value="bar">Barras verticales</option>
                          <option value="horizontal-bar">Barras horizontales</option>
                          <option value="line">Líneas de tendencia</option>
                          <option value="donut">Circular (Dona)</option>
                          <option value="kpi">Tarjetas KPI</option>
                        </select>
                      </label>
                      <label className="grid gap-1 font-semibold">
                        <span>Título de gráfica</span>
                        <input type="text" value={ch.title ?? ""} onChange={(e) => patchCh({ title: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-2" />
                      </label>
                    </div>
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">Series / Datos</span>
                        <button type="button" onClick={() => patchCh({ items: [...ch.items, { label: "Nuevo dato", value: 50, color: "#c99354" }] })} className="rounded-lg bg-cms-action px-2.5 py-1 text-white">+ Dato</button>
                      </div>
                      {ch.items.map((it, idx) => (
                        <div key={idx} className="flex items-center gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2">
                          <input type="text" value={it.label} onChange={(e) => patchCh({ items: ch.items.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) })} className="min-w-0 flex-1 rounded border border-cms-border bg-white px-2 py-1" />
                          <input type="number" value={it.value} onChange={(e) => patchCh({ items: ch.items.map((x, i) => (i === idx ? { ...x, value: Number(e.target.value) || 0 } : x)) })} className="w-20 rounded border border-cms-border bg-white px-2 py-1" />
                          <input type="color" value={it.color || "#690e13"} onChange={(e) => patchCh({ items: ch.items.map((x, i) => (i === idx ? { ...x, color: e.target.value } : x)) })} className="h-7 w-9 rounded border" />
                          {ch.items.length > 1 && (
                            <button type="button" onClick={() => patchCh({ items: ch.items.filter((_, i) => i !== idx) })} className="text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {selectedElement.type === "form" && (() => {
                const fc = selectedElement.formConfig ?? {
                  title: "Solicitar asesoría",
                  submitLabel: "Enviar",
                  fields: [{ id: "f1", label: "Nombre", type: "text" as const, required: true }],
                };
                const patchFc = (p: Partial<typeof fc>) => onUpdateElement(selectedElement.id, { formConfig: { ...fc, ...p } });
                return (
                  <div className="grid gap-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="grid gap-1 font-semibold">
                        <span>Título del formulario</span>
                        <input type="text" value={fc.title ?? ""} onChange={(e) => patchFc({ title: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-2" />
                      </label>
                      <label className="grid gap-1 font-semibold">
                        <span>Texto del botón enviar</span>
                        <input type="text" value={fc.submitLabel ?? "Enviar consulta"} onChange={(e) => patchFc({ submitLabel: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-2" />
                      </label>
                      <label className="grid gap-1 font-semibold">
                        <span>WhatsApp de destino (opcional)</span>
                        <input type="text" value={fc.whatsappNumber ?? ""} placeholder="+573105234507" onChange={(e) => patchFc({ whatsappNumber: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-2" />
                      </label>
                      <label className="grid gap-1 font-semibold">
                        <span>Color del botón</span>
                        <input type="color" value={fc.buttonBg || "#690e13"} onChange={(e) => patchFc({ buttonBg: e.target.value })} className="h-9 w-16 rounded border border-cms-border" />
                      </label>
                    </div>
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">Campos del formulario</span>
                        <button type="button" onClick={() => patchFc({ fields: [...fc.fields, { id: `fld-${Date.now()}`, label: "Nuevo campo", type: "text", placeholder: "Escribe aquí" }] })} className="rounded-lg bg-cms-action px-2.5 py-1 text-white">+ Campo</button>
                      </div>
                      {fc.fields.map((fld, idx) => (
                        <div key={fld.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2">
                          <input type="text" value={fld.label} onChange={(e) => patchFc({ fields: fc.fields.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) })} className="min-w-0 flex-1 rounded border border-cms-border bg-white px-2 py-1" />
                          <select value={fld.type} onChange={(e) => patchFc({ fields: fc.fields.map((x, i) => (i === idx ? { ...x, type: e.target.value as typeof fld.type } : x)) })} className="rounded border border-cms-border bg-white px-2 py-1">
                            <option value="text">Texto</option>
                            <option value="email">Correo</option>
                            <option value="tel">Teléfono</option>
                            <option value="textarea">Mensaje largo</option>
                            <option value="select">Lista desplegable</option>
                          </select>
                          <label className="flex items-center gap-1"><input type="checkbox" checked={Boolean(fld.required)} onChange={(e) => patchFc({ fields: fc.fields.map((x, i) => (i === idx ? { ...x, required: e.target.checked } : x)) })} /> Oblig.</label>
                          {fc.fields.length > 1 && <button type="button" onClick={() => patchFc({ fields: fc.fields.filter((_, i) => i !== idx) })} className="text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {selectedElement.type === "card" && (
                <div className="grid gap-3">
                  <label className="grid gap-1 font-semibold">
                    <span>Título</span>
                    <input type="text" value={selectedElement.title ?? ""} onChange={(e) => onUpdateElement(selectedElement.id, { title: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-3 py-2" />
                  </label>
                  <label className="grid gap-1 font-semibold">
                    <span>Subtítulo / Etiqueta</span>
                    <input type="text" value={selectedElement.subtitle ?? ""} onChange={(e) => onUpdateElement(selectedElement.id, { subtitle: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-3 py-2" />
                  </label>
                  <label className="grid gap-1 font-semibold">
                    <span>Texto de la tarjeta</span>
                    <textarea rows={3} value={selectedElement.text ?? ""} onChange={(e) => onUpdateElement(selectedElement.id, { text: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-3 py-2" />
                  </label>
                  <VisualIconPicker label="Icono de tarjeta" value={selectedElement.icon || "shield"} onChange={(icon) => onUpdateElement(selectedElement.id, { icon })} />
                </div>
              )}

              {selectedElement.type === "video" && (
                <label className="grid gap-1.5 font-semibold">
                  <span>URL del video de YouTube</span>
                  <input type="url" value={selectedElement.videoUrl ?? ""} placeholder="https://www.youtube.com/watch?v=..." onChange={(e) => onUpdateElement(selectedElement.id, { videoUrl: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-3 py-2" />
                </label>
              )}

              {selectedElement.type === "icon" && (
                <div className="grid gap-3">
                  <VisualIconPicker label="Elegir icono" value={selectedElement.icon || "scale"} onChange={(icon) => onUpdateElement(selectedElement.id, { icon })} />
                  <label className="grid gap-1 font-semibold">
                    <span>Etiqueta junto al icono (opcional)</span>
                    <input type="text" value={selectedElement.text ?? ""} onChange={(e) => onUpdateElement(selectedElement.id, { text: e.target.value })} className="rounded-lg border border-cms-border bg-cms-surface-alt px-3 py-2" />
                  </label>
                  <label className="grid gap-1 font-semibold">
                    <span>Tamaño: {selectedElement.fontSize ?? 32}px</span>
                    <input type="range" min={16} max={96} value={selectedElement.fontSize ?? 32} onChange={(e) => onUpdateElement(selectedElement.id, { fontSize: Number(e.target.value) })} className="accent-cms-action" />
                  </label>
                </div>
              )}
            </div>
          ) : (
            /* EDITOR PROFUNDO DE LA SECCIÓN ACTUAL (rich-text, hero, carousel, cards-grid, contact-form, otros) */
            <div className="grid gap-4">
              {block.type === "rich-text" && (
                <div className="grid gap-3">
                  <label className="grid gap-1 text-xs font-semibold">
                    <span>Encabezado opcional de la sección</span>
                    <input
                      type="text"
                      value={typeof block.data.heading === "string" ? block.data.heading : ""}
                      onChange={(e) => onChangeSectionData({ ...block.data, heading: e.target.value })}
                      className="rounded-lg border border-cms-border bg-cms-surface-alt px-3 py-2"
                    />
                  </label>
                  <ArticleRichText
                    document={block.data.document}
                    plain={typeof block.data.content === "string" ? block.data.content : ""}
                    onChange={(doc, plain) => onChangeSectionData({ ...block.data, document: doc, content: plain })}
                    pickImage={canReadMedia ? (path, insert) => {
                      onOpenMediaModal(undefined, (sel) => {
                        onRegisterImageChoice(path, sel);
                        insert(sel.mediaId);
                      });
                    } : undefined}
                  />
                </div>
              )}

              {block.type === "hero" && (
                <HeroSectionEditor
                  data={block.data}
                  locale={locale}
                  canReadMedia={canReadMedia}
                  defaultImagePreview={typeof block.data.imageId === "string" ? liveMediaUrls[block.data.imageId] : undefined}
                  openImagePicker={onOpenMediaModal}
                  onChange={onChangeSectionData}
                  onHeroImageChoice={(sel) => onRegisterImageChoice("imageId", sel)}
                  onClearHeroImage={() => onClearImageChoice("imageId")}
                  onHeroCarouselItemImageChoice={(idx, sel) => onRegisterImageChoice(`carouselItems.${idx}.imageId`, sel)}
                  focusSection={focusMode === "hero-carousel" ? "carousel" : "all"}
                />
              )}

              {block.type === "brand-grid" && (
                <BrandGridSectionEditor
                  data={block.data}
                  variant={block.variant}
                  canReadMedia={canReadMedia}
                  openImagePicker={onOpenMediaModal}
                  onChange={onChangeSectionData}
                  onChangeVariant={onChangeSectionVariant}
                  onItemImageChoice={(idx, sel) => onRegisterImageChoice(`items.${idx}.imageId`, sel)}
                />
              )}

              {block.type === "carousel" && (
                <CarouselSectionEditor
                  data={block.data}
                  variant={block.variant}
                  canReadMedia={canReadMedia}
                  openImagePicker={onOpenMediaModal}
                  onChange={onChangeSectionData}
                  onChangeVariant={onChangeSectionVariant}
                  onSlideImageChoice={(idx, sel) => onRegisterImageChoice(`slides.${idx}.imageId`, sel)}
                />
              )}

              {block.type === "cards-grid" && (
                <CardsGridSectionEditor
                  data={block.data}
                  canReadMedia={canReadMedia}
                  openImagePicker={onOpenMediaModal}
                  onChange={onChangeSectionData}
                  onCardImageChoice={(idx, sel) => onRegisterImageChoice(`items.${idx}.imageId`, sel)}
                />
              )}

              {block.type === "contact-form" && (
                <ContactFormSectionEditor
                  value={block.data as unknown as ContactFormConfig}
                  onChange={(nextCfg) => onChangeSectionData(nextCfg as unknown as Record<string, unknown>)}
                />
              )}

              {!["rich-text", "hero", "brand-grid", "carousel", "cards-grid", "contact-form"].includes(block.type) && schema && (
                <ObjectFields
                  schema={schema.data}
                  value={block.data}
                  change={(next) => onChangeSectionData(next as Record<string, unknown>)}
                  controls={{
                    featuredImage: false,
                    canReadMedia,
                    openImage: (path, change) => {
                      onOpenMediaModal(undefined, (sel) => {
                        onRegisterImageChoice(path, sel);
                        change(sel.mediaId);
                      });
                    },
                    clearImage: onClearImageChoice,
                    removeItem: () => undefined,
                  }}
                />
              )}

              {/* código nuevo edizon: no mezclar iconos ni textos de toda la sección al editar un carrusel */}
              {focusMode !== "hero-carousel" && block.type !== "carousel" && liveIcons.length > 0 && (
                <div className="grid gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-3">
                  <span className="text-xs font-bold text-cms-text">Iconos originales de esta sección</span>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {liveIcons.map((ic) => (
                      <VisualIconPicker
                        key={ic.key}
                        label={ic.label}
                        value={block.iconOverrides?.[ic.key] ?? ""}
                        onChange={(nextIcon) => onUpdateIconOverride(ic.key, nextIcon)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Textos detectados directamente */}
              {focusMode !== "hero-carousel" && block.type !== "carousel" && liveSlots.length > 0 && (
                <div className="grid gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-3">
                  {/* código nuevo edizon */}
                  <span className="text-xs font-bold text-cms-text">Textos detectados en la vista previa (edita directamente aquí o seleccionando en el lienzo)</span>
                  <div className="grid gap-2">
                    {liveSlots.map((slot) => (
                      <label key={slot.key} className="grid gap-1 text-xs">
                        <span className="font-semibold text-cms-muted">{slot.label}</span>
                        <input
                          type="text"
                          value={block.edits?.[slot.key] ?? slot.text}
                          onChange={(e) => onUpdateSlotText(slot.key, e.target.value)}
                          className="rounded-lg border border-cms-border bg-cms-surface px-2.5 py-1.5"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-cms-border bg-cms-surface-alt px-5 py-3">
          <button type="button" onClick={onClose} className="cms-btn-primary text-xs">
            Listo, seguir en el lienzo
          </button>
        </div>
      </div>
    </div>
  );
}
