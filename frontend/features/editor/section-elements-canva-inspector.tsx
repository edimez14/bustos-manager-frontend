/*
Por qué te di este código: ofrece la pestaña estilo Canva "Elementos" con galería visual de elementos predeterminados, constructor completo de listas flexibles y edición visual de carruseles, imágenes, textos, botones, tarjetas, formas, iconos y videos.
Qué lógica usé: divide el panel en dos vistas limpias ("Predeterminados" con miniaturas visuales listas para insertar y "En esta sección" con los elementos activos), conecta el selector visual de +100 iconos Lucide y permite mover cada elemento en flujo o libre (X%/Y%).
Por qué este enfoque: el usuario puede ver de forma visual qué elementos predeterminados existen, insertarlos con un clic viendo el cambio al instante en la vista previa y personalizar listas, iconos o diseños sin límites.
Qué hace paso a paso: muestra pestañas de galería vs elementos activos, agrega presets completos o crea bloques base, edita propiedades de lista/carrusel/diseño Canva y propaga cambios e imágenes al estudio principal.
*/
"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GalleryHorizontalEnd,
  Image as ImageIcon,
  LayoutTemplate,
  ListChecks,
  Minus,
  MousePointerClick,
  Plus,
  Shapes,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Video,
} from "lucide-react";
import { type ImageSelection } from "../../components/media/image-picker";
import { CanvaPresetElementsGallery } from "./canva-preset-elements-gallery";
import { CarouselFullConfigEditor } from "./carousel-full-config-editor";
import { VisualIconPicker } from "./visual-icon-picker";
import {
  FONT_OPTIONS,
  type BlockElement,
  type CarouselConfig,
  type FontFamilyKey,
  type ListElementConfig,
  type ListElementItem,
} from "./section-builder-types";

export type OpenMediaModalFn = (
  currentImageId: string | undefined,
  onPicked: (selection: ImageSelection) => void,
) => void;

const PLACEMENT_OPTIONS: { value: BlockElement["placement"]; label: string }[] = [
  { value: "flow-bottom", label: "Dentro del bloque (Abajo)" },
  { value: "flow-top", label: "Dentro del bloque (Arriba)" },
  { value: "flow-left", label: "Columna izquierda" },
  { value: "flow-right", label: "Columna derecha" },
  { value: "free", label: "Libre sobre el lienzo (arrastrable X% / Y%)" },
];

const QUICK_ADD_BUTTONS: { type: BlockElement["type"]; label: string; Icon: typeof Type }[] = [
  { type: "list", label: "+ Lista", Icon: ListChecks },
  { type: "carousel", label: "+ Carrusel", Icon: GalleryHorizontalEnd },
  { type: "image", label: "+ Imagen", Icon: ImageIcon },
  { type: "text", label: "+ Texto", Icon: Type },
  { type: "button", label: "+ Botón", Icon: MousePointerClick },
  { type: "card", label: "+ Tarjeta", Icon: LayoutTemplate },
  { type: "shape", label: "+ Forma", Icon: Shapes },
  { type: "badge", label: "+ Etiqueta", Icon: Tag },
  { type: "icon", label: "+ Icono", Icon: Sparkles },
  { type: "video", label: "+ Video", Icon: Video },
  { type: "divider", label: "+ Línea", Icon: Minus },
];

// Qué hace: crea un elemento inicial listo para usar según el tipo básico elegido.
// Para qué: insertar listas, carruseles, imágenes o textos con valores válidos cuando no se elige un preset específico.
// Pasos: genera un identificador único corto y asigna configuración inicial segura para cada tipo.
// Cómo cambiarla: ajusta las opciones por defecto de cualquier elemento aquí.
function makeElement(type: BlockElement["type"]): BlockElement {
  const id = `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "list":
      return {
        id,
        type: "list",
        placement: "flow-bottom",
        widthPct: 100,
        zIndex: 10,
        listConfig: {
          style: "icons",
          layout: "vertical",
          gapPx: 12,
          iconSize: 18,
          iconColor: "#690e13",
          iconBg: "#f5ebd8",
          iconShape: "rounded",
          dividers: true,
          items: [
            { id: "i1", text: "Primer punto de la lista", description: "Descripción opcional", icon: "shield" },
            { id: "i2", text: "Segundo punto con icono", description: "Totalmente personalizable", icon: "scale" },
            { id: "i3", text: "Tercer punto", icon: "circle-check" },
          ],
        },
      };
    case "carousel":
      return {
        id,
        type: "carousel",
        placement: "flow-bottom",
        widthPct: 100,
        zIndex: 10,
        carousel: {
          style: "cards",
          slidesPerView: 2,
          mobileSlidesPerView: 1,
          transition: "slide",
          autoplay: true,
          draggable: true,
          pauseOnHover: true,
          loop: true,
          showArrows: true,
          arrowsPosition: "sides",
          showDots: true,
          dotsStyle: "dots",
          imageLayout: "top",
          contentAlign: "left",
          intervalMs: 4500,
          heightPx: 220,
          gapPx: 18,
          borderRadius: 14,
          shadow: "soft",
          slides: [
            { title: "Elemento 1", text: "Edita título, imagen, color o botón.", buttonLabel: "Consultar", buttonHref: "/contacto" },
            { title: "Elemento 2", text: "Desliza o cambia el estilo cuando quieras.", buttonLabel: "Ver áreas", buttonHref: "/areas-de-practica" },
          ],
        },
      };
    case "image":
      return {
        id,
        type: "image",
        placement: "flow-bottom",
        xPct: 12,
        yPct: 16,
        widthPct: 40,
        heightPx: 220,
        imageFit: "cover",
        borderRadius: 12,
        shadow: "soft",
        zIndex: 12,
      };
    case "button":
      return {
        id,
        type: "button",
        placement: "flow-bottom",
        xPct: 10,
        yPct: 20,
        text: "Nuevo botón",
        href: "/contacto",
        icon: "arrow-up-right",
        iconPosition: "right",
        bgColor: "#690e13",
        color: "#ffffff",
        buttonVariant: "solid",
        borderRadius: 999,
        fontSize: 15,
        fontWeight: "600",
        zIndex: 14,
      };
    case "card":
      return {
        id,
        type: "card",
        placement: "flow-bottom",
        xPct: 12,
        yPct: 16,
        widthPct: 45,
        title: "Tarjeta destacada",
        subtitle: "Subtítulo opcional",
        text: "Describe aquí un beneficio, servicio o información clave.",
        icon: "shield",
        badge: "Destacado",
        buttonLabel: "Conocer más",
        buttonHref: "/contacto",
        bgColor: "#ffffff",
        color: "#201915",
        borderRadius: 14,
        shadow: "soft",
        paddingPx: 22,
        zIndex: 11,
      };
    case "shape":
      return {
        id,
        type: "shape",
        placement: "free",
        xPct: 68,
        yPct: 14,
        widthPx: 180,
        heightPx: 180,
        shapeKind: "circle",
        bgColor: "#c99354",
        opacity: 35,
        borderRadius: 24,
        zIndex: 2,
      };
    case "badge":
      return {
        id,
        type: "badge",
        placement: "flow-top",
        xPct: 10,
        yPct: 10,
        text: "Nuevo aviso",
        icon: "sparkles",
        bgColor: "#c99354",
        color: "#201915",
        fontSize: 12,
        borderRadius: 999,
        zIndex: 14,
      };
    case "video":
      return {
        id,
        type: "video",
        placement: "flow-bottom",
        xPct: 10,
        yPct: 16,
        widthPct: 70,
        heightPx: 320,
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        borderRadius: 14,
        shadow: "soft",
        zIndex: 10,
      };
    case "divider":
      return {
        id,
        type: "divider",
        placement: "flow-bottom",
        widthPct: 100,
        dividerThickness: 2,
        color: "#c99354",
        opacity: 75,
        zIndex: 6,
      };
    case "icon":
      return {
        id,
        type: "icon",
        placement: "flow-top",
        xPct: 10,
        yPct: 10,
        icon: "shield",
        text: "Respaldo legal",
        color: "#c99354",
        fontSize: 28,
        zIndex: 14,
      };
    default:
      return {
        id,
        type: "text",
        placement: "flow-bottom",
        xPct: 10,
        yPct: 14,
        widthPct: 60,
        text: "Nuevo texto editable",
        fontSize: 20,
        fontWeight: "600",
        align: "left",
        zIndex: 14,
      };
  }
}

function elementHumanLabel(el: BlockElement, idx: number) {
  switch (el.type) {
    case "list":
      return `Lista (${el.listConfig?.items?.length ?? 0} ítems)`;
    case "carousel":
      return `Carrusel (${el.carousel?.slides?.length ?? 0} slides)`;
    case "image":
      return `Imagen ${idx + 1}`;
    case "button":
      return el.text || `Botón ${idx + 1}`;
    case "card":
      return el.title || `Tarjeta ${idx + 1}`;
    case "shape":
      return `Forma (${el.shapeKind ?? "rect"})`;
    case "badge":
      return el.text || `Etiqueta ${idx + 1}`;
    case "video":
      return `Video ${idx + 1}`;
    case "divider":
      return "Línea separadora";
    case "spacer":
      return "Espacio vertical";
    case "icon":
      return `Icono: ${el.icon || "shield"}`;
    default:
      return el.text?.slice(0, 26) || `Texto ${idx + 1}`;
  }
}

// Qué hace: edita la configuración visual completa e ítems individuales de un elemento Lista.
// Para qué: que el cliente pueda diseñar listas con checks, iconos variados, numeración, píldoras, tarjetas o timeline y cambiar cada icono o enlace.
// Pasos: actualiza propiedades generales del ListElementConfig y administra cada ListElementItem con VisualIconPicker.
// Cómo cambiarla: agrega nuevas disposiciones o estilos si los incorporas al CSS de la landing.
function ListConfigEditor({
  config,
  onChange,
}: {
  config: ListElementConfig;
  onChange: (next: ListElementConfig) => void;
}) {
  const items = Array.isArray(config.items) ? config.items : [];
  const patch = (partial: Partial<ListElementConfig>) => onChange({ ...config, ...partial });
  const updateItem = (idx: number, partial: Partial<ListElementItem>) => {
    patch({ items: items.map((row, i) => (i === idx ? { ...row, ...partial } : row)) });
  };

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
        <label className="grid gap-1 font-semibold">
          <span>Estilo visual</span>
          <select
            value={config.style ?? "icons"}
            onChange={(e) => patch({ style: e.target.value as ListElementConfig["style"] })}
            className="min-h-touch rounded border border-cms-border bg-white px-2"
          >
            <option value="icons">Iconos por ítem</option>
            <option value="checks">Checks de verificación</option>
            <option value="numbered">Numerada (01, 02...)</option>
            <option value="pills">Píldoras / Etiquetas</option>
            <option value="cards">Tarjetas individuales</option>
            <option value="timeline">Línea de tiempo</option>
            <option value="bullets">Viñetas clásicas</option>
          </select>
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Disposición</span>
          <select
            value={config.layout ?? "vertical"}
            onChange={(e) => patch({ layout: e.target.value as ListElementConfig["layout"] })}
            className="min-h-touch rounded border border-cms-border bg-white px-2"
          >
            <option value="vertical">Vertical</option>
            <option value="horizontal">Fila horizontal</option>
            <option value="grid-2">2 columnas</option>
            <option value="grid-3">3 columnas</option>
          </select>
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Fondo de icono</span>
          <select
            value={config.iconShape ?? "rounded"}
            onChange={(e) => patch({ iconShape: e.target.value as ListElementConfig["iconShape"] })}
            className="min-h-touch rounded border border-cms-border bg-white px-2"
          >
            <option value="rounded">Cuadro suave</option>
            <option value="circle">Círculo</option>
            <option value="none">Sin fondo</option>
          </select>
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Espacio (px)</span>
          <input
            type="number"
            min={0}
            max={48}
            value={config.gapPx ?? 12}
            onChange={(e) => patch({ gapPx: Number(e.target.value) })}
            className="min-h-touch rounded border border-cms-border bg-white px-2"
          />
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Color icono</span>
          <input
            type="color"
            value={config.iconColor || "#690e13"}
            onChange={(e) => patch({ iconColor: e.target.value })}
            className="h-9 w-full rounded border border-cms-border"
          />
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Fondo icono</span>
          <input
            type="color"
            value={config.iconBg || "#f5ebd8"}
            onChange={(e) => patch({ iconBg: e.target.value })}
            className="h-9 w-full rounded border border-cms-border"
          />
        </label>
        <label className="col-span-2 flex min-h-touch items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={Boolean(config.dividers)}
            onChange={(e) => patch({ dividers: e.target.checked })}
          />
          <span>Mostrar líneas divisorias entre elementos</span>
        </label>
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider text-cms-muted">Elementos de la lista ({items.length})</span>
          <button
            type="button"
            onClick={() =>
              patch({
                items: [
                  ...items,
                  { id: `li-${Date.now().toString(36)}`, text: `Nuevo punto ${items.length + 1}`, icon: "check" },
                ],
              })
            }
            className="cms-btn-secondary min-h-touch text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar ítem</span>
          </button>
        </div>

        {items.map((item, iIdx) => (
          <details key={item.id ?? iIdx} open={iIdx === 0} className="rounded-lg border border-cms-border bg-white p-2.5">
            <summary className="flex min-h-touch cursor-pointer items-center justify-between gap-1.5 font-bold">
              <span className="truncate">#{iIdx + 1} · {item.text}</span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={iIdx === 0}
                  onClick={(e) => {
                    e.preventDefault();
                    const next = [...items];
                    [next[iIdx], next[iIdx - 1]] = [next[iIdx - 1], next[iIdx]];
                    patch({ items: next });
                  }}
                  className="grid h-7 w-7 place-items-center rounded border border-cms-border disabled:opacity-30"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={(e) => {
                    e.preventDefault();
                    patch({ items: items.filter((_, k) => k !== iIdx) });
                  }}
                  className="grid h-7 w-7 place-items-center rounded border border-cms-border text-red-700 disabled:opacity-30"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            </summary>

            <div className="mt-2 grid gap-2">
              <VisualIconPicker
                label="Icono del punto"
                value={item.icon ?? "check"}
                onChange={(nextIcon) => updateItem(iIdx, { icon: nextIcon || undefined })}
              />
              <input
                type="text"
                placeholder="Título / texto principal *"
                value={item.text}
                onChange={(e) => updateItem(iIdx, { text: e.target.value })}
                className="min-h-touch rounded border border-cms-border px-2 py-1 font-semibold"
              />
              <input
                type="text"
                placeholder="Descripción opcional"
                value={item.description ?? ""}
                onChange={(e) => updateItem(iIdx, { description: e.target.value || undefined })}
                className="min-h-touch rounded border border-cms-border px-2 py-1"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Etiqueta (ej. Nuevo)"
                  value={item.badge ?? ""}
                  onChange={(e) => updateItem(iIdx, { badge: e.target.value || undefined })}
                  className="min-h-touch rounded border border-cms-border px-2 py-1"
                />
                <input
                  type="text"
                  placeholder="Enlace opcional (/contacto)"
                  value={item.href ?? ""}
                  onChange={(e) => updateItem(iIdx, { href: e.target.value || undefined })}
                  className="min-h-touch rounded border border-cms-border px-2 py-1"
                />
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

// Qué hace: renderiza el inspector completo estilo Canva para agregar elementos predeterminados, editar listas y mover cada pieza.
// Para qué: que el usuario pueda ver predeterminados con miniatura real, insertar al instante y personalizar todo.
// Pasos: alterna entre la galería visual y la lista de elementos activos de la sección con vista en vivo inmediata.
// Cómo cambiarla: agrega nuevos editores por tipo dentro del acordeón de elemento activo.
export function SectionElementsCanvaInspector({
  elements,
  selectedElementId,
  canReadMedia,
  openImagePicker,
  onSelectElement,
  onChange,
  onImageChoice,
}: {
  elements: BlockElement[];
  selectedElementId?: string;
  canReadMedia: boolean;
  openImagePicker: OpenMediaModalFn;
  onSelectElement?: (id: string | null) => void;
  onChange: (next: BlockElement[]) => void;
  onImageChoice: (imagePath: string, selection: ImageSelection) => void;
}) {
  const [subTab, setSubTab] = useState<"presets" | "active">(elements.length > 0 ? "active" : "presets");
  const [expandedId, setExpandedId] = useState<string | null>(selectedElementId ?? elements[0]?.id ?? null);

  useEffect(() => {
    if (selectedElementId) {
      setExpandedId(selectedElementId);
      setSubTab("active");
    }
  }, [selectedElementId]);

  function insertElement(created: BlockElement) {
    const next = [...elements, created];
    onChange(next);
    setExpandedId(created.id);
    setSubTab("active");
    onSelectElement?.(created.id);
    if (created.type === "image" && canReadMedia) {
      const idx = next.length - 1;
      openImagePicker(undefined, (selection) => {
        onImageChoice(`elements.${idx}.imageId`, selection);
        onChange(next.map((el, i) => (i === idx ? { ...el, imageId: selection.mediaId } : el)));
      });
    }
  }

  function addElement(type: BlockElement["type"]) {
    insertElement(makeElement(type));
  }

  function updateElement(index: number, patch: Partial<BlockElement>) {
    onChange(elements.map((el, i) => (i === index ? { ...el, ...patch } : el)));
  }

  function duplicateElement(index: number) {
    const src = elements[index];
    if (!src) return;
    const copy: BlockElement = {
      ...structuredClone(src),
      id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      ...(src.placement === "free" ? { xPct: Math.min(90, (src.xPct ?? 10) + 4), yPct: Math.min(90, (src.yPct ?? 12) + 4) } : {}),
    };
    const next = [...elements.slice(0, index + 1), copy, ...elements.slice(index + 1)];
    onChange(next);
    setExpandedId(copy.id);
    onSelectElement?.(copy.id);
  }

  function moveElement(index: number, offset: number) {
    const target = index + offset;
    if (target < 0 || target >= elements.length) return;
    const next = [...elements];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function removeElement(index: number) {
    const removed = elements[index];
    onChange(elements.filter((_, i) => i !== index));
    if (expandedId === removed?.id) {
      setExpandedId(null);
      onSelectElement?.(null);
    }
  }

  return (
    <div className="grid gap-3.5">
      {/* Sub-pestañas claras: Galería visual de predeterminados vs Elementos en esta sección */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-cms-border bg-cms-surface-alt p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setSubTab("presets")}
          className={`min-h-touch rounded-lg px-2 py-1.5 transition ${
            subTab === "presets" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
          }`}
        >
          Predeterminados (Visual)
        </button>
        <button
          type="button"
          onClick={() => setSubTab("active")}
          className={`min-h-touch rounded-lg px-2 py-1.5 transition ${
            subTab === "active" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
          }`}
        >
          En sección ({elements.length})
        </button>
      </div>

      {subTab === "presets" ? (
        <div className="grid gap-3">
          <p className="text-[11px] leading-snug text-cms-muted">
            Haz clic en cualquier elemento visual para insertarlo de inmediato en esta sección y verlo al instante:
          </p>
          <CanvaPresetElementsGallery onInsert={insertElement} />
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-cms-border bg-cms-surface-alt p-2.5">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-cms-muted">
              Inserción rápida
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_ADD_BUTTONS.map(({ type, label, Icon }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => addElement(type)}
                  className="cms-btn-secondary min-h-touch justify-start px-2.5 text-xs"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-cms-action" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {!elements.length ? (
            <div className="grid gap-2.5 rounded-xl border border-dashed border-cms-border-strong p-5 text-center text-xs text-cms-muted">
              <p>Aún no has agregado elementos extra en esta sección.</p>
              <button
                type="button"
                onClick={() => setSubTab("presets")}
                className="cms-btn-primary mx-auto min-h-touch text-xs"
              >
                Ver galería visual de predeterminados
              </button>
            </div>
          ) : (
            <div className="grid gap-2.5">
              {elements.map((el, idx) => {
                const isOpen = expandedId === el.id;
                const title = elementHumanLabel(el, idx);

                return (
                  <div
                    key={el.id}
                    className={`overflow-hidden rounded-xl border bg-cms-surface ${
                      isOpen ? "border-cms-action ring-1 ring-cms-action/25" : "border-cms-border"
                    }`}
                  >
                    <div className="flex items-center gap-1 bg-cms-surface-alt px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const nextOpen = isOpen ? null : el.id;
                          setExpandedId(nextOpen);
                          onSelectElement?.(nextOpen);
                        }}
                        className="flex min-h-touch flex-1 items-center gap-2 text-left text-xs font-bold text-cms-text"
                      >
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] uppercase text-cms-action ring-1 ring-cms-border">
                          {el.placement === "free" ? "Libre" : "Flujo"}
                        </span>
                        <span className="truncate">{title}</span>
                      </button>
                      <button
                        type="button"
                        title="Duplicar elemento"
                        onClick={() => duplicateElement(idx)}
                        className="grid h-8 w-8 place-items-center rounded-md text-cms-muted hover:bg-white"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Subir elemento ${idx + 1}`}
                        disabled={idx === 0}
                        onClick={() => moveElement(idx, -1)}
                        className="grid h-8 w-8 place-items-center rounded-md text-cms-muted hover:bg-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Bajar elemento ${idx + 1}`}
                        disabled={idx === elements.length - 1}
                        onClick={() => moveElement(idx, 1)}
                        className="grid h-8 w-8 place-items-center rounded-md text-cms-muted hover:bg-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Quitar elemento ${idx + 1}`}
                        onClick={() => removeElement(idx)}
                        className="grid h-8 w-8 place-items-center rounded-md text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {isOpen && (
                      <div className="grid gap-3 border-t border-cms-border p-3 text-xs">
                        <label className="grid gap-1 font-semibold text-cms-text">
                          <span>Ubicación en la sección</span>
                          <select
                            value={el.placement}
                            onChange={(e) => updateElement(idx, { placement: e.target.value as BlockElement["placement"] })}
                            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5 text-xs"
                          >
                            {PLACEMENT_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </label>

                        {el.placement === "free" && (
                          <div className="grid grid-cols-2 gap-2.5 rounded-lg bg-amber-50/70 p-2.5 ring-1 ring-amber-200/70">
                            <p className="col-span-2 text-[11px] text-amber-950">
                              Tip Canva: arrastra este elemento directo en la vista previa (tiene guías doradas al centrar).
                            </p>
                            <label className="grid gap-1 font-semibold">
                              <span>Horizontal X ({Math.round(el.xPct ?? 10)}%)</span>
                              <input
                                type="range"
                                min={0}
                                max={95}
                                value={el.xPct ?? 10}
                                onChange={(e) => updateElement(idx, { xPct: Number(e.target.value) })}
                              />
                            </label>
                            <label className="grid gap-1 font-semibold">
                              <span>Vertical Y ({Math.round(el.yPct ?? 12)}%)</span>
                              <input
                                type="range"
                                min={0}
                                max={95}
                                value={el.yPct ?? 12}
                                onChange={(e) => updateElement(idx, { yPct: Number(e.target.value) })}
                              />
                            </label>
                          </div>
                        )}

                        {el.type === "list" && (
                          <ListConfigEditor
                            config={(el.listConfig ?? { items: [] }) as ListElementConfig}
                            onChange={(nextList) => updateElement(idx, { listConfig: nextList })}
                          />
                        )}

                        {el.type === "carousel" && (
                          <CarouselFullConfigEditor
                            config={(el.carousel ?? { slides: [] }) as CarouselConfig}
                            showStyleSelector
                            canReadMedia={canReadMedia}
                            openImagePicker={openImagePicker}
                            onChange={(nextCarousel) => updateElement(idx, { carousel: nextCarousel })}
                            onSlideImageChoice={(sIdx, selection) =>
                              onImageChoice(`elements.${idx}.carousel.slides.${sIdx}.imageId`, selection)
                            }
                          />
                        )}

                        {(el.type === "image" || el.type === "card") && (
                          <div className="grid gap-2">
                            {el.imageId && canReadMedia && (
                              <img
                                src={`/api/admin/media/${encodeURIComponent(el.imageId)}/file`}
                                alt={el.alt || ""}
                                className="max-h-32 w-full rounded-lg border border-cms-border bg-cms-surface-alt object-contain"
                              />
                            )}
                            {canReadMedia && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openImagePicker(el.imageId, (selection) => {
                                      onImageChoice(`elements.${idx}.imageId`, selection);
                                      updateElement(idx, {
                                        imageId: selection.mediaId,
                                        ...(selection.alt ? { alt: selection.alt } : {}),
                                      });
                                    })
                                  }
                                  className="cms-btn-secondary min-h-touch flex-1 text-xs"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  <span>{el.imageId ? "Cambiar imagen" : "Elegir o subir imagen"}</span>
                                </button>
                                {el.imageId && (
                                  <button
                                    type="button"
                                    onClick={() => updateElement(idx, { imageId: undefined })}
                                    className="cms-btn-secondary min-h-touch text-xs text-red-700"
                                  >
                                    Quitar
                                  </button>
                                )}
                              </div>
                            )}
                            <div className="grid grid-cols-2 gap-2">
                              <label className="grid gap-1 font-semibold">
                                <span>Ajuste</span>
                                <select
                                  value={el.imageFit ?? "cover"}
                                  onChange={(e) => updateElement(idx, { imageFit: e.target.value as "cover" | "contain" })}
                                  className="min-h-touch rounded-lg border border-cms-border px-2 py-1"
                                >
                                  <option value="cover">Recortar</option>
                                  <option value="contain">Completa</option>
                                </select>
                              </label>
                              {el.type === "image" && (
                                <label className="grid gap-1 font-semibold">
                                  <span>Enlace al hacer clic</span>
                                  <input
                                    type="text"
                                    value={el.href ?? ""}
                                    placeholder="/contacto"
                                    onChange={(e) => updateElement(idx, { href: e.target.value || undefined })}
                                    className="min-h-touch rounded-lg border border-cms-border px-2 py-1"
                                  />
                                </label>
                              )}
                            </div>
                          </div>
                        )}

                        {el.type === "card" && (
                          <div className="grid gap-2">
                            <input
                              type="text"
                              placeholder="Título de la tarjeta"
                              value={el.title ?? ""}
                              onChange={(e) => updateElement(idx, { title: e.target.value })}
                              className="min-h-touch rounded-lg border border-cms-border px-2.5 py-1.5 font-semibold"
                            />
                            <input
                              type="text"
                              placeholder="Subtítulo o insignia"
                              value={el.subtitle ?? ""}
                              onChange={(e) => updateElement(idx, { subtitle: e.target.value })}
                              className="min-h-touch rounded-lg border border-cms-border px-2.5 py-1.5"
                            />
                            <textarea
                              rows={2}
                              placeholder="Descripción"
                              value={el.text ?? ""}
                              onChange={(e) => updateElement(idx, { text: e.target.value })}
                              className="rounded-lg border border-cms-border px-2.5 py-2"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Texto botón"
                                value={el.buttonLabel ?? ""}
                                onChange={(e) => updateElement(idx, { buttonLabel: e.target.value })}
                                className="min-h-touch rounded-lg border border-cms-border px-2 py-1"
                              />
                              <input
                                type="text"
                                placeholder="Enlace botón (/contacto)"
                                value={el.buttonHref ?? ""}
                                onChange={(e) => updateElement(idx, { buttonHref: e.target.value })}
                                className="min-h-touch rounded-lg border border-cms-border px-2 py-1"
                              />
                            </div>
                          </div>
                        )}

                        {(el.type === "text" || el.type === "button" || el.type === "icon" || el.type === "badge") && (
                          <label className="grid gap-1 font-semibold">
                            <span>{el.type === "button" ? "Texto del botón" : el.type === "badge" ? "Texto etiqueta" : "Contenido"}</span>
                            {el.type === "text" ? (
                              <textarea
                                rows={3}
                                value={el.text ?? ""}
                                onChange={(e) => updateElement(idx, { text: e.target.value })}
                                className="rounded-lg border border-cms-border px-2.5 py-2"
                              />
                            ) : (
                              <input
                                type="text"
                                value={el.text ?? ""}
                                onChange={(e) => updateElement(idx, { text: e.target.value })}
                                className="min-h-touch rounded-lg border border-cms-border px-2.5 py-1.5"
                              />
                            )}
                          </label>
                        )}

                        {el.type === "video" && (
                          <label className="grid gap-1 font-semibold">
                            <span>URL de YouTube</span>
                            <input
                              type="text"
                              placeholder="https://www.youtube.com/watch?v=..."
                              value={el.videoUrl ?? ""}
                              onChange={(e) => updateElement(idx, { videoUrl: e.target.value })}
                              className="min-h-touch rounded-lg border border-cms-border px-2.5 py-1.5"
                            />
                          </label>
                        )}

                        {el.type === "shape" && (
                          <label className="grid gap-1 font-semibold">
                            <span>Tipo de forma</span>
                            <select
                              value={el.shapeKind ?? "rect"}
                              onChange={(e) => updateElement(idx, { shapeKind: e.target.value as BlockElement["shapeKind"] })}
                              className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5"
                            >
                              <option value="rect">Rectángulo</option>
                              <option value="circle">Círculo</option>
                              <option value="pill">Cápsula / Píldora</option>
                              <option value="ring">Anillo / Marco</option>
                            </select>
                          </label>
                        )}

                        {(el.type === "button" || el.type === "icon" || el.type === "badge" || el.type === "card") && (
                          <VisualIconPicker
                            label="Icono"
                            value={el.icon ?? ""}
                            onChange={(nextIcon) => updateElement(idx, { icon: nextIcon || undefined })}
                          />
                        )}

                        {el.type === "button" && (
                          <div className="grid gap-2">
                            <div className="grid grid-cols-2 gap-2">
                              <label className="grid gap-1 font-semibold">
                                <span>Enlace del botón</span>
                                <input
                                  type="text"
                                  value={el.href ?? ""}
                                  placeholder="/contacto"
                                  onChange={(e) => updateElement(idx, { href: e.target.value })}
                                  className="min-h-touch rounded-lg border border-cms-border px-2 py-1"
                                />
                              </label>
                              <label className="grid gap-1 font-semibold">
                                <span>Estilo</span>
                                <select
                                  value={el.buttonVariant ?? "solid"}
                                  onChange={(e) => updateElement(idx, { buttonVariant: e.target.value as BlockElement["buttonVariant"] })}
                                  className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
                                >
                                  <option value="solid">Sólido</option>
                                  <option value="outline">Contorno</option>
                                  <option value="glass">Cristal</option>
                                  <option value="ghost">Solo texto</option>
                                </select>
                              </label>
                            </div>
                            <label className="flex min-h-touch items-center gap-2 font-medium">
                              <input
                                type="checkbox"
                                checked={Boolean(el.openInNewTab)}
                                onChange={(e) => updateElement(idx, { openInNewTab: e.target.checked })}
                              />
                              <span>Abrir enlace en pestaña nueva</span>
                            </label>
                          </div>
                        )}

                        {el.type !== "carousel" && (
                          <details className="rounded-lg border border-cms-border bg-cms-surface-alt p-2.5" open>
                            <summary className="cursor-pointer font-bold text-cms-text">
                              Diseño visual, medidas y efectos
                            </summary>
                            <div className="mt-2.5 grid gap-2.5">
                              <div className="grid grid-cols-2 gap-2">
                                <label className="grid gap-1 font-semibold">
                                  <span>Ancho ({el.widthPct ?? 40}%)</span>
                                  <input
                                    type="range"
                                    min={10}
                                    max={100}
                                    value={el.widthPct ?? 40}
                                    onChange={(e) => updateElement(idx, { widthPct: Number(e.target.value), widthPx: undefined })}
                                  />
                                </label>
                                <label className="grid gap-1 font-semibold">
                                  <span>Alto (px)</span>
                                  <input
                                    type="number"
                                    min={8}
                                    max={1000}
                                    placeholder="Auto"
                                    value={el.heightPx ?? ""}
                                    onChange={(e) =>
                                      updateElement(idx, { heightPx: e.target.value ? Number(e.target.value) : undefined })
                                    }
                                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                                  />
                                </label>
                                <label className="grid gap-1 font-semibold">
                                  <span>Rotación ({el.rotation ?? 0}°)</span>
                                  <input
                                    type="range"
                                    min={-45}
                                    max={45}
                                    value={el.rotation ?? 0}
                                    onChange={(e) => updateElement(idx, { rotation: Number(e.target.value) })}
                                  />
                                </label>
                                <label className="grid gap-1 font-semibold">
                                  <span>Opacidad ({el.opacity ?? 100}%)</span>
                                  <input
                                    type="range"
                                    min={10}
                                    max={100}
                                    value={el.opacity ?? 100}
                                    onChange={(e) => updateElement(idx, { opacity: Number(e.target.value) })}
                                  />
                                </label>
                              </div>

                              <div className="grid grid-cols-3 gap-2">
                                <label className="grid gap-1 font-semibold">
                                  <span>Color texto</span>
                                  <input
                                    type="color"
                                    value={el.color ?? "#201915"}
                                    onChange={(e) => updateElement(idx, { color: e.target.value })}
                                    className="h-9 w-full rounded border border-cms-border"
                                  />
                                </label>
                                <label className="grid gap-1 font-semibold">
                                  <span>Fondo</span>
                                  <input
                                    type="color"
                                    value={el.bgColor ?? "#ffffff"}
                                    onChange={(e) => updateElement(idx, { bgColor: e.target.value })}
                                    className="h-9 w-full rounded border border-cms-border"
                                  />
                                </label>
                                <label className="grid gap-1 font-semibold">
                                  <span>Borde</span>
                                  <input
                                    type="color"
                                    value={el.borderColor ?? "#c99354"}
                                    onChange={(e) => updateElement(idx, { borderColor: e.target.value })}
                                    className="h-9 w-full rounded border border-cms-border"
                                  />
                                </label>
                              </div>

                              <div className="grid grid-cols-3 gap-2">
                                <label className="grid gap-1 font-semibold">
                                  <span>Grosor borde</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={12}
                                    value={el.borderWidth ?? 0}
                                    onChange={(e) => updateElement(idx, { borderWidth: Number(e.target.value) })}
                                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                                  />
                                </label>
                                <label className="grid gap-1 font-semibold">
                                  <span>Redondeo</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={999}
                                    value={el.borderRadius ?? 8}
                                    onChange={(e) => updateElement(idx, { borderRadius: Number(e.target.value) })}
                                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                                  />
                                </label>
                                <label className="grid gap-1 font-semibold">
                                  <span>Capa (Z)</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={30}
                                    value={el.zIndex ?? 12}
                                    onChange={(e) => updateElement(idx, { zIndex: Number(e.target.value) || 12 })}
                                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                                  />
                                </label>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <label className="grid gap-1 font-semibold">
                                  <span>Sombra</span>
                                  <select
                                    value={el.shadow ?? "none"}
                                    onChange={(e) => updateElement(idx, { shadow: e.target.value as BlockElement["shadow"] })}
                                    className="min-h-touch rounded border border-cms-border bg-white px-2"
                                  >
                                    <option value="none">Ninguna</option>
                                    <option value="soft">Suave</option>
                                    <option value="strong">Fuerte</option>
                                    <option value="glow">Brillo dorado</option>
                                  </select>
                                </label>
                                <label className="grid gap-1 font-semibold">
                                  <span>Animación</span>
                                  <select
                                    value={el.animation ?? "none"}
                                    onChange={(e) => updateElement(idx, { animation: e.target.value as BlockElement["animation"] })}
                                    className="min-h-touch rounded border border-cms-border bg-white px-2"
                                  >
                                    <option value="none">Estática</option>
                                    <option value="fade-in">Aparecer suave</option>
                                    <option value="slide-up">Subir al entrar</option>
                                    <option value="zoom-in">Zoom suave</option>
                                    <option value="float">Flotar continuo</option>
                                  </select>
                                </label>
                              </div>

                              {(el.type === "text" || el.type === "button" || el.type === "card" || el.type === "badge") && (
                                <div className="grid grid-cols-2 gap-2 border-t border-cms-border pt-2">
                                  <label className="grid gap-1 font-semibold">
                                    <span>Tipografía</span>
                                    <select
                                      value={el.fontFamily ?? "montserrat"}
                                      onChange={(e) => updateElement(idx, { fontFamily: e.target.value as FontFamilyKey })}
                                      className="min-h-touch rounded border border-cms-border bg-white px-2"
                                    >
                                      {FONT_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                      ))}
                                    </select>
                                  </label>
                                  <label className="grid gap-1 font-semibold">
                                    <span>Tamaño letra (px)</span>
                                    <input
                                      type="number"
                                      min={10}
                                      max={120}
                                      value={el.fontSize ?? 18}
                                      onChange={(e) => updateElement(idx, { fontSize: Number(e.target.value) || 16 })}
                                      className="min-h-touch rounded border border-cms-border bg-white px-2"
                                    />
                                  </label>
                                  <label className="grid gap-1 font-semibold">
                                    <span>Peso</span>
                                    <select
                                      value={el.fontWeight ?? "600"}
                                      onChange={(e) => updateElement(idx, { fontWeight: e.target.value as BlockElement["fontWeight"] })}
                                      className="min-h-touch rounded border border-cms-border bg-white px-2"
                                    >
                                      <option value="300">Ligera</option>
                                      <option value="400">Normal</option>
                                      <option value="500">Media</option>
                                      <option value="600">Seminegrita</option>
                                      <option value="700">Negrita</option>
                                      <option value="800">Extranegrita</option>
                                    </select>
                                  </label>
                                  <label className="grid gap-1 font-semibold">
                                    <span>Alineación</span>
                                    <select
                                      value={el.align ?? "left"}
                                      onChange={(e) => updateElement(idx, { align: e.target.value as BlockElement["align"] })}
                                      className="min-h-touch rounded border border-cms-border bg-white px-2"
                                    >
                                      <option value="left">Izquierda</option>
                                      <option value="center">Centro</option>
                                      <option value="right">Derecha</option>
                                    </select>
                                  </label>
                                </div>
                              )}
                            </div>
                          </details>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
