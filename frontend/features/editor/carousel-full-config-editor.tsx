/*
Por qué te di este código: unifica la edición visual completa de carruseles en un solo componente reutilizable tanto para secciones Carrusel como para carruseles incrustados dentro de cualquier sección estilo Canva.
Qué lógica usé: agrupa los ajustes en secciones colapsables claras (estilo visual, comportamiento y deslizamiento, diseño y medidas, controles y tipografía, y editor completo de diapositivas con duplicación y reordenamiento).
Por qué este enfoque: evita duplicar código entre el editor de secciones Carrusel y el inspector de Elementos Canva, garantizando exactamente las mismas capacidades ilimitadas en cualquier lugar de la página.
Qué hace paso a paso: recibe un objeto CarouselConfig y callbacks de actualización e imagen, muestra selectores visuales de estilo y propaga al instante cada cambio hacia el estudio y la vista previa.
*/
"use client";

import { ArrowUp, Copy, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { type ImageSelection } from "../../components/media/image-picker";
import {
  FONT_OPTIONS,
  type CarouselConfig,
  type CarouselSlide,
  type FontFamilyKey,
} from "./section-builder-types";
import { type OpenMediaModalFn } from "./section-elements-canva-inspector";
// código nuevo edizon
import { VisualIconPicker } from "./visual-icon-picker";

export const CAROUSEL_STYLE_PRESETS: { value: NonNullable<CarouselConfig["style"]>; label: string; desc: string }[] = [
  { value: "cards", label: "Tarjetas", desc: "Imagen + texto + botón" },
  { value: "images", label: "Imágenes", desc: "Fotografía protagonista" },
  { value: "text-ticker", label: "Texto rotativo", desc: "Estilo titular del Hero" },
  { value: "split", label: "Dividido", desc: "2 columnas lado a lado" },
  { value: "testimonials", label: "Testimonios", desc: "Estrellas, cita y retrato" },
  { value: "marquee", label: "Cinta continua", desc: "Desplazamiento sin fin" },
  { value: "coverflow", label: "Escaparate", desc: "Centro destacado" },
];

// Qué hace: renderiza el editor completo para configurar estilo, movimiento, colores, controles y diapositivas de cualquier carrusel.
// Para qué: permitir construir carruseles de tarjetas, imágenes, textos rotativos o testimonios exactamente como el cliente imagine.
// Pasos: actualiza el CarouselConfig mediante patch y administra el arreglo de slides con soporte de imágenes, iconos y enlaces.
// Cómo cambiarla: agrega nuevas opciones o presets visuales en CAROUSEL_STYLE_PRESETS sin tocar los llamadores.
export function CarouselFullConfigEditor({
  config,
  variantOverride,
  showStyleSelector = true,
  canReadMedia,
  openImagePicker,
  onChange,
  onChangeVariant,
  onSlideImageChoice,
}: {
  config: CarouselConfig;
  variantOverride?: string;
  showStyleSelector?: boolean;
  canReadMedia: boolean;
  openImagePicker: OpenMediaModalFn;
  onChange: (next: CarouselConfig) => void;
  onChangeVariant?: (nextVariant: string) => void;
  onSlideImageChoice: (slideIndex: number, selection: ImageSelection) => void;
}) {
  const slides = Array.isArray(config.slides) ? config.slides : [];
  const activeStyle = variantOverride || config.style || "cards";

  function patch(partial: Partial<CarouselConfig>) {
    onChange({ ...config, ...partial });
  }

  function updateSlide(idx: number, partial: Partial<CarouselSlide>) {
    patch({
      slides: slides.map((s, i) => (i === idx ? { ...s, ...partial } : s)),
    });
  }

  return (
    <div className="grid gap-3 text-xs">
      {showStyleSelector && (
        <div className="grid gap-1.5 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5">
          <span className="font-bold uppercase tracking-wider text-cms-muted">Estilo del carrusel</span>
          <div className="grid grid-cols-2 gap-1.5">
            {CAROUSEL_STYLE_PRESETS.map((preset) => {
              const selected = activeStyle === preset.value || (activeStyle === "mixed" && preset.value === "cards");
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => {
                    if (onChangeVariant) onChangeVariant(preset.value);
                    patch({
                      style: preset.value,
                      ...(preset.value === "marquee" ? { transition: "marquee", autoplay: true } : {}),
                      ...(preset.value === "text-ticker" ? { transition: "vertical", slidesPerView: 1 } : {}),
                    });
                  }}
                  className={`flex min-h-touch flex-col justify-center rounded-lg border px-2.5 py-1.5 text-left transition ${
                    selected
                      ? "border-cms-action bg-cms-action text-white"
                      : "border-cms-border bg-white text-cms-text hover:border-cms-action/60"
                  }`}
                >
                  <strong className="text-xs leading-tight">{preset.label}</strong>
                  <span className={`text-[10px] leading-tight ${selected ? "text-white/85" : "text-cms-muted"}`}>
                    {preset.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <details open className="rounded-xl border border-cms-border bg-white p-3">
        <summary className="min-h-touch cursor-pointer font-bold text-cms-text">
          Movimiento, deslizamiento y tiempos
        </summary>
        <div className="mt-2.5 grid gap-2.5">
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 font-semibold">
              <span>Transición</span>
              <select
                value={config.transition ?? "slide"}
                onChange={(e) => patch({ transition: e.target.value as CarouselConfig["transition"] })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              >
                <option value="slide">Deslizar lateral</option>
                <option value="fade">Desvanecer (Fade)</option>
                <option value="scale">Zoom suave</option>
                <option value="vertical">Rotación vertical</option>
                <option value="marquee">Cinta continua infinita</option>
              </select>
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Velocidad (ms)</span>
              <input
                type="number"
                min={1000}
                max={20000}
                step={250}
                value={config.intervalMs ?? 4500}
                onChange={(e) => patch({ intervalMs: Number(e.target.value) || 4500 })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex min-h-touch items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={config.autoplay !== false}
                onChange={(e) => patch({ autoplay: e.target.checked })}
              />
              <span>Avanzar solo (Autoplay)</span>
            </label>
            <label className="flex min-h-touch items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={config.draggable !== false}
                onChange={(e) => patch({ draggable: e.target.checked })}
              />
              <span>Deslizar con mouse/dedo</span>
            </label>
            <label className="flex min-h-touch items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={config.pauseOnHover !== false}
                onChange={(e) => patch({ pauseOnHover: e.target.checked })}
              />
              <span>Pausar al pasar cursor</span>
            </label>
            <label className="flex min-h-touch items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={config.loop !== false}
                onChange={(e) => patch({ loop: e.target.checked })}
              />
              <span>Ciclo infinito (Loop)</span>
            </label>
            <label className="flex min-h-touch items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={Boolean(config.showPause)}
                onChange={(e) => patch({ showPause: e.target.checked })}
              />
              <span>Botón Pausar/Play</span>
            </label>
            {config.transition === "marquee" && (
              <label className="grid gap-1 font-semibold">
                <span>Dirección cinta</span>
                <select
                  value={config.direction ?? "ltr"}
                  onChange={(e) => patch({ direction: e.target.value as "ltr" | "rtl" })}
                  className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
                >
                  <option value="ltr">Izquierda →</option>
                  <option value="rtl">← Derecha</option>
                </select>
              </label>
            )}
          </div>
        </div>
      </details>

      <details className="rounded-xl border border-cms-border bg-white p-3">
        <summary className="min-h-touch cursor-pointer font-bold text-cms-text">
          Distribución, controles y tipografía
        </summary>
        <div className="mt-2.5 grid gap-2.5">
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 font-semibold">
              <span>Visibles escritorio</span>
              <select
                value={config.slidesPerView ?? 1}
                onChange={(e) => patch({ slidesPerView: Number(e.target.value) })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              >
                <option value={1}>1 por vista</option>
                <option value={2}>2 columnas</option>
                <option value={3}>3 columnas</option>
                <option value={4}>4 columnas</option>
                <option value={5}>5 columnas</option>
              </select>
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Visibles celular</span>
              <select
                value={config.mobileSlidesPerView ?? 1}
                onChange={(e) => patch({ mobileSlidesPerView: Number(e.target.value) })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              >
                <option value={1}>1 en móvil</option>
                <option value={2}>2 en móvil</option>
              </select>
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Posición de imagen</span>
              <select
                value={config.imageLayout ?? "top"}
                onChange={(e) => patch({ imageLayout: e.target.value as CarouselConfig["imageLayout"] })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              >
                <option value="top">Arriba</option>
                <option value="left">Izquierda (dividido)</option>
                <option value="right">Derecha (dividido)</option>
                <option value="background">De fondo con texto encima</option>
              </select>
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Alineación texto</span>
              <select
                value={config.contentAlign ?? "left"}
                onChange={(e) => patch({ contentAlign: e.target.value as CarouselConfig["contentAlign"] })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              >
                <option value="left">Izquierda</option>
                <option value="center">Centro</option>
                <option value="right">Derecha</option>
              </select>
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Alto imagen (px)</span>
              <input
                type="number"
                min={100}
                max={860}
                value={config.heightPx ?? 340}
                onChange={(e) => patch({ heightPx: Number(e.target.value) || 340 })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Espacio entre slides (px)</span>
              <input
                type="number"
                min={0}
                max={48}
                value={config.gapPx ?? 20}
                onChange={(e) => patch({ gapPx: Number(e.target.value) })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Borde redondeado (px)</span>
              <input
                type="number"
                min={0}
                max={40}
                value={config.borderRadius ?? 14}
                onChange={(e) => patch({ borderRadius: Number(e.target.value) })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Sombra tarjetas</span>
              <select
                value={config.shadow ?? "soft"}
                onChange={(e) => patch({ shadow: e.target.value as CarouselConfig["shadow"] })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              >
                <option value="none">Sin sombra</option>
                <option value="soft">Suave</option>
                <option value="strong">Pronunciada</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-cms-border pt-2">
            <label className="flex min-h-touch items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={config.showArrows !== false}
                onChange={(e) => patch({ showArrows: e.target.checked })}
              />
              <span>Mostrar flechas</span>
            </label>
            <select
              value={config.arrowsPosition ?? "sides"}
              onChange={(e) => patch({ arrowsPosition: e.target.value as CarouselConfig["arrowsPosition"] })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            >
              <option value="sides">Flechas a los lados</option>
              <option value="top-right">Flechas arriba derecha</option>
              <option value="bottom">Flechas abajo</option>
            </select>
            <label className="flex min-h-touch items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={config.showDots !== false}
                onChange={(e) => patch({ showDots: e.target.checked })}
              />
              <span>Mostrar indicador</span>
            </label>
            <select
              value={config.dotsStyle ?? "dots"}
              onChange={(e) => patch({ dotsStyle: e.target.value as CarouselConfig["dotsStyle"] })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            >
              <option value="dots">Puntos</option>
              <option value="bars">Barras</option>
              <option value="numbers">Números (01/04)</option>
              <option value="progress">Barra de progreso</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-cms-border pt-2">
            <label className="grid gap-1 font-semibold">
              <span>Tipografía</span>
              <select
                value={config.fontFamily ?? "montserrat"}
                onChange={(e) => patch({ fontFamily: e.target.value as FontFamilyKey })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Tamaño títulos (px)</span>
              <input
                type="number"
                min={14}
                max={72}
                placeholder="Auto"
                value={config.titleSizePx ?? ""}
                onChange={(e) => patch({ titleSizePx: e.target.value ? Number(e.target.value) : undefined })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Color flecha</span>
              <input
                type="color"
                value={config.arrowColor || "#201915"}
                onChange={(e) => patch({ arrowColor: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Color indicador activo</span>
              <input
                type="color"
                value={config.dotActiveColor || "#690e13"}
                onChange={(e) => patch({ dotActiveColor: e.target.value })}
                className="h-9 w-full rounded border border-cms-border"
              />
            </label>
          </div>
        </div>
      </details>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider text-cms-muted">Diapositivas ({slides.length})</span>
          <button
            type="button"
            onClick={() =>
              patch({
                slides: [
                  ...slides,
                  {
                    title: `Diapositiva ${slides.length + 1}`,
                    text: "Contenido editable",
                    buttonLabel: "Ver más",
                    buttonHref: "/contacto",
                  },
                ],
              })
            }
            className="cms-btn-secondary min-h-touch text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar diapositiva</span>
          </button>
        </div>

        {slides.map((slide, idx) => (
          <details key={idx} open={idx === 0} className="rounded-xl border border-cms-border bg-cms-surface p-3">
            <summary className="flex min-h-touch cursor-pointer items-center justify-between gap-1.5 font-bold">
              <span className="truncate">#{idx + 1} · {slide.title || slide.badge || "Diapositiva"}</span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  title="Duplicar"
                  onClick={(e) => {
                    e.preventDefault();
                    patch({ slides: [...slides.slice(0, idx + 1), { ...slide }, ...slides.slice(idx + 1)] });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={(e) => {
                    e.preventDefault();
                    const next = [...slides];
                    [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                    patch({ slides: next });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={slides.length <= 1}
                  onClick={(e) => {
                    e.preventDefault();
                    patch({ slides: slides.filter((_, i) => i !== idx) });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border text-red-700 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            </summary>

            <div className="mt-3 grid gap-2.5">
              {slide.imageId && canReadMedia && (
                <img
                  src={`/api/admin/media/${encodeURIComponent(slide.imageId)}/file`}
                  alt=""
                  className="max-h-32 w-full rounded-lg border border-cms-border object-cover"
                />
              )}
              {canReadMedia && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openImagePicker(slide.imageId, (selection) => {
                        onSlideImageChoice(idx, selection);
                        updateSlide(idx, { imageId: selection.mediaId });
                      })
                    }
                    className="cms-btn-secondary min-h-touch flex-1 text-xs"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{slide.imageId ? "Cambiar imagen" : "Elegir o subir imagen"}</span>
                  </button>
                  {slide.imageId && (
                    <button
                      type="button"
                      onClick={() => updateSlide(idx, { imageId: undefined })}
                      className="cms-btn-secondary min-h-touch text-xs text-red-700"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Insignia / Etiqueta"
                  value={slide.badge ?? ""}
                  onChange={(e) => updateSlide(idx, { badge: e.target.value })}
                  className="min-h-touch rounded border border-cms-border px-2 py-1"
                />
                {/* código nuevo edizon */}
                <VisualIconPicker
                  value={slide.icon ?? ""}
                  onChange={(nextIcon) => updateSlide(idx, { icon: nextIcon || undefined })}
                />
                <select
                  value={slide.imageFit ?? "cover"}
                  onChange={(e) => updateSlide(idx, { imageFit: e.target.value as "cover" | "contain" })}
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                >
                  <option value="cover">Imagen: Recortar</option>
                  <option value="contain">Imagen: Completa</option>
                </select>
                <select
                  value={slide.rating ?? 0}
                  onChange={(e) => updateSlide(idx, { rating: Number(e.target.value) || undefined })}
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                >
                  <option value={0}>Sin estrellas</option>
                  <option value={5}>★★★★★ (5 estrellas)</option>
                  <option value={4}>★★★★ (4 estrellas)</option>
                  <option value={3}>★★★ (3 estrellas)</option>
                </select>
              </div>

              <input
                type="text"
                placeholder="Título o texto principal"
                value={slide.title ?? ""}
                onChange={(e) => updateSlide(idx, { title: e.target.value })}
                className="min-h-touch rounded border border-cms-border px-2 py-1 font-semibold"
              />
              <input
                type="text"
                placeholder="Subtítulo o cargo"
                value={slide.subtitle ?? ""}
                onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
                className="min-h-touch rounded border border-cms-border px-2 py-1"
              />
              <textarea
                rows={2}
                placeholder="Descripción / Cita"
                value={slide.text ?? ""}
                onChange={(e) => updateSlide(idx, { text: e.target.value })}
                className="rounded border border-cms-border px-2 py-1.5"
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Texto del botón"
                  value={slide.buttonLabel ?? ""}
                  onChange={(e) => updateSlide(idx, { buttonLabel: e.target.value })}
                  className="min-h-touch rounded border border-cms-border px-2 py-1"
                />
                <input
                  type="text"
                  placeholder="Enlace (/contacto)"
                  value={slide.buttonHref ?? ""}
                  onChange={(e) => updateSlide(idx, { buttonHref: e.target.value })}
                  className="min-h-touch rounded border border-cms-border px-2 py-1"
                />
                <select
                  value={slide.buttonVariant ?? "solid"}
                  onChange={(e) => updateSlide(idx, { buttonVariant: e.target.value as "solid" | "outline" | "ghost" })}
                  className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                >
                  <option value="solid">Botón sólido</option>
                  <option value="outline">Botón contorno</option>
                  <option value="ghost">Botón suave</option>
                </select>
                <label className="flex min-h-touch items-center gap-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(slide.openInNewTab)}
                    onChange={(e) => updateSlide(idx, { openInNewTab: e.target.checked })}
                  />
                  <span>Nueva pestaña</span>
                </label>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <label className="grid gap-1">
                  <span>Fondo</span>
                  <input
                    type="color"
                    value={slide.cardBg || "#ffffff"}
                    onChange={(e) => updateSlide(idx, { cardBg: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
                <label className="grid gap-1">
                  <span>Texto</span>
                  <input
                    type="color"
                    value={slide.cardText || "#201915"}
                    onChange={(e) => updateSlide(idx, { cardText: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
                <label className="grid gap-1">
                  <span>Botón</span>
                  <input
                    type="color"
                    value={slide.buttonBg || "#690e13"}
                    onChange={(e) => updateSlide(idx, { buttonBg: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
                <label className="grid gap-1">
                  <span>Borde</span>
                  <input
                    type="color"
                    value={slide.borderColor || "#ded6ca"}
                    onChange={(e) => updateSlide(idx, { borderColor: e.target.value })}
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
