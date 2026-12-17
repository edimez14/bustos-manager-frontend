/*
Por qué te di este código: muestra una barra contextual única encima del lienzo que cambia automáticamente según lo que selecciones (texto, forma, botón, imagen, tabla/gráfica/lista/carrusel o sección completa).
Qué lógica usé: inspecciona el destino seleccionado (elemento Canva, ranura de texto nativa, imagen nativa o sección) y renderiza solo las herramientas directas y popovers compactos necesarios en paleta Bustos.
Por qué este enfoque: elimina los inspectores largos y pesados en una columna derecha, replicando la agilidad exacta de la barra superior de Canva para editar fuentes, tamaños, colores sólidos/degradados, bordes, esquinas, lados, efectos, animaciones y capas.
Qué hace paso a paso: recibe los callbacks del estudio activo, mantiene qué popover está abierto y actualiza en vivo el elemento, el texto o la sección con respaldo inmediato de Undo/Redo.
*/
"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Image as ImageIcon,
  Italic,
  Layers,
  Link2,
  Lock,
  Minus,
  Paintbrush,
  Palette,
  PenLine,
  Plus,
  Shapes,
  Sparkles,
  Square,
  Strikethrough,
  Trash2,
  Type,
  Underline,
  Unlock,
  Wand2,
} from "lucide-react";
import {
  FONT_OPTIONS,
  type BlockElement,
  type BlockStyle,
  type FontFamilyKey,
  type NativeBoxOverride,
  type NativeImageOverride,
  type StudioBlock,
  type TextSlotStyle,
} from "./section-builder-types";
import { VisualIconPicker } from "./visual-icon-picker";

const BUSTOS_SWATCHES = [
  "#690e13",
  "#201915",
  "#c99354",
  "#fbf8f3",
  "#ffffff",
  "#4a0b0f",
  "#efe7dc",
  "#3b2e26",
  "#14532d",
  "#1f2937",
];

type ToolbarProps = {
  block: StudioBlock;
  selectedElement?: BlockElement;
  selectedSlot?: { key: string; label: string; style?: TextSlotStyle; text?: string; isButtonOrLink?: boolean; href?: string; childIconKey?: string };
  selectedNativeImage?: { key: string; label: string; override?: NativeImageOverride };
  selectedIconSlot?: { key: string; label: string; value?: string; override?: NativeBoxOverride };
  // código nuevo edizon
  selectedBox?: { key: string; label: string; override?: NativeBoxOverride };
  selectedCarousel?: "hero" | "section" | null;
  autoOpenIconPickerSignal?: number;
  onSelectIconByKey?: (iconKey: string) => void;
  canWrite: boolean;
  onUpdateElement: (elementId: string, patch: Partial<BlockElement>) => void;
  onRemoveElement: (elementId: string) => void;
  onLayerAction: (elementId: string, action: "z-up" | "z-down" | "z-front" | "z-back") => void;
  onUpdateSlotStyle: (slotKey: string, patch: Partial<TextSlotStyle> | null) => void;
  onUpdateNativeImage: (imgKey: string, patch: Partial<NativeImageOverride> | null) => void;
  onUpdateBoxOverride: (boxKey: string, patch: Partial<NativeBoxOverride> | null) => void;
  onUpdateHeroCarouselData: (patch: Record<string, unknown>) => void;
  onOpenHeroCarouselEditor: () => void;
  onOpenElementsDrawer: () => void;
  onUpdateIconOverride: (iconKey: string, icon: string) => void;
  onUpdateSectionStyle: (patch: Partial<BlockStyle> | null) => void;
  onUpdateSectionVariant: (variant: string) => void;
  variants: string[];
  onDetachBackground: () => void;
  onSetElementAsBackground: (element: BlockElement) => void;
  onOpenReplaceImage: () => void;
  onOpenComplexEditor: () => void;
  onOpenSaveTemplate: () => void;
  onPreviewAnimation: (animation: string, elementId?: string) => void;
  onSelectSectionBackground: () => void;
};

type PopoverKey =
  | "color"
  | "text-color"
  | "bg-section"
  | "shape"
  | "border"
  | "spacing"
  | "effects"
  | "anim"
  | "layers"
  | "link"
  | "crop"
  | "icon-pick"
  | "section-typo";

// Qué hace: envuelve cualquier grupo de controles avanzados en un popover flotante limpio debajo de su botón.
// Para qué: evitar llenar la barra superior de inputs abiertos y mantener la ergonomía despejada de Canva.
// Pasos: muestra el contenido cuando openKey coincide con id y provee un botón de cierre automático al fondo.
// Cómo cambiarla: ajusta el ancho máximo o posición si agregas controles más amplios.
function PopoverShell({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-x-3 top-28 z-50 mx-auto max-w-xs rounded-xl border border-cms-border-strong bg-cms-surface p-3.5 shadow-xl sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-1.5 sm:w-72"
      role="dialog"
      aria-label={title}
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-cms-border pb-1.5">
        <span className="text-xs font-bold uppercase tracking-wide text-cms-muted">{title}</span>
        <button
          type="button"
          onClick={onClose}
          className="rounded px-1.5 py-0.5 text-xs font-semibold text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
        >
          Cerrar
        </button>
      </div>
      <div className="grid gap-2.5 text-xs text-cms-text">{children}</div>
    </div>
  );
}

// Qué hace: pinta la paleta de colores Bustos + selector hexadecimal para color sólido o degradado.
// Para qué: reutilizar exactamente el mismo selector visual de color en textos, formas, botones y fondos.
// Pasos: muestra botones circulares de marca, input color nativo y pestaña opcional de degradado + opacidad.
// Cómo cambiarla: modifica BUSTOS_SWATCHES si se añaden colores oficiales nuevos.
function ColorPaletteControl({
  value,
  onChange,
  gradientEnabled,
  gradientFrom,
  gradientTo,
  gradientAngle,
  onGradientChange,
  opacity,
  onOpacityChange,
  allowGradient = false,
}: {
  value?: string;
  onChange: (hex: string) => void;
  gradientEnabled?: boolean;
  gradientFrom?: string;
  gradientTo?: string;
  gradientAngle?: number;
  onGradientChange?: (patch: { enabled?: boolean; from?: string; to?: string; angle?: number }) => void;
  opacity?: number;
  onOpacityChange?: (val: number) => void;
  allowGradient?: boolean;
}) {
  const [tab, setTab] = useState<"solid" | "gradient">(gradientEnabled ? "gradient" : "solid");

  return (
    <div className="grid gap-2.5">
      {allowGradient && onGradientChange && (
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-cms-surface-alt p-1">
          <button
            type="button"
            onClick={() => { setTab("solid"); onGradientChange({ enabled: false }); }}
            className={`rounded-md py-1 text-xs font-semibold ${tab === "solid" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"}`}
          >
            Sólido
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("gradient");
              onGradientChange({
                enabled: true,
                from: gradientFrom || value || "#690e13",
                to: gradientTo || "#c99354",
                angle: gradientAngle ?? 135,
              });
            }}
            className={`rounded-md py-1 text-xs font-semibold ${tab === "gradient" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"}`}
          >
            Degradado
          </button>
        </div>
      )}

      {tab === "solid" || !allowGradient ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            {BUSTOS_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onChange(hex)}
                aria-label={`Color ${hex}`}
                className={`h-6 w-6 rounded-full border transition ${
                  (value || "").toLowerCase() === hex ? "scale-110 ring-2 ring-cms-action ring-offset-1" : "border-cms-border-strong"
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <label className="flex items-center gap-2">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(value || "") ? value : "#690e13"}
              onChange={(ev) => onChange(ev.target.value)}
              className="h-8 w-10 cursor-pointer rounded border border-cms-border bg-transparent p-0.5"
            />
            <input
              type="text"
              value={value ?? ""}
              placeholder="#690e13"
              onChange={(ev) => {
                if (/^#[0-9a-fA-F]{6}$/.test(ev.target.value)) onChange(ev.target.value);
              }}
              className="min-w-0 flex-1 rounded-md border border-cms-border bg-cms-surface-alt px-2 py-1 text-xs font-mono"
            />
          </label>
        </>
      ) : (
        <div className="grid gap-2">
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1">
              <span className="text-[11px] font-medium text-cms-muted">Inicio</span>
              <input
                type="color"
                value={gradientFrom || "#690e13"}
                onChange={(ev) => onGradientChange?.({ enabled: true, from: ev.target.value })}
                className="h-8 w-full cursor-pointer rounded border border-cms-border"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[11px] font-medium text-cms-muted">Fin</span>
              <input
                type="color"
                value={gradientTo || "#c99354"}
                onChange={(ev) => onGradientChange?.({ enabled: true, to: ev.target.value })}
                className="h-8 w-full cursor-pointer rounded border border-cms-border"
              />
            </label>
          </div>
          <label className="grid gap-1">
            <span className="text-[11px] font-medium text-cms-muted">Ángulo: {gradientAngle ?? 135}°</span>
            <input
              type="range"
              min={0}
              max={360}
              value={gradientAngle ?? 135}
              onChange={(ev) => onGradientChange?.({ enabled: true, angle: Number(ev.target.value) })}
              className="accent-cms-action"
            />
          </label>
        </div>
      )}

      {onOpacityChange && (
        <label className="grid gap-1 border-t border-cms-border pt-2">
          <div className="flex items-center justify-between text-[11px] font-medium text-cms-muted">
            <span>Opacidad</span>
            <span>{opacity ?? 100}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            value={opacity ?? 100}
            onChange={(ev) => onOpacityChange(Number(ev.target.value))}
            className="accent-cms-action"
          />
        </label>
      )}
    </div>
  );
}

// Qué hace: renderiza la barra contextual dinámica arriba del lienzo según el elemento o sección seleccionados.
// Para qué: dar acceso en 1 clic a tipografía, colores, bordes, formas, capas, animaciones y edición profunda.
// Pasos: determina el modo activo (texto, forma/botón, imagen, widget complejo o sección) y muestra sus botones.
// Cómo cambiarla: agrega nuevas categorías de barra si incorporas más tipos de elementos interactivos.
export function CanvaContextualTopToolbar({
  block,
  selectedElement,
  selectedSlot,
  selectedNativeImage,
  selectedIconSlot,
  selectedBox,
  selectedCarousel,
  autoOpenIconPickerSignal,
  onSelectIconByKey,
  canWrite,
  onUpdateElement,
  onRemoveElement,
  onLayerAction,
  onUpdateSlotStyle,
  onUpdateNativeImage,
  onUpdateBoxOverride,
  onUpdateHeroCarouselData,
  onOpenHeroCarouselEditor,
  onOpenElementsDrawer,
  onUpdateIconOverride,
  onUpdateSectionStyle,
  onUpdateSectionVariant,
  variants,
  onDetachBackground,
  onSetElementAsBackground,
  onOpenReplaceImage,
  onOpenComplexEditor,
  onOpenSaveTemplate,
  onPreviewAnimation,
  onSelectSectionBackground,
}: ToolbarProps) {
  const [openPop, setOpenPop] = useState<PopoverKey | null>(null);
  const togglePop = (key: PopoverKey) => setOpenPop((prev) => (prev === key ? null : key));

  // código nuevo edizon: abre automáticamente el catálogo de iconos tras doble clic o pulsar "Cambiar icono"
  useEffect(() => {
    if (autoOpenIconPickerSignal && selectedIconSlot) {
      setOpenPop("icon-pick");
    }
  }, [autoOpenIconPickerSignal, selectedIconSlot?.key]);

  const btnBase = "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition border border-transparent hover:bg-cms-surface-alt text-cms-text disabled:opacity-45 shrink-0";
  const btnActive = "bg-cms-action/12 text-cms-action border-cms-action/30";
  // código nuevo edizon: botón compacto en todos los modos para volver de inmediato al fondo de la sección
  const backToSectionBtn = (
    <button
      type="button"
      onClick={() => { setOpenPop(null); onSelectSectionBackground(); }}
      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2 py-1 text-[11px] font-bold text-cms-text hover:border-cms-action hover:text-cms-action"
      title="Volver a seleccionar el fondo de esta sección (Esc)"
    >
      ← Fondo
    </button>
  );

  // código nuevo edizon
  // 0. MODO ICONO NATIVO (cambiar por otro icono, color, tamaño, fondo/borde, capas y movimiento)
  if (!selectedElement && !selectedSlot && !selectedNativeImage && selectedIconSlot) {
    const icOv = selectedIconSlot.override ?? {};
    const icSize = Math.round(icOv.widthPx ?? icOv.heightPx ?? 18);
    const patchIc = (p: Partial<NativeBoxOverride>) => onUpdateBoxOverride(selectedIconSlot.key, p);
    return (
      <div className="relative flex flex-wrap items-center gap-1.5 border-b border-cms-border bg-cms-surface px-3 py-1.5">
        {backToSectionBtn}
        <span className="inline-flex items-center gap-1 rounded-md bg-cms-surface-alt px-2 py-1 text-[11px] font-bold text-cms-action">
          <Sparkles className="h-3.5 w-3.5" /> {selectedIconSlot.label}
        </span>
        <div className="relative">
          <button type="button" disabled={!canWrite} onClick={() => togglePop("icon-pick")} className="inline-flex items-center gap-1.5 rounded-lg bg-cms-action px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
            Cambiar icono (103 disponibles)
          </button>
          <PopoverShell open={openPop === "icon-pick"} onClose={() => setOpenPop(null)} title="Elegir icono de reemplazo">
            <VisualIconPicker
              label="Elige un icono o busca"
              value={selectedIconSlot.value ?? ""}
              onChange={(nextIcon) => {
                onUpdateIconOverride(selectedIconSlot.key, nextIcon);
                setOpenPop(null);
              }}
            />
          </PopoverShell>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("text-color")} className={btnBase}>
            <span className="h-3.5 w-3.5 rounded-full border border-cms-border-strong" style={{ backgroundColor: icOv.color || "#c99354" }} />
            Color
          </button>
          <PopoverShell open={openPop === "text-color"} onClose={() => setOpenPop(null)} title="Color del icono">
            <ColorPaletteControl
              value={icOv.color || "#c99354"}
              onChange={(hex) => patchIc({ color: hex })}
            />
          </PopoverShell>
        </div>

        <div className="inline-flex items-center rounded-lg border border-cms-border bg-cms-surface-alt">
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => {
              const nextSz = Math.max(12, icSize - 4);
              patchIc({ widthPx: nextSz, heightPx: nextSz });
            }}
            className="px-2 py-1.5 text-cms-text hover:bg-cms-surface"
            aria-label="Reducir tamaño de icono"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="w-10 text-center text-xs font-semibold tabular-nums">{icSize}px</span>
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => {
              const nextSz = Math.min(120, icSize + 4);
              patchIc({ widthPx: nextSz, heightPx: nextSz });
            }}
            className="px-2 py-1.5 text-cms-text hover:bg-cms-surface"
            aria-label="Aumentar tamaño de icono"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("color")} className={btnBase}>Fondo / Borde</button>
          <PopoverShell open={openPop === "color"} onClose={() => setOpenPop(null)} title="Fondo y borde del icono">
            <ColorPaletteControl
              value={icOv.bgColor || "#690e13"}
              onChange={(hex) => patchIc({ bgColor: hex })}
              opacity={icOv.opacity}
              onOpacityChange={(val) => patchIc({ opacity: val })}
            />
            <label className="grid gap-1 border-t border-cms-border pt-2">
              <span>Relleno interior: {icOv.paddingPx ?? 0}px</span>
              <input type="range" min={0} max={32} value={icOv.paddingPx ?? 0} onChange={(e) => patchIc({ paddingPx: Number(e.target.value) })} className="accent-cms-action" />
            </label>
            <label className="grid gap-1">
              <span>Redondeo: {icOv.borderRadius ?? 0}px</span>
              <input type="range" min={0} max={999} value={icOv.borderRadius ?? 0} onChange={(e) => patchIc({ borderRadius: Number(e.target.value) })} className="accent-cms-action" />
            </label>
            <label className="grid gap-1">
              <span>Grosor borde: {icOv.borderWidth ?? 0}px</span>
              <input type="range" min={0} max={10} value={icOv.borderWidth ?? 0} onChange={(e) => patchIc({ borderWidth: Number(e.target.value) })} className="accent-cms-action" />
            </label>
          </PopoverShell>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("layers")} className={btnBase}><Layers className="h-3.5 w-3.5" /> Posición</button>
          <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Capas y movimiento">
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => patchIc({ zIndex: 25 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al frente</button>
              <button type="button" onClick={() => patchIc({ zIndex: 0 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al fondo</button>
            </div>
            <button type="button" onClick={() => patchIc({ tx: 0, ty: 0, rotation: 0 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold text-cms-action">
              Centrar posición original
            </button>
          </PopoverShell>
        </div>

        <button type="button" onClick={() => patchIc({ hidden: true })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
          <Trash2 className="h-3.5 w-3.5" /> Ocultar
        </button>
        {(selectedIconSlot.value || Object.keys(icOv).length > 0) && (
          <button
            type="button"
            onClick={() => {
              onUpdateIconOverride(selectedIconSlot.key, "");
              onUpdateBoxOverride(selectedIconSlot.key, null);
            }}
            className="ml-auto text-xs font-semibold text-cms-muted underline hover:text-cms-action"
          >
            Restablecer
          </button>
        )}
      </div>
    );
  }

  // código nuevo edizon
  // 0B. MODO CARRUSEL DEL HERO (controles en vivo + acceso directo a ítems y enlaces)
  if (!selectedElement && !selectedSlot && !selectedNativeImage && !selectedIconSlot && selectedCarousel === "hero") {
    const heroStyle = typeof block.data.carouselStyle === "string" ? block.data.carouselStyle : "ticker";
    const heroSpeed = typeof block.data.carouselSpeedMs === "number" ? block.data.carouselSpeedMs : 4500;
    const carOv = block.boxOverrides?.carousel ?? {};
    return (
      <div className="relative flex flex-wrap items-center gap-1.5 border-b border-cms-border bg-cms-surface px-3 py-1.5">
        {backToSectionBtn}
        <span className="inline-flex items-center gap-1 rounded-md bg-cms-surface-alt px-2 py-1 text-[11px] font-bold text-cms-action">
          <Sparkles className="h-3.5 w-3.5" /> Carrusel
        </span>

        <select
          aria-label="Estilo del carrusel del Hero"
          value={heroStyle}
          onChange={(e) => onUpdateHeroCarouselData({ carouselStyle: e.target.value, carouselEnabled: true })}
          className="h-8 rounded-lg border border-cms-border bg-cms-surface-alt px-2 text-xs font-semibold"
        >
          <option value="ticker">Rotativo clásico</option>
          <option value="ticker-pill">Pastilla elegante</option>
          <option value="cards">Tarjetas deslizables</option>
          <option value="images">Carrusel de imágenes</option>
          <option value="split">Dividido imagen + texto</option>
          <option value="marquee">Cinta continua (Marquee)</option>
          <option value="coverflow">Escaparate central</option>
        </select>

        <select
          aria-label="Velocidad de rotación"
          value={heroSpeed}
          onChange={(e) => onUpdateHeroCarouselData({ carouselSpeedMs: Number(e.target.value) })}
          className="h-8 rounded-lg border border-cms-border bg-cms-surface-alt px-2 text-xs font-semibold"
        >
          <option value={1500}>1.5s Rápido</option>
          <option value={2500}>2.5s Dinámico</option>
          <option value={3500}>3.5s Fluido</option>
          <option value={4500}>4.5s Normal</option>
          <option value={6000}>6.0s Pausado</option>
          <option value={8000}>8.0s Lento</option>
        </select>

        <button type="button" onClick={() => onUpdateHeroCarouselData({ carouselAutoplay: block.data.carouselAutoplay === false })} className={`${btnBase} ${block.data.carouselAutoplay !== false ? btnActive : ""}`}>
          Autoplay
        </button>
        <button type="button" onClick={() => onUpdateHeroCarouselData({ carouselShowArrows: !block.data.carouselShowArrows })} className={`${btnBase} ${block.data.carouselShowArrows ? btnActive : ""}`}>
          Flechas
        </button>
        <button type="button" onClick={() => onUpdateHeroCarouselData({ carouselShowDots: !block.data.carouselShowDots })} className={`${btnBase} ${block.data.carouselShowDots ? btnActive : ""}`}>
          Puntos
        </button>
        <button type="button" onClick={() => onUpdateHeroCarouselData({ carouselShowPause: block.data.carouselShowPause === false })} className={`${btnBase} ${block.data.carouselShowPause !== false ? btnActive : ""}`}>
          Pausa
        </button>
        <button type="button" onClick={() => onUpdateHeroCarouselData({ carouselDraggable: block.data.carouselDraggable === false })} className={`${btnBase} ${block.data.carouselDraggable !== false ? btnActive : ""}`}>
          Deslizar
        </button>

        <div className="relative">
          <button type="button" onClick={() => togglePop("color")} className={btnBase}>
            <Palette className="h-3.5 w-3.5" /> Colores y tamaño
          </button>
          <PopoverShell open={openPop === "color"} onClose={() => setOpenPop(null)} title="Estilo del carrusel">
            <label className="flex items-center justify-between">
              <span>Color texto</span>
              <input type="color" value={typeof block.data.carouselColor === "string" ? block.data.carouselColor : "#c99354"} onChange={(e) => onUpdateHeroCarouselData({ carouselColor: e.target.value })} className="h-7 w-10 rounded border" />
            </label>
            <label className="flex items-center justify-between">
              <span>Fondo / pastilla</span>
              <input type="color" value={typeof block.data.carouselBg === "string" ? block.data.carouselBg : "#470a10"} onChange={(e) => onUpdateHeroCarouselData({ carouselBg: e.target.value })} className="h-7 w-10 rounded border" />
            </label>
            <label className="grid gap-1">
              <span>Tamaño letra: {typeof block.data.carouselFontSize === "number" ? block.data.carouselFontSize : 15}px</span>
              <input type="range" min={11} max={34} value={typeof block.data.carouselFontSize === "number" ? block.data.carouselFontSize : 15} onChange={(e) => onUpdateHeroCarouselData({ carouselFontSize: Number(e.target.value) })} className="accent-cms-action" />
            </label>
          </PopoverShell>
        </div>

        <button type="button" disabled={!canWrite} onClick={onOpenHeroCarouselEditor} className="inline-flex items-center gap-1.5 rounded-lg bg-cms-action px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
          <PenLine className="h-3.5 w-3.5" /> Editar textos, fotos y enlaces
        </button>

        <div className="relative">
          <button type="button" onClick={() => togglePop("layers")} className={btnBase}><Layers className="h-3.5 w-3.5" /> Capas</button>
          <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Posición y capas">
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => onUpdateBoxOverride("carousel", { zIndex: 25 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al frente</button>
              <button type="button" onClick={() => onUpdateBoxOverride("carousel", { zIndex: 0 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al fondo</button>
            </div>
            {(carOv.tx || carOv.ty || carOv.rotation) && (
              <button type="button" onClick={() => onUpdateBoxOverride("carousel", null)} className="rounded border border-cms-border px-2 py-1.5 font-semibold text-cms-action">
                Centrar posición
              </button>
            )}
          </PopoverShell>
        </div>

        <button type="button" onClick={() => onUpdateHeroCarouselData({ carouselEnabled: false })} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
          <Trash2 className="h-3.5 w-3.5" /> Ocultar
        </button>
      </div>
    );
  }

  // código nuevo edizon
  // 0C. MODO PANEL, TARJETA O CAJA NATIVA (ej. cuadro vinotinto .hero-copy, tarjetas de servicios o marcas)
  if (!selectedElement && !selectedSlot && !selectedNativeImage && !selectedIconSlot && !selectedCarousel && selectedBox) {
    const boxOv = selectedBox.override ?? {};
    const patchBox = (p: Partial<NativeBoxOverride>) => onUpdateBoxOverride(selectedBox.key, p);
    return (
      <div className="relative flex flex-wrap items-center gap-1.5 border-b border-cms-border bg-cms-surface px-3 py-1.5">
        {backToSectionBtn}
        <span className="inline-flex items-center gap-1 rounded-md bg-cms-surface-alt px-2 py-1 text-[11px] font-bold text-cms-action">
          <Square className="h-3.5 w-3.5" /> {selectedBox.label}
        </span>

        <div className="relative">
          <button type="button" onClick={() => togglePop("color")} className={btnBase}>
            <Palette className="h-3.5 w-3.5 text-cms-action" />
            <span className="h-3.5 w-3.5 rounded-full border border-cms-border-strong" style={{ backgroundColor: boxOv.transparentBg ? "transparent" : (boxOv.bgColor || "#690e13") }} />
            Fondo y transparencia
          </button>
          <PopoverShell open={openPop === "color"} onClose={() => setOpenPop(null)} title="Fondo de este panel">
            <ColorPaletteControl
              value={boxOv.bgColor || "#690e13"}
              onChange={(hex) => patchBox({ bgColor: hex, bgGradientFrom: undefined, bgGradientTo: undefined, transparentBg: false })}
              allowGradient
              gradientEnabled={Boolean(boxOv.bgGradientFrom && boxOv.bgGradientTo)}
              gradientFrom={boxOv.bgGradientFrom}
              gradientTo={boxOv.bgGradientTo}
              gradientAngle={boxOv.bgGradientAngle}
              onGradientChange={({ enabled, from, to, angle }) => {
                if (enabled === false) {
                  patchBox({ bgGradientFrom: undefined, bgGradientTo: undefined, transparentBg: false });
                } else {
                  patchBox({
                    transparentBg: false,
                    bgGradientFrom: from ?? boxOv.bgGradientFrom ?? "#690e13",
                    bgGradientTo: to ?? boxOv.bgGradientTo ?? "#c99354",
                    bgGradientAngle: angle ?? boxOv.bgGradientAngle ?? 135,
                  });
                }
              }}
              opacity={boxOv.opacity}
              onOpacityChange={(val) => patchBox({ opacity: val })}
            />
            <div className="grid gap-1 border-t border-cms-border pt-2">
              <button
                type="button"
                onClick={() => patchBox({ transparentBg: true, bgColor: undefined, bgGradientFrom: undefined, bgGradientTo: undefined })}
                className="rounded-lg border border-cms-action/30 bg-cms-action/10 px-2.5 py-1.5 font-semibold text-cms-action"
              >
                Quitar fondo (Transparente)
              </button>
              <button
                type="button"
                onClick={() => patchBox({ transparentBg: false, bgColor: undefined, bgGradientFrom: undefined, bgGradientTo: undefined })}
                className="rounded-lg border border-cms-border px-2.5 py-1 text-left font-semibold text-cms-muted"
              >
                Restaurar color original del diseño
              </button>
            </div>
          </PopoverShell>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("border")} className={btnBase}>Borde, esquinas y relleno</button>
          <PopoverShell open={openPop === "border"} onClose={() => setOpenPop(null)} title="Borde y espacio interior">
            <div className="grid grid-cols-4 gap-1">
              {(["none", "solid", "dashed", "dotted"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => patchBox({ borderStyle: st, ...(st !== "none" && !boxOv.borderWidth ? { borderWidth: 2 } : {}) })}
                  className={`rounded border py-1 font-semibold ${(boxOv.borderStyle ?? (boxOv.borderWidth ? "solid" : "none")) === st ? "border-cms-action text-cms-action" : "border-cms-border"}`}
                >
                  {st === "none" ? "Sin" : st === "solid" ? "Línea" : st === "dashed" ? "Guion" : "Punto"}
                </button>
              ))}
            </div>
            <label className="grid gap-1">
              <span>Grosor borde: {boxOv.borderWidth ?? 0}px</span>
              <input type="range" min={0} max={16} value={boxOv.borderWidth ?? 0} onChange={(e) => patchBox({ borderWidth: Number(e.target.value), borderStyle: boxOv.borderStyle === "none" ? "solid" : (boxOv.borderStyle ?? "solid") })} className="accent-cms-action" />
            </label>
            <label className="flex items-center justify-between">
              <span>Color borde</span>
              <input type="color" value={boxOv.borderColor || "#c99354"} onChange={(e) => patchBox({ borderColor: e.target.value })} className="h-7 w-10 rounded border" />
            </label>
            <label className="grid gap-1">
              <span>Redondeo: {boxOv.borderRadius ?? 0}px</span>
              <input type="range" min={0} max={120} value={boxOv.borderRadius ?? 0} onChange={(e) => patchBox({ borderRadius: Number(e.target.value) })} className="accent-cms-action" />
            </label>
            <label className="grid gap-1">
              <span>Relleno interno (padding): {boxOv.paddingPx ?? 32}px</span>
              <input type="range" min={0} max={120} value={boxOv.paddingPx ?? 32} onChange={(e) => patchBox({ paddingPx: Number(e.target.value) })} className="accent-cms-action" />
            </label>
          </PopoverShell>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("layers")} className={btnBase}><Layers className="h-3.5 w-3.5" /> Capas y posición</button>
          <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Orden y ubicación">
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => patchBox({ zIndex: 25 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al frente</button>
              <button type="button" onClick={() => patchBox({ zIndex: 0 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Detrás de todo</button>
              <button type="button" onClick={() => patchBox({ zIndex: Math.min(40, (boxOv.zIndex ?? 2) + 2) })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Subir capa</button>
              <button type="button" onClick={() => patchBox({ zIndex: Math.max(0, (boxOv.zIndex ?? 2) - 2) })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Bajar capa</button>
            </div>
            <button type="button" onClick={() => patchBox({ tx: 0, ty: 0, rotation: 0, widthPx: undefined, heightPx: undefined })} className="rounded border border-cms-border px-2 py-1.5 font-semibold text-cms-action">
              Centrar y restaurar tamaño
            </button>
          </PopoverShell>
        </div>

        <button type="button" onClick={() => patchBox({ hidden: true })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
          <Trash2 className="h-3.5 w-3.5" /> Ocultar
        </button>
        <button type="button" onClick={() => onUpdateBoxOverride(selectedBox.key, null)} className="ml-auto text-xs font-semibold text-cms-muted underline">
          Restablecer
        </button>
      </div>
    );
  }

  // 1. MODO TEXTO (elemento texto/badge O ranura de texto nativa en el lienzo)
  const isTextElement = selectedElement && (selectedElement.type === "text" || selectedElement.type === "badge");
  const isSlotText = !selectedElement && Boolean(selectedSlot);

  if (isTextElement || isSlotText) {
    const activeFont = isTextElement ? selectedElement!.fontFamily : selectedSlot!.style?.fontFamily;
    const activeSize = isTextElement ? (selectedElement!.fontSize ?? 18) : (selectedSlot!.style?.fontSize ?? 18);
    const activeColor = isTextElement ? selectedElement!.color : selectedSlot!.style?.color;
    const activeBold = isTextElement ? selectedElement!.fontWeight === "700" || selectedElement!.fontWeight === "800" : selectedSlot!.style?.fontWeight === "700";
    const activeItalic = isTextElement ? selectedElement!.fontStyle === "italic" : selectedSlot!.style?.fontStyle === "italic";
    const activeDec = isTextElement ? selectedElement!.textDecoration : selectedSlot!.style?.textDecoration;
    const activeCaps = isTextElement ? selectedElement!.textTransform === "uppercase" : selectedSlot!.style?.textTransform === "uppercase";
    const activeAlign = isTextElement ? selectedElement!.align : selectedSlot!.style?.align;
    const activeLineHeight = isTextElement ? (selectedElement!.lineHeight ?? 1.45) : (selectedSlot!.style?.lineHeight ?? 1.45);
    const activeLetterSpacing = isTextElement ? (selectedElement!.letterSpacing ?? 0) : (selectedSlot!.style?.letterSpacing ?? 0);
    const activeEffect = isTextElement ? selectedElement!.textEffect : selectedSlot!.style?.textEffect;
    const activeEffectColor = isTextElement ? selectedElement!.textEffectColor : selectedSlot!.style?.textEffectColor;
    const activeAnim = isTextElement ? selectedElement!.animation : selectedSlot!.style?.animation;

    const patchText = (patch: Partial<TextSlotStyle> & Partial<BlockElement>) => {
      if (isTextElement && selectedElement) {
        onUpdateElement(selectedElement.id, patch);
      } else if (selectedSlot) {
        onUpdateSlotStyle(selectedSlot.key, patch as Partial<TextSlotStyle>);
      }
    };

    return (
      <div className="relative flex flex-wrap items-center gap-1 border-b border-cms-border bg-cms-surface px-3 py-1.5">
        {backToSectionBtn}
        <span className="mr-1 inline-flex items-center gap-1 rounded-md bg-cms-surface-alt px-2 py-1 text-[11px] font-bold text-cms-action">
          <Type className="h-3.5 w-3.5" />
          {isTextElement ? "Texto libre" : selectedSlot?.label || "Texto"}
        </span>

        <select
          aria-label="Tipo de letra"
          disabled={!canWrite}
          value={activeFont ?? ""}
          onChange={(ev) => patchText({ fontFamily: (ev.target.value || undefined) as FontFamilyKey | undefined })}
          className="h-8 max-w-[165px] rounded-lg border border-cms-border bg-cms-surface-alt px-2 text-xs font-medium text-cms-text"
        >
          <option value="">Fuente del sitio</option>
          {FONT_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>

        <div className="inline-flex items-center rounded-lg border border-cms-border bg-cms-surface-alt">
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => patchText({ fontSize: Math.max(10, activeSize - 2) })}
            className="px-2 py-1.5 text-cms-text hover:bg-cms-surface"
            aria-label="Reducir tamaño de texto"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="w-8 text-center text-xs font-semibold tabular-nums">{activeSize}</span>
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => patchText({ fontSize: Math.min(120, activeSize + 2) })}
            className="px-2 py-1.5 text-cms-text hover:bg-cms-surface"
            aria-label="Aumentar tamaño de texto"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("text-color")} className={btnBase} title="Color del texto">
            <span className="grid place-items-center text-sm font-bold leading-none">A</span>
            <span className="h-1.5 w-4 rounded-full border border-cms-border" style={{ backgroundColor: activeColor || "#201915" }} />
          </button>
          <PopoverShell open={openPop === "text-color"} onClose={() => setOpenPop(null)} title="Color del texto">
            <ColorPaletteControl
              value={activeColor || "#201915"}
              onChange={(hex) => patchText({ color: hex })}
            />
          </PopoverShell>
        </div>

        <button
          type="button"
          disabled={!canWrite}
          onClick={() => patchText({ fontWeight: activeBold ? "400" : "700" })}
          className={`${btnBase} ${activeBold ? btnActive : ""}`}
          title="Negrita"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canWrite}
          onClick={() => patchText({ fontStyle: activeItalic ? "normal" : "italic" })}
          className={`${btnBase} ${activeItalic ? btnActive : ""}`}
          title="Cursiva"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canWrite}
          onClick={() => patchText({ textDecoration: activeDec === "underline" ? "none" : "underline" })}
          className={`${btnBase} ${activeDec === "underline" ? btnActive : ""}`}
          title="Subrayado"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canWrite}
          onClick={() => patchText({ textDecoration: activeDec === "line-through" ? "none" : "line-through" })}
          className={`${btnBase} ${activeDec === "line-through" ? btnActive : ""}`}
          title="Tachado"
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canWrite}
          onClick={() => patchText({ textTransform: activeCaps ? "none" : "uppercase" })}
          className={`${btnBase} ${activeCaps ? btnActive : ""}`}
          title="Mayúsculas"
        >
          aA
        </button>

        <div className="inline-flex items-center rounded-lg border border-cms-border">
          {(["left", "center", "right"] as const).map((al) => (
            <button
              key={al}
              type="button"
              disabled={!canWrite}
              onClick={() => patchText({ align: al })}
              className={`p-1.5 ${activeAlign === al ? "bg-cms-action/15 text-cms-action" : "text-cms-muted hover:text-cms-text"}`}
              aria-label={`Alinear ${al}`}
            >
              {al === "left" ? <AlignLeft className="h-3.5 w-3.5" /> : al === "center" ? <AlignCenter className="h-3.5 w-3.5" /> : <AlignRight className="h-3.5 w-3.5" />}
            </button>
          ))}
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("spacing")} className={btnBase}>
            Espaciado <ChevronDown className="h-3 w-3" />
          </button>
          <PopoverShell open={openPop === "spacing"} onClose={() => setOpenPop(null)} title="Espaciado de texto">
            <label className="grid gap-1">
              <span>Interlineado: {activeLineHeight}</span>
              <input type="range" min={0.9} max={2.4} step={0.05} value={activeLineHeight} onChange={(e) => patchText({ lineHeight: Number(e.target.value) })} className="accent-cms-action" />
            </label>
            <label className="grid gap-1">
              <span>Espacio entre letras: {activeLetterSpacing}px</span>
              <input type="range" min={-1} max={12} step={0.5} value={activeLetterSpacing} onChange={(e) => patchText({ letterSpacing: Number(e.target.value) })} className="accent-cms-action" />
            </label>
          </PopoverShell>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("effects")} className={`${btnBase} ${activeEffect && activeEffect !== "none" ? btnActive : ""}`}>
            <Wand2 className="h-3.5 w-3.5" /> Efectos
          </button>
          <PopoverShell open={openPop === "effects"} onClose={() => setOpenPop(null)} title="Efectos de texto">
            <div className="grid grid-cols-3 gap-1.5">
              {(["none", "shadow", "lift", "hollow", "highlight", "neon"] as const).map((eff) => (
                <button
                  key={eff}
                  type="button"
                  onClick={() => patchText({ textEffect: eff })}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold capitalize ${activeEffect === eff ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}
                >
                  {eff === "none" ? "Normal" : eff === "shadow" ? "Sombra" : eff === "lift" ? "Elevado" : eff === "hollow" ? "Contorno" : eff === "highlight" ? "Resaltado" : "Neón"}
                </button>
              ))}
            </div>
            {activeEffect && activeEffect !== "none" && (
              <label className="flex items-center justify-between pt-1">
                <span>Color del efecto</span>
                <input type="color" value={activeEffectColor || "#c99354"} onChange={(e) => patchText({ textEffectColor: e.target.value })} className="h-7 w-10 rounded border border-cms-border" />
              </label>
            )}
          </PopoverShell>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("anim")} className={`${btnBase} ${activeAnim && activeAnim !== "none" ? btnActive : ""}`}>
            <Sparkles className="h-3.5 w-3.5" /> Animar
          </button>
          <PopoverShell open={openPop === "anim"} onClose={() => setOpenPop(null)} title="Animación del texto">
            <div className="grid grid-cols-2 gap-1.5">
              {(["none", "fade-in", "slide-up", "zoom-in"] as const).map((anim) => (
                <button
                  key={anim}
                  type="button"
                  onClick={() => {
                    patchText({ animation: anim });
                    onPreviewAnimation(anim, selectedElement?.id);
                  }}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold ${activeAnim === anim ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}
                >
                  {anim === "none" ? "Sin animación" : anim === "fade-in" ? "Aparecer" : anim === "slide-up" ? "Subir" : "Acercar"}
                </button>
              ))}
            </div>
          </PopoverShell>
        </div>

        {isTextElement && selectedElement && (
          <>
            <div className="relative">
              <button type="button" onClick={() => togglePop("layers")} className={btnBase}>
                <Layers className="h-3.5 w-3.5" /> Posición
              </button>
              <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Capas y posición">
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-front")} className="rounded border border-cms-border px-2 py-1.5 font-semibold hover:bg-cms-surface-alt">Traer al frente</button>
                  <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-back")} className="rounded border border-cms-border px-2 py-1.5 font-semibold hover:bg-cms-surface-alt">Enviar al fondo</button>
                  <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-up")} className="rounded border border-cms-border px-2 py-1.5 font-semibold hover:bg-cms-surface-alt">Subir capa</button>
                  <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-down")} className="rounded border border-cms-border px-2 py-1.5 font-semibold hover:bg-cms-surface-alt">Bajar capa</button>
                </div>
              </PopoverShell>
            </div>
            <button type="button" onClick={() => onUpdateElement(selectedElement.id, { locked: !selectedElement.locked })} className={btnBase} title="Bloquear">
              {selectedElement.locked ? <Lock className="h-3.5 w-3.5 text-cms-action" /> : <Unlock className="h-3.5 w-3.5" />}
            </button>
            <button type="button" onClick={() => onRemoveElement(selectedElement.id)} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
              <Trash2 className="h-3.5 w-3.5" /> Quitar
            </button>
          </>
        )}
        {isSlotText && selectedSlot && (
          <>
            <div className="relative">
              <button type="button" onClick={() => togglePop("color")} className={btnBase}>Relleno / Fondo</button>
              <PopoverShell open={openPop === "color"} onClose={() => setOpenPop(null)} title="Fondo sólido o degradado">
                <ColorPaletteControl
                  value={selectedSlot.style?.bgColor || "#690e13"}
                  onChange={(hex) => patchText({ bgColor: hex, bgGradientFrom: undefined, bgGradientTo: undefined })}
                  allowGradient
                  gradientEnabled={Boolean(selectedSlot.style?.bgGradientFrom && selectedSlot.style?.bgGradientTo)}
                  gradientFrom={selectedSlot.style?.bgGradientFrom}
                  gradientTo={selectedSlot.style?.bgGradientTo}
                  gradientAngle={selectedSlot.style?.bgGradientAngle}
                  onGradientChange={({ enabled, from, to, angle }) => {
                    if (enabled === false) patchText({ bgGradientFrom: undefined, bgGradientTo: undefined });
                    else patchText({
                      bgGradientFrom: from ?? selectedSlot.style?.bgGradientFrom ?? "#690e13",
                      bgGradientTo: to ?? selectedSlot.style?.bgGradientTo ?? "#c99354",
                      bgGradientAngle: angle ?? selectedSlot.style?.bgGradientAngle ?? 135,
                    });
                  }}
                  opacity={selectedSlot.style?.opacity}
                  onOpacityChange={(val) => patchText({ opacity: val })}
                />
              </PopoverShell>
            </div>

            <div className="relative">
              <button type="button" onClick={() => togglePop("border")} className={btnBase}>Borde</button>
              <PopoverShell open={openPop === "border"} onClose={() => setOpenPop(null)} title="Borde y esquinas">
                <label className="grid gap-1">
                  <span>Redondeo: {selectedSlot.style?.borderRadius ?? 8}px</span>
                  <input type="range" min={0} max={999} value={selectedSlot.style?.borderRadius ?? 8} onChange={(e) => patchText({ borderRadius: Number(e.target.value) })} className="accent-cms-action" />
                </label>
                <label className="grid gap-1">
                  <span>Grosor borde: {selectedSlot.style?.borderWidth ?? 0}px</span>
                  <input type="range" min={0} max={12} value={selectedSlot.style?.borderWidth ?? 0} onChange={(e) => patchText({ borderWidth: Number(e.target.value) })} className="accent-cms-action" />
                </label>
                <label className="flex items-center justify-between">
                  <span>Color borde</span>
                  <input type="color" value={selectedSlot.style?.borderColor || "#c99354"} onChange={(e) => patchText({ borderColor: e.target.value })} className="h-7 w-10 rounded border" />
                </label>
              </PopoverShell>
            </div>

            <div className="relative">
              <button type="button" onClick={() => togglePop("link")} className={btnBase}>
                <Link2 className="h-3.5 w-3.5" /> Enlace
              </button>
              <PopoverShell open={openPop === "link"} onClose={() => setOpenPop(null)} title="Enlace del botón o texto">
                <label className="grid gap-1">
                  <span>Ruta o URL destino</span>
                  <input
                    type="text"
                    value={selectedSlot.style?.href ?? selectedSlot.href ?? ""}
                    placeholder="/contacto o https://..."
                    onChange={(e) => patchText({ href: e.target.value })}
                    className="rounded border border-cms-border bg-cms-surface-alt px-2 py-1"
                  />
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={Boolean(selectedSlot.style?.openInNewTab)} onChange={(e) => patchText({ openInNewTab: e.target.checked })} />
                  <span>Abrir en pestaña nueva</span>
                </label>
              </PopoverShell>
            </div>

            <div className="relative">
              <button type="button" onClick={() => togglePop("layers")} className={btnBase}><Layers className="h-3.5 w-3.5" /> Capas</button>
              <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Orden y posición">
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => patchText({ zIndex: 25 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al frente</button>
                  <button type="button" onClick={() => patchText({ zIndex: 0 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al fondo</button>
                </div>
                <button type="button" onClick={() => patchText({ tx: 0, ty: 0, rotation: 0 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold text-cms-action">
                  Centrar / Quitar movimiento
                </button>
              </PopoverShell>
            </div>

            <button type="button" onClick={() => patchText({ hidden: true })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
              <Trash2 className="h-3.5 w-3.5" /> Ocultar
            </button>
            {selectedSlot?.childIconKey && onSelectIconByKey && (
              <button
                type="button"
                onClick={() => onSelectIconByKey(selectedSlot.childIconKey!)}
                className="inline-flex items-center gap-1 rounded-lg border border-cms-action/35 bg-cms-action/10 px-2.5 py-1.5 text-xs font-semibold text-cms-action"
                title="Seleccionar, mover o cambiar el icono de este elemento"
              >
                <Sparkles className="h-3.5 w-3.5" /> Editar su icono
              </button>
            )}
            <button type="button" onClick={() => onUpdateSlotStyle(selectedSlot.key, null)} className="ml-auto text-xs font-semibold text-cms-muted underline hover:text-cms-action">
              Restablecer
            </button>
          </>
        )}
      </div>
    );
  }

  // 2. MODO IMAGEN O MARCO (elemento image/frame o imagen nativa tocada)
  if ((selectedElement && (selectedElement.type === "image" || selectedElement.type === "frame")) || selectedNativeImage) {
    const ov = selectedNativeImage?.override ?? {};
    const patchImg = (p: Partial<NativeImageOverride>) => {
      if (selectedNativeImage) onUpdateNativeImage(selectedNativeImage.key, p);
    };
    return (
      <div className="relative flex flex-wrap items-center gap-1.5 border-b border-cms-border bg-cms-surface px-3 py-1.5">
        {backToSectionBtn}
        <span className="mr-1 inline-flex items-center gap-1 rounded-md bg-cms-surface-alt px-2 py-1 text-[11px] font-bold text-cms-action">
          <ImageIcon className="h-3.5 w-3.5" />
          {selectedElement?.type === "frame" ? "Marco de foto" : selectedNativeImage ? selectedNativeImage.label : "Imagen"}
        </span>

        <button type="button" disabled={!canWrite} onClick={onOpenReplaceImage} className="inline-flex items-center gap-1.5 rounded-lg bg-cms-action px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
          Reemplazar imagen
        </button>

        {selectedElement ? (
          <>
            <div className="relative">
              <button type="button" onClick={() => togglePop("crop")} className={btnBase}>
                Encuadre y zoom <ChevronDown className="h-3 w-3" />
              </button>
              <PopoverShell open={openPop === "crop"} onClose={() => setOpenPop(null)} title="Recorte y encuadre">
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => onUpdateElement(selectedElement.id, { imageFit: "cover" })} className={`rounded border px-2 py-1.5 font-semibold ${(selectedElement.imageFit ?? "cover") === "cover" ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}>Llenar marco</button>
                  <button type="button" onClick={() => onUpdateElement(selectedElement.id, { imageFit: "contain" })} className={`rounded border px-2 py-1.5 font-semibold ${selectedElement.imageFit === "contain" ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}>Completa</button>
                </div>
                <label className="grid gap-1">
                  <span>Enfoque (posición)</span>
                  <select value={selectedElement.imagePosition || "center"} onChange={(e) => onUpdateElement(selectedElement.id, { imagePosition: e.target.value })} className="rounded border border-cms-border bg-cms-surface-alt px-2 py-1">
                    <option value="center">Centro</option>
                    <option value="top">Arriba (rostros)</option>
                    <option value="bottom">Abajo</option>
                    <option value="left">Izquierda</option>
                    <option value="right">Derecha</option>
                  </select>
                </label>
                <label className="grid gap-1">
                  <span>Zoom recorte: {selectedElement.imageZoom ?? 100}%</span>
                  <input type="range" min={100} max={220} value={selectedElement.imageZoom ?? 100} onChange={(e) => onUpdateElement(selectedElement.id, { imageZoom: Number(e.target.value) })} className="accent-cms-action" />
                </label>
              </PopoverShell>
            </div>

            {selectedElement.type === "frame" && (
              <select
                aria-label="Forma del marco"
                value={selectedElement.frameKind ?? "circle"}
                onChange={(e) => onUpdateElement(selectedElement.id, { frameKind: e.target.value as BlockElement["frameKind"] })}
                className="h-8 rounded-lg border border-cms-border bg-cms-surface-alt px-2 text-xs font-semibold"
              >
                <option value="circle">Círculo</option>
                <option value="arch">Arco</option>
                <option value="rounded">Redondeado</option>
                <option value="pill">Cápsula</option>
                <option value="diamond">Rombo</option>
                <option value="hexagon">Hexágono</option>
                <option value="polaroid">Polaroid</option>
              </select>
            )}

            <div className="relative">
              <button type="button" onClick={() => togglePop("border")} className={btnBase}>Borde y esquinas</button>
              <PopoverShell open={openPop === "border"} onClose={() => setOpenPop(null)} title="Borde, esquinas y opacidad">
                <label className="grid gap-1">
                  <span>Redondeo: {selectedElement.borderRadius ?? 14}px</span>
                  <input type="range" min={0} max={200} value={selectedElement.borderRadius ?? 14} onChange={(e) => onUpdateElement(selectedElement.id, { borderRadius: Number(e.target.value) })} className="accent-cms-action" />
                </label>
                <label className="grid gap-1">
                  <span>Grosor borde: {selectedElement.borderWidth ?? 0}px</span>
                  <input type="range" min={0} max={12} value={selectedElement.borderWidth ?? 0} onChange={(e) => onUpdateElement(selectedElement.id, { borderWidth: Number(e.target.value) })} className="accent-cms-action" />
                </label>
                <label className="grid gap-1">
                  <span>Opacidad: {selectedElement.opacity ?? 100}%</span>
                  <input type="range" min={10} max={100} value={selectedElement.opacity ?? 100} onChange={(e) => onUpdateElement(selectedElement.id, { opacity: Number(e.target.value) })} className="accent-cms-action" />
                </label>
              </PopoverShell>
            </div>

            {selectedElement.imageId && (
              <button type="button" onClick={() => onSetElementAsBackground(selectedElement)} className={btnBase}>
                Usar como fondo
              </button>
            )}

            <div className="relative">
              <button type="button" onClick={() => togglePop("anim")} className={btnBase}><Sparkles className="h-3.5 w-3.5" /> Animar</button>
              <PopoverShell open={openPop === "anim"} onClose={() => setOpenPop(null)} title="Animación de imagen">
                <div className="grid grid-cols-2 gap-1.5">
                  {(["none", "fade-in", "slide-up", "zoom-in", "float"] as const).map((anim) => (
                    <button key={anim} type="button" onClick={() => { onUpdateElement(selectedElement.id, { animation: anim }); onPreviewAnimation(anim, selectedElement.id); }} className={`rounded border px-2 py-1.5 font-semibold ${selectedElement.animation === anim ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}>
                      {anim === "none" ? "Ninguna" : anim}
                    </button>
                  ))}
                </div>
              </PopoverShell>
            </div>

            <div className="relative">
              <button type="button" onClick={() => togglePop("layers")} className={btnBase}><Layers className="h-3.5 w-3.5" /> Capas</button>
              <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Orden de capas">
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-front")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al frente</button>
                  <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-back")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Detrás del texto</button>
                  <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-up")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Subir</button>
                  <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-down")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Bajar</button>
                </div>
              </PopoverShell>
            </div>

            <button type="button" onClick={() => onRemoveElement(selectedElement.id)} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
              <Trash2 className="h-3.5 w-3.5" /> Quitar
            </button>
          </>
        ) : selectedNativeImage && (
          <>
            <div className="relative">
              <button type="button" onClick={() => togglePop("crop")} className={btnBase}>Encuadre y zoom <ChevronDown className="h-3 w-3" /></button>
              <PopoverShell open={openPop === "crop"} onClose={() => setOpenPop(null)} title="Encuadre de imagen">
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => patchImg({ objectFit: "cover" })} className={`rounded border px-2 py-1.5 font-semibold ${(ov.objectFit ?? "cover") === "cover" ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}>Llenar</button>
                  <button type="button" onClick={() => patchImg({ objectFit: "contain" })} className={`rounded border px-2 py-1.5 font-semibold ${ov.objectFit === "contain" ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}>Completa</button>
                </div>
                <label className="grid gap-1">
                  <span>Posición:</span>
                  <select value={ov.objectPosition || "center"} onChange={(e) => patchImg({ objectPosition: e.target.value })} className="rounded border border-cms-border bg-cms-surface-alt px-2 py-1">
                    <option value="center">Centro</option>
                    <option value="top">Arriba (rostros)</option>
                    <option value="bottom">Abajo</option>
                    <option value="left">Izquierda</option>
                    <option value="right">Derecha</option>
                  </select>
                </label>
                <label className="grid gap-1">
                  <span>Zoom: {ov.imageZoom ?? 100}%</span>
                  <input type="range" min={100} max={250} value={ov.imageZoom ?? 100} onChange={(e) => patchImg({ imageZoom: Number(e.target.value) })} className="accent-cms-action" />
                </label>
              </PopoverShell>
            </div>

            <div className="relative">
              <button type="button" onClick={() => togglePop("border")} className={btnBase}>Borde, esquinas y opacidad</button>
              <PopoverShell open={openPop === "border"} onClose={() => setOpenPop(null)} title="Estilo visual">
                <label className="grid gap-1">
                  <span>Redondeo: {ov.borderRadius ?? 0}px</span>
                  <input type="range" min={0} max={200} value={ov.borderRadius ?? 0} onChange={(e) => patchImg({ borderRadius: Number(e.target.value) })} className="accent-cms-action" />
                </label>
                <label className="grid gap-1">
                  <span>Grosor borde: {ov.borderWidth ?? 0}px</span>
                  <input type="range" min={0} max={12} value={ov.borderWidth ?? 0} onChange={(e) => patchImg({ borderWidth: Number(e.target.value) })} className="accent-cms-action" />
                </label>
                <label className="flex items-center justify-between">
                  <span>Color borde</span>
                  <input type="color" value={ov.borderColor || "#c99354"} onChange={(e) => patchImg({ borderColor: e.target.value })} className="h-7 w-10 rounded border" />
                </label>
                <label className="grid gap-1">
                  <span>Opacidad: {ov.opacity ?? 100}%</span>
                  <input type="range" min={10} max={100} value={ov.opacity ?? 100} onChange={(e) => patchImg({ opacity: Number(e.target.value) })} className="accent-cms-action" />
                </label>
              </PopoverShell>
            </div>

            <div className="relative">
              <button type="button" onClick={() => togglePop("layers")} className={btnBase}><Layers className="h-3.5 w-3.5" /> Capas</button>
              <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Orden de capas">
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => patchImg({ zIndex: 20 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al frente</button>
                  <button type="button" onClick={() => patchImg({ zIndex: 0 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Detrás del texto</button>
                </div>
                <button type="button" onClick={() => patchImg({ tx: 0, ty: 0, rotation: 0 })} className="rounded border border-cms-border px-2 py-1.5 font-semibold text-cms-action">
                  Centrar posición original
                </button>
              </PopoverShell>
            </div>

            <button type="button" onClick={onDetachBackground} className={btnBase}>Separar como imagen libre</button>
            <button type="button" onClick={() => patchImg({ hidden: true })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
              <Trash2 className="h-3.5 w-3.5" /> Ocultar
            </button>
            <button type="button" onClick={() => onUpdateNativeImage(selectedNativeImage.key, null)} className="ml-auto text-xs font-semibold text-cms-muted underline">
              Restablecer
            </button>
          </>
        )}
      </div>
    );
  }

  // 3. MODO FORMA, BOTÓN O CARD
  if (selectedElement && ["shape", "button", "card", "divider"].includes(selectedElement.type)) {
    return (
      <div className="relative flex flex-wrap items-center gap-1.5 border-b border-cms-border bg-cms-surface px-3 py-1.5">
        {backToSectionBtn}
        <span className="mr-1 inline-flex items-center gap-1 rounded-md bg-cms-surface-alt px-2 py-1 text-[11px] font-bold text-cms-action">
          <Shapes className="h-3.5 w-3.5" />
          {selectedElement.type === "button" ? "Botón" : selectedElement.type === "card" ? "Tarjeta" : selectedElement.type === "divider" ? "Línea" : "Forma"}
        </span>

        <div className="relative">
          <button type="button" onClick={() => togglePop("color")} className={btnBase}>
            <span className="h-4 w-4 rounded-full border border-cms-border-strong" style={{ backgroundColor: selectedElement.bgColor || "#c99354" }} />
            Relleno y opacidad
          </button>
          <PopoverShell open={openPop === "color"} onClose={() => setOpenPop(null)} title="Color y degradado">
            <ColorPaletteControl
              value={selectedElement.bgColor || "#c99354"}
              onChange={(hex) => onUpdateElement(selectedElement.id, { bgColor: hex, bgGradientFrom: undefined, bgGradientTo: undefined })}
              allowGradient
              gradientEnabled={Boolean(selectedElement.bgGradientFrom && selectedElement.bgGradientTo)}
              gradientFrom={selectedElement.bgGradientFrom}
              gradientTo={selectedElement.bgGradientTo}
              gradientAngle={selectedElement.bgGradientAngle}
              onGradientChange={({ enabled, from, to, angle }) => {
                if (enabled === false) {
                  onUpdateElement(selectedElement.id, { bgGradientFrom: undefined, bgGradientTo: undefined });
                } else {
                  onUpdateElement(selectedElement.id, {
                    bgGradientFrom: from ?? selectedElement.bgGradientFrom ?? "#690e13",
                    bgGradientTo: to ?? selectedElement.bgGradientTo ?? "#c99354",
                    bgGradientAngle: angle ?? selectedElement.bgGradientAngle ?? 135,
                  });
                }
              }}
              opacity={selectedElement.opacity}
              onOpacityChange={(val) => onUpdateElement(selectedElement.id, { opacity: val })}
            />
            {(selectedElement.type === "button" || selectedElement.type === "card") && (
              <label className="flex items-center justify-between border-t border-cms-border pt-2">
                <span>Color del texto</span>
                <input type="color" value={selectedElement.color || "#ffffff"} onChange={(e) => onUpdateElement(selectedElement.id, { color: e.target.value })} className="h-7 w-10 rounded border border-cms-border" />
              </label>
            )}
          </PopoverShell>
        </div>

        {selectedElement.type === "shape" && (
          <div className="relative">
            <button type="button" onClick={() => togglePop("shape")} className={btnBase}>
              <Square className="h-3.5 w-3.5" /> Forma y lados
            </button>
            <PopoverShell open={openPop === "shape"} onClose={() => setOpenPop(null)} title="Forma y esquinas">
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  ["rect", "Rectángulo"],
                  ["circle", "Círculo"],
                  ["pill", "Cápsula"],
                  ["triangle", "Triángulo"],
                  ["diamond", "Rombo"],
                  ["pentagon", "Pentágono"],
                  ["hexagon", "Hexágono"],
                  ["star", "Estrella"],
                  ["arrow-right", "Flecha"],
                  ["ring", "Anillo"],
                  ["blob", "Orgánica"],
                  ["line", "Línea"],
                ] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onUpdateElement(selectedElement.id, { shapeKind: k })}
                    className={`rounded border px-2 py-1 text-[11px] font-semibold ${selectedElement.shapeKind === k ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <label className="grid gap-1">
                <span>Redondeo esquinas: {selectedElement.borderRadius ?? 16}px</span>
                <input type="range" min={0} max={120} value={selectedElement.borderRadius ?? 16} onChange={(e) => onUpdateElement(selectedElement.id, { borderRadius: Number(e.target.value) })} className="accent-cms-action" />
              </label>
              {(selectedElement.shapeKind === "star" || selectedElement.shapeKind === "pentagon" || selectedElement.shapeKind === "hexagon" || selectedElement.shapeKind === "rect") && (
                <label className="grid gap-1">
                  <span>Lados / Puntas: {selectedElement.sides ?? 5}</span>
                  <input type="range" min={3} max={12} value={selectedElement.sides ?? 5} onChange={(e) => onUpdateElement(selectedElement.id, { sides: Number(e.target.value) })} className="accent-cms-action" />
                </label>
              )}
            </PopoverShell>
          </div>
        )}

        <div className="relative">
          <button type="button" onClick={() => togglePop("border")} className={btnBase}>Borde</button>
          <PopoverShell open={openPop === "border"} onClose={() => setOpenPop(null)} title="Estilo y grosor de trazo">
            <div className="grid grid-cols-4 gap-1">
              <button type="button" onClick={() => onUpdateElement(selectedElement.id, { borderWidth: 0 })} className={`rounded border py-1 font-semibold ${!selectedElement.borderWidth ? "border-cms-action text-cms-action" : "border-cms-border"}`}>Sin</button>
              <button type="button" onClick={() => onUpdateElement(selectedElement.id, { borderStyle: "solid", borderWidth: Math.max(1, selectedElement.borderWidth ?? 2) })} className={`rounded border py-1 font-semibold ${selectedElement.borderWidth && (selectedElement.borderStyle ?? "solid") === "solid" ? "border-cms-action text-cms-action" : "border-cms-border"}`}>Línea</button>
              <button type="button" onClick={() => onUpdateElement(selectedElement.id, { borderStyle: "dashed", borderWidth: Math.max(1, selectedElement.borderWidth ?? 2) })} className={`rounded border py-1 font-semibold ${selectedElement.borderStyle === "dashed" ? "border-cms-action text-cms-action" : "border-cms-border"}`}>Guion</button>
              <button type="button" onClick={() => onUpdateElement(selectedElement.id, { borderStyle: "dotted", borderWidth: Math.max(1, selectedElement.borderWidth ?? 2) })} className={`rounded border py-1 font-semibold ${selectedElement.borderStyle === "dotted" ? "border-cms-action text-cms-action" : "border-cms-border"}`}>Punto</button>
            </div>
            <label className="grid gap-1">
              <span>Grosor del trazo: {selectedElement.borderWidth ?? 0}px</span>
              <input type="range" min={0} max={12} value={selectedElement.borderWidth ?? 0} onChange={(e) => onUpdateElement(selectedElement.id, { borderWidth: Number(e.target.value) })} className="accent-cms-action" />
            </label>
            <label className="flex items-center justify-between">
              <span>Color del borde</span>
              <input type="color" value={selectedElement.borderColor || "#201915"} onChange={(e) => onUpdateElement(selectedElement.id, { borderColor: e.target.value })} className="h-7 w-10 rounded border border-cms-border" />
            </label>
          </PopoverShell>
        </div>

        {(selectedElement.type === "button" || selectedElement.type === "card") && (
          <div className="relative">
            <button type="button" onClick={() => togglePop("link")} className={btnBase}><Link2 className="h-3.5 w-3.5" /> Enlace</button>
            <PopoverShell open={openPop === "link"} onClose={() => setOpenPop(null)} title="Destino al hacer clic">
              <label className="grid gap-1">
                <span>Texto del botón</span>
                <input
                  type="text"
                  value={selectedElement.type === "card" ? (selectedElement.buttonLabel ?? "") : (selectedElement.text ?? "")}
                  onChange={(e) => onUpdateElement(selectedElement.id, selectedElement.type === "card" ? { buttonLabel: e.target.value } : { text: e.target.value })}
                  className="rounded border border-cms-border bg-cms-surface-alt px-2 py-1"
                />
              </label>
              <label className="grid gap-1">
                <span>URL o ruta (/contacto, https://...)</span>
                <input
                  type="text"
                  value={selectedElement.type === "card" ? (selectedElement.buttonHref ?? "") : (selectedElement.href ?? "")}
                  onChange={(e) => onUpdateElement(selectedElement.id, selectedElement.type === "card" ? { buttonHref: e.target.value } : { href: e.target.value })}
                  className="rounded border border-cms-border bg-cms-surface-alt px-2 py-1"
                />
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={Boolean(selectedElement.openInNewTab)} onChange={(e) => onUpdateElement(selectedElement.id, { openInNewTab: e.target.checked })} />
                <span>Abrir en pestaña nueva</span>
              </label>
            </PopoverShell>
          </div>
        )}

        <div className="relative">
          <button type="button" onClick={() => togglePop("anim")} className={btnBase}><Sparkles className="h-3.5 w-3.5" /> Animar</button>
          <PopoverShell open={openPop === "anim"} onClose={() => setOpenPop(null)} title="Animación">
            <div className="grid grid-cols-2 gap-1.5">
              {(["none", "fade-in", "slide-up", "zoom-in", "pop", "float"] as const).map((anim) => (
                <button key={anim} type="button" onClick={() => { onUpdateElement(selectedElement.id, { animation: anim }); onPreviewAnimation(anim, selectedElement.id); }} className={`rounded border px-2 py-1.5 font-semibold ${selectedElement.animation === anim ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}>
                  {anim === "none" ? "Ninguna" : anim}
                </button>
              ))}
            </div>
          </PopoverShell>
        </div>

        <div className="relative">
          <button type="button" onClick={() => togglePop("layers")} className={btnBase}><Layers className="h-3.5 w-3.5" /> Posición</button>
          <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Capas">
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-front")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al frente</button>
              <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-back")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Detrás del texto</button>
              <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-up")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Subir</button>
              <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-down")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Bajar</button>
            </div>
          </PopoverShell>
        </div>

        {selectedElement.type === "card" && (
          <button type="button" onClick={onOpenComplexEditor} className="rounded-lg bg-cms-action/12 px-2.5 py-1.5 text-xs font-semibold text-cms-action">
            Editar tarjeta
          </button>
        )}

        <button type="button" onClick={() => onRemoveElement(selectedElement.id)} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
          <Trash2 className="h-3.5 w-3.5" /> Quitar
        </button>
      </div>
    );
  }

  // 4. MODO WIDGET COMPLEJO (Carrusel, Lista, Tabla, Gráfica, Formulario, Video, Icono)
  if (selectedElement) {
    return (
      <div className="relative flex flex-wrap items-center gap-1.5 border-b border-cms-border bg-cms-surface px-3 py-1.5">
        {backToSectionBtn}
        <span className="mr-1 inline-flex items-center gap-1 rounded-md bg-cms-surface-alt px-2 py-1 text-[11px] font-bold text-cms-action capitalize">
          <Paintbrush className="h-3.5 w-3.5" />
          {selectedElement.type === "carousel" ? "Carrusel" : selectedElement.type === "list" ? "Lista" : selectedElement.type === "table" ? "Tabla" : selectedElement.type === "chart" ? "Gráfica" : selectedElement.type === "form" ? "Formulario" : selectedElement.type === "video" ? "Video" : "Icono"}
        </span>
        <button type="button" disabled={!canWrite} onClick={onOpenComplexEditor} className="inline-flex items-center gap-1.5 rounded-lg bg-cms-action px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
          <PenLine className="h-3.5 w-3.5" /> Editar datos y estilo completo
        </button>
        <div className="relative">
          <button type="button" onClick={() => togglePop("anim")} className={btnBase}><Sparkles className="h-3.5 w-3.5" /> Animar</button>
          <PopoverShell open={openPop === "anim"} onClose={() => setOpenPop(null)} title="Animación">
            <div className="grid grid-cols-2 gap-1.5">
              {(["none", "fade-in", "slide-up", "zoom-in"] as const).map((anim) => (
                <button key={anim} type="button" onClick={() => { onUpdateElement(selectedElement.id, { animation: anim }); onPreviewAnimation(anim, selectedElement.id); }} className={`rounded border px-2 py-1.5 font-semibold ${selectedElement.animation === anim ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}>
                  {anim === "none" ? "Ninguna" : anim}
                </button>
              ))}
            </div>
          </PopoverShell>
        </div>
        <div className="relative">
          <button type="button" onClick={() => togglePop("layers")} className={btnBase}><Layers className="h-3.5 w-3.5" /> Capas</button>
          <PopoverShell open={openPop === "layers"} onClose={() => setOpenPop(null)} title="Posición y capas">
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-front")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al frente</button>
              <button type="button" onClick={() => onLayerAction(selectedElement.id, "z-back")} className="rounded border border-cms-border px-2 py-1.5 font-semibold">Al fondo</button>
            </div>
          </PopoverShell>
        </div>
        <button type="button" onClick={() => onRemoveElement(selectedElement.id)} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
          <Trash2 className="h-3.5 w-3.5" /> Quitar
        </button>
      </div>
    );
  }

  // 5. MODO SECCIÓN COMPLETA (ningún elemento ni ranura seleccionada)
  const st = block.style ?? {};
  return (
    <div className="relative flex flex-wrap items-center gap-1.5 border-b border-cms-border bg-cms-surface px-3 py-1.5">
      <div className="relative">
        <button type="button" onClick={() => togglePop("bg-section")} className={btnBase}>
          <Palette className="h-3.5 w-3.5 text-cms-action" />
          <span className="h-3.5 w-3.5 rounded-full border border-cms-border-strong" style={{ backgroundColor: st.background || "#fbf8f3" }} />
          Fondo
        </button>
        <PopoverShell open={openPop === "bg-section"} onClose={() => setOpenPop(null)} title="Fondo de la sección">
          <ColorPaletteControl
            value={st.background || "#fbf8f3"}
            onChange={(hex) => onUpdateSectionStyle({ background: hex, bgGradientEnabled: false })}
            allowGradient
            gradientEnabled={st.bgGradientEnabled}
            gradientFrom={st.bgGradientFrom}
            gradientTo={st.bgGradientTo}
            gradientAngle={st.bgGradientAngle}
            onGradientChange={({ enabled, from, to, angle }) =>
              onUpdateSectionStyle({
                bgGradientEnabled: enabled ?? true,
                ...(from ? { bgGradientFrom: from } : {}),
                ...(to ? { bgGradientTo: to } : {}),
                ...(angle !== undefined ? { bgGradientAngle: angle } : {}),
              })
            }
          />
          <div className="flex flex-wrap gap-1.5 border-t border-cms-border pt-2">
            <button type="button" onClick={onOpenReplaceImage} className="flex-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2 py-1.5 font-semibold hover:border-cms-action">
              {st.backgroundImageId ? "Cambiar foto fondo" : "Poner foto de fondo"}
            </button>
            {(st.backgroundImageId || (block.type === "hero" && Boolean(block.data.imageId))) && (
              <button type="button" onClick={() => { onDetachBackground(); setOpenPop(null); }} className="rounded-lg border border-cms-action/30 bg-cms-action/10 px-2 py-1.5 font-semibold text-cms-action">
                Separar imagen del fondo
              </button>
            )}
          </div>
          {st.backgroundImageId && (
            <label className="grid gap-1">
              <span>Velo oscuro: {st.overlayOpacity ?? 45}%</span>
              <input type="range" min={0} max={90} value={st.overlayOpacity ?? 45} onChange={(e) => onUpdateSectionStyle({ overlayOpacity: Number(e.target.value) })} className="accent-cms-action" />
            </label>
          )}
        </PopoverShell>
      </div>

      <div className="relative">
        <button type="button" onClick={() => togglePop("section-typo")} className={btnBase}>
          <Type className="h-3.5 w-3.5" /> Tipografía
        </button>
        <PopoverShell open={openPop === "section-typo"} onClose={() => setOpenPop(null)} title="Estilo global de la sección">
          <label className="grid gap-1">
            <span>Fuente de la sección</span>
            <select value={st.fontFamily ?? ""} onChange={(e) => onUpdateSectionStyle({ fontFamily: (e.target.value || undefined) as FontFamilyKey | undefined })} className="rounded border border-cms-border bg-cms-surface-alt px-2 py-1">
              <option value="">Fuente Bustos por defecto</option>
              {FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1">
              <span>Color texto</span>
              <input type="color" value={st.textColor || "#201915"} onChange={(e) => onUpdateSectionStyle({ textColor: e.target.value })} className="h-8 w-full rounded border border-cms-border" />
            </label>
            <label className="grid gap-1">
              <span>Color botones</span>
              <input type="color" value={st.buttonBg || "#690e13"} onChange={(e) => onUpdateSectionStyle({ buttonBg: e.target.value })} className="h-8 w-full rounded border border-cms-border" />
            </label>
          </div>
          <label className="grid gap-1">
            <span>Altura mínima: {st.minHeightPx || 0} px (o arrastra el borde inferior)</span>
            <input type="range" min={0} max={1200} step={20} value={st.minHeightPx || 0} onChange={(e) => onUpdateSectionStyle({ minHeightPx: Number(e.target.value) || undefined })} className="accent-cms-action" />
          </label>
          <button type="button" onClick={() => { onUpdateSectionStyle(null); setOpenPop(null); }} className="text-left text-xs font-semibold text-red-700 underline">
            Restablecer colores de sección
          </button>
        </PopoverShell>
      </div>

      <div className="relative">
        <button type="button" onClick={() => togglePop("anim")} className={`${btnBase} ${st.animation && st.animation !== "none" ? btnActive : ""}`}>
          <Sparkles className="h-3.5 w-3.5" /> Animación
        </button>
        <PopoverShell open={openPop === "anim"} onClose={() => setOpenPop(null)} title="Animación de la sección">
          <div className="grid grid-cols-2 gap-1.5">
            {(["none", "fade-in", "slide-up", "slide-left", "zoom-in", "bounce"] as const).map((anim) => (
              <button
                key={anim}
                type="button"
                onClick={() => {
                  onUpdateSectionStyle({ animation: anim });
                  onPreviewAnimation(anim);
                }}
                className={`rounded border px-2 py-1.5 font-semibold ${st.animation === anim ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border"}`}
              >
                {anim === "none" ? "Ninguna" : anim === "fade-in" ? "Aparecer" : anim === "slide-up" ? "Subir" : anim === "slide-left" ? "Deslizar" : anim === "zoom-in" ? "Zoom" : "Rebote"}
              </button>
            ))}
          </div>
        </PopoverShell>
      </div>

      {/* código nuevo edizon */}
      <button type="button" disabled={!canWrite} onClick={onOpenElementsDrawer} className="inline-flex items-center gap-1.5 rounded-lg border border-cms-action/30 bg-cms-action/10 px-2.5 py-1.5 text-xs font-semibold text-cms-action hover:bg-cms-action/20">
        <Plus className="h-3.5 w-3.5" /> Agregar elemento
      </button>

      {block.type === "hero" && (
        <button type="button" disabled={!canWrite} onClick={onOpenHeroCarouselEditor} className="inline-flex items-center gap-1.5 rounded-lg bg-cms-action px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Carrusel{block.data.carouselEnabled === false ? " (oculto)" : ""}</span>
        </button>
      )}

      <button type="button" disabled={!canWrite} onClick={onOpenComplexEditor} className="inline-flex items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 py-1.5 text-xs font-semibold hover:border-cms-action">
        <PenLine className="h-3.5 w-3.5" />
        {block.type === "rich-text"
          ? "Editar texto del artículo"
          : block.type === "brand-grid"
            ? "Editar marcas y logos"
            : block.type === "carousel"
              ? "Editar diapositivas del carrusel"
              : "Editar sección"}
      </button>

      <details className="relative ml-auto">
        <summary className="cursor-pointer rounded-lg border border-cms-border px-3 py-1.5 text-xs">Más opciones</summary>
        <div className="absolute right-0 z-50 mt-1 grid min-w-48 gap-2 rounded-xl border border-cms-border bg-white p-3 shadow-xl">
      {variants.length > 1 && (
        <select
          aria-label="Variante de diseño de sección"
          value={block.variant}
          onChange={(e) => onUpdateSectionVariant(e.target.value)}
          className="h-8 rounded-lg border border-cms-border bg-cms-surface-alt px-2 text-xs font-semibold"
        >
          {variants.map((v) => (
            <option key={v} value={v}>Diseño: {v}</option>
          ))}
        </select>
      )}

      <button type="button" disabled={!canWrite} onClick={onOpenSaveTemplate} className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-cms-action/30 bg-cms-action/10 px-2.5 py-1.5 text-xs font-semibold text-cms-action hover:bg-cms-action/20">
        Guardar como plantilla
      </button>
        </div>
      </details>
    </div>
  );
}
