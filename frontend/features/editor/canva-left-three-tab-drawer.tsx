/*
Por qué te di este código: implementa la barra lateral izquierda estilo Canva con exactamente tres pestañas solicitadas (Plantillas, Elementos y Archivos) y miniaturas visuales listas para insertar al lienzo en un clic.
Qué lógica usé: mantiene un carril estrecho de tres iconos en paleta Bustos y un cajón desplegable compartido con buscador, categorías de plantillas (incluidas Mis plantillas con crear/editar/eliminar), catálogo completo de elementos gráficos/interactivos y biblioteca con subida drag-and-drop.
Por qué este enfoque: evita pestañas sobrantes que recargaban el editor y concentra toda la potencia creativa en vistas limpias y visuales.
Qué hace paso a paso: carga plantillas del usuario e imágenes del CMS, permite filtrar o buscar en vivo e inserta elementos o aplica plantillas directamente en el estudio visual.
*/
"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  FileImage,
  Frame,
  GalleryHorizontal,
  Hexagon,
  LayoutTemplate,
  ListChecks,
  MessageSquare,
  Minus,
  Pencil,
  Plus,
  Search,
  Shapes,
  Sparkles,
  Square,
  Star,
  Table2,
  Trash2,
  Triangle,
  Type,
  Upload,
  Video,
} from "lucide-react";
import { MediaUpload } from "../../components/media/media-upload";
import {
  CANVA_BUILTIN_TEMPLATES,
  CMS_ICON_CATALOG,
  createCanvaElementFromPreset,
  type BlockElement,
  type BuiltinCanvaTemplate,
} from "./section-builder-types";

export type LeftDrawerTab = "templates" | "elements" | "uploads" | null;

export type UserPresetSummary = {
  id: string;
  name: string;
  category: string;
  version: number;
  blockCount: number;
  firstBlockType: string;
  previewLabel: string;
};

type MediaItem = { id: string; name: string; alt: string | null };

// Qué hace: inserta un bloque completo desde una plantilla integrada o una plantilla guardada del usuario.
// Para qué: centralizar la carga y administración (crear, renombrar, eliminar) de plantillas sin salir del panel izquierdo.
// Pasos: renderiza las tres pestañas exclusivas (Plantillas, Elementos, Archivos) con buscadores y miniaturas reales.
// Cómo cambiarla: agrega categorías nuevas al arreglo ELEMENT_CATEGORIES o tarjetas en CANVA_BUILTIN_TEMPLATES.
export function CanvaLeftThreeTabDrawer({
  draftId,
  lockVersion,
  activeTab,
  onChangeTab,
  replaceImageMode,
  canReadMedia,
  canWrite,
  onInsertElement,
  onReplaceImageWithMedia,
  onApplyBuiltinTemplate,
  onSaveCurrentAsTemplate,
  onApplyUserPreset,
}: {
  draftId: string;
  lockVersion: number;
  activeTab: LeftDrawerTab;
  onChangeTab: (tab: LeftDrawerTab) => void;
  replaceImageMode?: boolean;
  canReadMedia: boolean;
  canWrite: boolean;
  onInsertElement: (element: BlockElement, mediaUrl?: { id: string; url: string }) => void;
  onReplaceImageWithMedia: (mediaId: string, name: string) => void;
  onApplyBuiltinTemplate: (template: BuiltinCanvaTemplate) => void;
  onSaveCurrentAsTemplate: (name: string, category: string) => Promise<boolean>;
  onApplyUserPreset: (presetId: string) => Promise<void>;
}) {
  const [tplSearch, setTplSearch] = useState("");
  const [tplCategory, setTplCategory] = useState<string>("Todas");
  const [userPresets, setUserPresets] = useState<UserPresetSummary[]>([]);
  const [newTplName, setNewTplName] = useState("");
  const [newTplCat, setNewTplCat] = useState("Secciones");
  const [savingTpl, setSavingTpl] = useState(false);
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState("");

  const [elSearch, setElSearch] = useState("");
  const [iconFilter, setIconFilter] = useState("");
  const [showAllIcons, setShowAllIcons] = useState(false);

  const [mediaSearch, setMediaSearch] = useState("");
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [showUploadBox, setShowUploadBox] = useState(false);

  // Cargar "Mis plantillas" cuando se abre la pestaña Plantillas
  useEffect(() => {
    if (activeTab !== "templates") return;
    let active = true;
    fetch(`/api/admin/drafts/${encodeURIComponent(draftId)}/presets`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: UserPresetSummary[]) => {
        if (active && Array.isArray(rows)) setUserPresets(rows);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [activeTab, draftId, lockVersion]);

  // Cargar archivos subidos cuando se abre la pestaña Archivos
  useEffect(() => {
    if (activeTab !== "uploads" || !canReadMedia) return;
    let active = true;
    setMediaLoading(true);
    const q = new URLSearchParams({ q: mediaSearch, page: "1", type: "image" });
    fetch(`/api/admin/media?${q}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((payload: { items?: MediaItem[] }) => {
        if (active) setMediaItems(Array.isArray(payload.items) ? payload.items : []);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setMediaLoading(false);
      });
    return () => { active = false; };
  }, [activeTab, mediaSearch, canReadMedia]);

  const handleSavePreset = async () => {
    if (!newTplName.trim() || savingTpl) return;
    setSavingTpl(true);
    const ok = await onSaveCurrentAsTemplate(newTplName.trim(), newTplCat);
    if (ok) {
      setNewTplName("");
      const refreshed = await fetch(`/api/admin/drafts/${encodeURIComponent(draftId)}/presets`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []));
      if (Array.isArray(refreshed)) setUserPresets(refreshed);
    }
    setSavingTpl(false);
  };

  const handleRenamePreset = async (presetId: string) => {
    if (!editingPresetName.trim()) return;
    const res = await fetch(`/api/admin/drafts/${encodeURIComponent(draftId)}/presets/${encodeURIComponent(presetId)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: editingPresetName.trim() }),
    });
    if (res.ok) {
      setUserPresets((prev) => prev.map((p) => (p.id === presetId ? { ...p, name: editingPresetName.trim() } : p)));
      setEditingPresetId(null);
    }
  };

  const handleDeletePreset = async (presetId: string) => {
    const res = await fetch(`/api/admin/drafts/${encodeURIComponent(draftId)}/presets/${encodeURIComponent(presetId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setUserPresets((prev) => prev.filter((p) => p.id !== presetId));
    }
  };

  const railButtons: { key: Exclude<LeftDrawerTab, null>; label: string; icon: typeof LayoutTemplate }[] = [
    { key: "templates", label: "Plantillas", icon: LayoutTemplate },
    { key: "elements", label: "Elementos", icon: Shapes },
    { key: "uploads", label: "Archivos", icon: Upload },
  ];

  const categories = ["Todas", "Secciones", "Cards", "Botones", "Formularios", "Carruseles", "Artículos", "Mis plantillas"];
  const filteredBuiltins = CANVA_BUILTIN_TEMPLATES.filter((t) => {
    if (tplCategory === "Mis plantillas") return false;
    if (tplCategory !== "Todas" && t.category !== tplCategory) return false;
    if (!tplSearch.trim()) return true;
    const needle = tplSearch.toLowerCase();
    return t.title.toLowerCase().includes(needle) || t.subtitle.toLowerCase().includes(needle);
  });
  const filteredUserPresets = userPresets.filter((p) => {
    if (tplCategory !== "Todas" && tplCategory !== "Mis plantillas" && p.category !== tplCategory) return false;
    if (!tplSearch.trim()) return true;
    return p.name.toLowerCase().includes(tplSearch.toLowerCase());
  });

  const qEl = elSearch.trim().toLowerCase();
  const matchEl = (terms: string) => !qEl || terms.toLowerCase().includes(qEl);

  const visibleIcons = CMS_ICON_CATALOG.filter((ic) => {
    const needle = (iconFilter || elSearch).trim().toLowerCase();
    if (!needle) return true;
    return ic.label.toLowerCase().includes(needle) || ic.value.toLowerCase().includes(needle) || ic.category.toLowerCase().includes(needle);
  });

  return (
    <aside className="flex h-full shrink-0 border-r border-cms-border bg-cms-surface" aria-label="Herramientas del lienzo">
      {/* Carril vertical izquierdo con solo 3 pestañas */}
      <nav className="flex w-16 flex-col items-center gap-2 border-r border-cms-border bg-cms-surface-alt px-1.5 py-3">
        {railButtons.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChangeTab(isActive ? null : key)}
              className={`flex w-full flex-col items-center justify-center gap-1 rounded-xl px-1 py-2.5 text-[11px] font-semibold transition ${
                isActive
                  ? "bg-cms-action text-white shadow-sm"
                  : "text-cms-muted hover:bg-cms-surface hover:text-cms-text"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="leading-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Cajón expandible visual */}
      {activeTab !== null && (
        <div className="flex h-full w-72 flex-col bg-cms-surface sm:w-80">
          <div className="flex items-center justify-between border-b border-cms-border px-3.5 py-2.5">
            <h2 className="text-sm font-bold text-cms-text">
              {activeTab === "templates" ? "Plantillas" : activeTab === "elements" ? "Elementos visuales" : replaceImageMode ? "Elegir imagen para reemplazar" : "Mis archivos"}
            </h2>
            <button
              type="button"
              onClick={() => onChangeTab(null)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
              aria-label="Contraer panel lateral"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            {/* PESTAÑA 1: PLANTILLAS */}
            {activeTab === "templates" && (
              <div className="grid gap-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-cms-muted" />
                  <input
                    type="search"
                    value={tplSearch}
                    onChange={(e) => setTplSearch(e.target.value)}
                    placeholder="Buscar plantillas..."
                    className="w-full rounded-lg border border-cms-border bg-cms-surface-alt py-2 pl-8 pr-3 text-xs text-cms-text"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTplCategory(cat)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        tplCategory === cat ? "bg-cms-action text-white" : "bg-cms-surface-alt text-cms-muted hover:text-cms-text"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Crear plantilla propia */}
                {canWrite && (
                  <div className="grid gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5">
                    <span className="text-[11px] font-bold text-cms-text">Guardar esta sección como plantilla</span>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newTplName}
                        onChange={(e) => setNewTplName(e.target.value)}
                        placeholder="Ej. Banda de servicios"
                        className="min-w-0 flex-1 rounded-lg border border-cms-border bg-cms-surface px-2 py-1.5 text-xs"
                      />
                      <select
                        value={newTplCat}
                        onChange={(e) => setNewTplCat(e.target.value)}
                        className="rounded-lg border border-cms-border bg-cms-surface px-1.5 py-1.5 text-[11px]"
                      >
                        <option value="Secciones">Sección</option>
                        <option value="Cards">Card</option>
                        <option value="Botones">Botón</option>
                        <option value="Formularios">Formulario</option>
                        <option value="Artículos">Artículo</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={!newTplName.trim() || savingTpl}
                      onClick={handleSavePreset}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-cms-action px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-45"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {savingTpl ? "Guardando..." : "Guardar en Mis plantillas"}
                    </button>
                  </div>
                )}

                {filteredUserPresets.length > 0 && (
                  <div className="grid gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-cms-muted">Mis plantillas guardadas</h3>
                    {filteredUserPresets.map((preset) => (
                      <div key={preset.id} className="grid gap-1.5 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5">
                        {editingPresetId === preset.id ? (
                          <div className="flex gap-1">
                            <input
                              type="text"
                              value={editingPresetName}
                              onChange={(e) => setEditingPresetName(e.target.value)}
                              className="min-w-0 flex-1 rounded border border-cms-border bg-cms-surface px-2 py-1 text-xs"
                            />
                            <button type="button" onClick={() => handleRenamePreset(preset.id)} className="rounded bg-cms-action px-2 text-xs font-semibold text-white">OK</button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="inline-block rounded bg-cms-action/12 px-1.5 py-0.5 text-[10px] font-bold text-cms-action">{preset.category}</span>
                              <p className="truncate text-xs font-bold text-cms-text">{preset.name}</p>
                            </div>
                            <div className="flex shrink-0 gap-1">
                              <button type="button" title="Renombrar" onClick={() => { setEditingPresetId(preset.id); setEditingPresetName(preset.name); }} className="rounded p-1 text-cms-muted hover:bg-cms-surface hover:text-cms-text">
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button type="button" title="Eliminar plantilla" onClick={() => handleDeletePreset(preset.id)} className="rounded p-1 text-red-700 hover:bg-red-50">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => onApplyUserPreset(preset.id)}
                          className="rounded-lg border border-cms-border bg-cms-surface py-1.5 text-xs font-semibold text-cms-action hover:border-cms-action"
                        >
                          Usar esta plantilla
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {filteredBuiltins.length > 0 && (
                  <div className="grid gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-cms-muted">Plantillas Bustos listas para usar</h3>
                    {filteredBuiltins.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => onApplyBuiltinTemplate(tpl)}
                        className="group grid gap-1.5 rounded-xl border border-cms-border bg-cms-surface p-2 text-left transition hover:border-cms-action hover:shadow-sm"
                      >
                        <div
                          className="flex h-16 flex-col justify-between rounded-lg p-2.5"
                          style={{ backgroundColor: tpl.previewBg, color: tpl.previewText }}
                        >
                          <span className="inline-block h-1.5 w-8 rounded-full" style={{ backgroundColor: tpl.previewAccent }} />
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-bold">{tpl.title}</span>
                            <span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ backgroundColor: tpl.previewAccent, color: "#201915" }}>
                              {tpl.mode === "section" ? "+ Sección" : "+ Bloque"}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] leading-snug text-cms-muted">{tpl.subtitle}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PESTAÑA 2: ELEMENTOS */}
            {activeTab === "elements" && (
              <div className="grid gap-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-cms-muted" />
                  <input
                    type="search"
                    value={elSearch}
                    onChange={(e) => setElSearch(e.target.value)}
                    placeholder="Buscar formas, botones, tablas, iconos..."
                    className="w-full rounded-lg border border-cms-border bg-cms-surface-alt py-2 pl-8 pr-3 text-xs text-cms-text"
                  />
                </div>

                {matchEl("texto titulo subtitulo parrafo insignia") && (
                  <section className="grid gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-cms-muted">Texto e insignias</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("heading"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <Type className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-bold">Título</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("subtitle"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <Type className="h-4 w-4 shrink-0 text-[#c99354]" />
                        <span className="text-xs font-semibold">Subtítulo</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("paragraph"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <Copy className="h-4 w-4 shrink-0 text-cms-muted" />
                        <span className="text-xs font-medium">Párrafo libre</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("badge"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <Sparkles className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Etiqueta</span>
                      </button>
                    </div>
                  </section>
                )}

                {matchEl("formas rectangulo circulo triangulo rombo estrella hexagono linea") && (
                  <section className="grid gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-cms-muted">Formas y líneas</h3>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { key: "shape-rect", label: "Caja", icon: Square, color: "#c99354" },
                        { key: "shape-circle", label: "Círculo", icon: Circle, color: "#690e13" },
                        { key: "shape-triangle", label: "Triáng.", icon: Triangle, color: "#c99354" },
                        { key: "shape-diamond", label: "Rombo", icon: Square, color: "#201915" },
                        { key: "shape-hexagon", label: "Hexág.", icon: Hexagon, color: "#c99354" },
                        { key: "shape-star", label: "Estrella", icon: Star, color: "#c99354" },
                        { key: "shape-arrow", label: "Flecha", icon: ChevronRight, color: "#690e13" },
                        { key: "shape-line", label: "Línea", icon: Minus, color: "#201915" },
                      ].map(({ key, label, icon: SIcon, color }) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onInsertElement(createCanvaElementFromPreset(key))}
                          className="flex flex-col items-center gap-1 rounded-xl border border-cms-border bg-cms-surface-alt p-2 hover:border-cms-action"
                        >
                          <SIcon className="h-5 w-5" style={{ color }} />
                          <span className="text-[10px] font-semibold text-cms-text">{label}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {matchEl("botones boton enlace whatsapp") && (
                  <section className="grid gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-cms-muted">Botones</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("btn-solid"))} className="rounded-full bg-[#690e13] px-3 py-2 text-xs font-semibold text-white">Botón vino</button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("btn-gold"))} className="rounded-lg bg-[#c99354] px-3 py-2 text-xs font-semibold text-[#201915]">Botón dorado</button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("btn-outline"))} className="rounded-full border border-[#690e13] px-3 py-2 text-xs font-semibold text-[#690e13]">Contorno</button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("btn-whatsapp"))} className="rounded-full bg-[#14532d] px-3 py-2 text-xs font-semibold text-white">WhatsApp</button>
                    </div>
                  </section>
                )}

                {matchEl("carrusel carruseles cards tarjeta lista listas formulario tabla grafica marco video") && (
                  <section className="grid gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-cms-muted">Módulos y datos</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("carousel-cards"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <GalleryHorizontal className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Carrusel cards</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("carousel-images"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <FileImage className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Carrusel fotos</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("list-icons"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <ListChecks className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Lista con iconos</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("list-cards"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <LayoutTemplate className="h-4 w-4 shrink-0 text-[#c99354]" />
                        <span className="text-xs font-semibold">Grid tarjetas</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("card"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <Square className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Tarjeta suelta</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("table"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <Table2 className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Tabla</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("chart-bar"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <BarChart3 className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Gráfica barras</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("chart-donut"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <BarChart3 className="h-4 w-4 shrink-0 text-[#c99354]" />
                        <span className="text-xs font-semibold">Gráfica circular</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("form"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <MessageSquare className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Formulario</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("video"))} className="flex items-center gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left hover:border-cms-action">
                        <Video className="h-4 w-4 shrink-0 text-cms-action" />
                        <span className="text-xs font-semibold">Video YouTube</span>
                      </button>
                    </div>
                  </section>
                )}

                {matchEl("marco marcos foto circulo arco polaroid") && (
                  <section className="grid gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-cms-muted">Marcos de fotografía</h3>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("frame-circle"))} className="flex flex-col items-center gap-1 rounded-xl border border-cms-border bg-cms-surface-alt p-2 hover:border-cms-action">
                        <Circle className="h-5 w-5 text-cms-action" />
                        <span className="text-[10px] font-semibold">Circular</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("frame-arch"))} className="flex flex-col items-center gap-1 rounded-xl border border-cms-border bg-cms-surface-alt p-2 hover:border-cms-action">
                        <Frame className="h-5 w-5 text-cms-action" />
                        <span className="text-[10px] font-semibold">Arco</span>
                      </button>
                      <button type="button" onClick={() => onInsertElement(createCanvaElementFromPreset("frame-polaroid"))} className="flex flex-col items-center gap-1 rounded-xl border border-cms-border bg-cms-surface-alt p-2 hover:border-cms-action">
                        <Square className="h-5 w-5 text-[#c99354]" />
                        <span className="text-[10px] font-semibold">Polaroid</span>
                      </button>
                    </div>
                  </section>
                )}

                {/* Catálogo rápido de iconos */}
                <section className="grid gap-2 border-t border-cms-border pt-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-cms-muted">Iconos legales y negocios</h3>
                    <button type="button" onClick={() => setShowAllIcons((v) => !v)} className="text-[11px] font-semibold text-cms-action underline">
                      {showAllIcons ? "Ver menos" : `Ver todos (${CMS_ICON_CATALOG.length})`}
                    </button>
                  </div>
                  <input
                    type="search"
                    value={iconFilter}
                    onChange={(e) => setIconFilter(e.target.value)}
                    placeholder="Filtrar icono (balanza, escudo, marca...)"
                    className="w-full rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {(showAllIcons ? visibleIcons : visibleIcons.slice(0, 12)).map((ic) => (
                      <button
                        key={ic.value}
                        type="button"
                        onClick={() => onInsertElement({ ...createCanvaElementFromPreset("icon"), icon: ic.value, text: ic.label })}
                        className="truncate rounded-lg border border-cms-border bg-cms-surface-alt px-2 py-1.5 text-[11px] font-medium text-cms-text hover:border-cms-action hover:text-cms-action"
                        title={ic.label}
                      >
                        {ic.label}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* PESTAÑA 3: ARCHIVOS */}
            {activeTab === "uploads" && (
              <div className="grid gap-3">
                {!canReadMedia ? (
                  <p className="rounded-xl bg-cms-surface-alt p-3 text-xs text-cms-muted">
                    Tu usuario actual no tiene permiso para leer la galería multimedia.
                  </p>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowUploadBox((v) => !v)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-cms-action px-3 py-2 text-xs font-semibold text-white hover:opacity-95"
                    >
                      <Upload className="h-4 w-4" />
                      {showUploadBox ? "Ocultar subida" : "Subir archivo nuevo"}
                    </button>

                    {showUploadBox && (
                      <div className="rounded-xl border border-cms-border bg-cms-surface-alt p-2.5">
                        <MediaUpload
                          imagesOnly
                          onUploaded={(uploaded) => {
                            setShowUploadBox(false);
                            setMediaItems((prev) => [{ id: uploaded.id, name: uploaded.name, alt: null }, ...prev]);
                            if (replaceImageMode) {
                              onReplaceImageWithMedia(uploaded.id, uploaded.name);
                            } else {
                              onInsertElement(createCanvaElementFromPreset("image", { imageId: uploaded.id, alt: uploaded.name }), {
                                id: uploaded.id,
                                url: `/api/admin/media/${encodeURIComponent(uploaded.id)}/file`,
                              });
                            }
                          }}
                        />
                      </div>
                    )}

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-cms-muted" />
                      <input
                        type="search"
                        value={mediaSearch}
                        onChange={(e) => setMediaSearch(e.target.value)}
                        placeholder="Buscar en tus archivos..."
                        className="w-full rounded-lg border border-cms-border bg-cms-surface-alt py-2 pl-8 pr-3 text-xs text-cms-text"
                      />
                    </div>

                    {mediaLoading ? (
                      <p className="text-xs text-cms-muted">Cargando archivos...</p>
                    ) : mediaItems.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-cms-border p-4 text-center text-xs text-cms-muted">
                        No hay imágenes con esa búsqueda.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {mediaItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              if (replaceImageMode) {
                                onReplaceImageWithMedia(item.id, item.name);
                              } else {
                                onInsertElement(createCanvaElementFromPreset("image", { imageId: item.id, alt: item.alt || item.name }), {
                                  id: item.id,
                                  url: `/api/admin/media/${encodeURIComponent(item.id)}/file`,
                                });
                              }
                            }}
                            className="group relative overflow-hidden rounded-xl border border-cms-border bg-cms-surface-alt text-left transition hover:border-cms-action"
                            title={replaceImageMode ? `Usar ${item.name}` : `Insertar ${item.name}`}
                          >
                            <img
                              src={`/api/admin/media/${encodeURIComponent(item.id)}/file`}
                              alt={item.alt || item.name}
                              /* código nuevo edizon */
                              className="h-24 w-full bg-white object-contain p-1 transition group-hover:scale-105"
                            />
                            <span className="block truncate px-2 py-1 text-[10px] font-semibold text-cms-text">{item.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
