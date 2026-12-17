/*
Por qué te di este código: concentra en la pestaña "Diseño y Texto" todos los controles de colores, fondo con imagen, tipografía, tamaños, espaciados y estilo individual de cada texto de la sección.
Qué lógica usé: lee y actualiza el objeto BlockStyle del bloque para cambios globales de la sección, y el mapa TextSlotStyle para personalizar textos puntuales (títulos, subtítulos, botones o párrafos).
Por qué este enfoque: separa la edición visual de la edición de contenido para que el inspector sea limpio, predecible y fácil de usar sin perder los estilos originales de Bustos.
Qué hace paso a paso: muestra paletas rápidas de la firma, selectores de color, tipografía y tamaño, opciones de imagen de fondo y controles desplegables para estilizar cada texto detectado.
*/
"use client";

import { RotateCcw, Image as ImageIcon, Trash2 } from "lucide-react";
import { type ImageSelection } from "../../components/media/image-picker";
import {
  FONT_OPTIONS,
  type BlockStyle,
  type FontFamilyKey,
  type TextSlotStyle,
} from "./section-builder-types";
import { type OpenMediaModalFn } from "./section-elements-canva-inspector";

export type DetectedTextSlot = { key: string; label: string; text: string };

const BUSTOS_SWATCHES = [
  { name: "Claro marfil", bg: "#fbf7f0", text: "#201915", accent: "#c99354" },
  { name: "Blanco puro", bg: "#ffffff", text: "#1c1816", accent: "#690e13" },
  { name: "Vino Bustos", bg: "#690e13", text: "#ffffff", accent: "#c99354" },
  { name: "Espresso oscuro", bg: "#241a15", text: "#f7efe4", accent: "#d4a46a" },
];

// Qué hace: renderiza los controles de diseño completo (colores, fuentes, fondo y estilos por texto) de una sección.
// Para qué: que el cliente pueda adaptar la apariencia visual de cualquier sección o restablecerla al diseño original.
// Pasos: aplica cambios inmediatos en style y textStyles y emite avisos para vista previa en vivo.
// Cómo cambiarla: agrega más paletas predefinidas en BUSTOS_SWATCHES o nuevos sliders de estilo.
export function SectionDesignTypographyInspector({
  style,
  textStyles,
  detectedSlots,
  canReadMedia,
  openImagePicker,
  onChangeStyle,
  onChangeSlotStyle,
  onBackgroundImageChoice,
}: {
  style: BlockStyle;
  textStyles: Record<string, TextSlotStyle>;
  detectedSlots: DetectedTextSlot[];
  canReadMedia: boolean;
  openImagePicker: OpenMediaModalFn;
  onChangeStyle: (next: BlockStyle | null) => void;
  onChangeSlotStyle: (key: string, next: TextSlotStyle | null) => void;
  onBackgroundImageChoice: (selection: ImageSelection) => void;
}) {
  function patchStyle(patch: Partial<BlockStyle>) {
    onChangeStyle({ ...style, ...patch });
  }

  return (
    <div className="grid gap-5 text-xs">
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider text-cms-muted">Paletas rápidas Bustos</span>
          <button
            type="button"
            onClick={() => onChangeStyle(null)}
            className="inline-flex min-h-touch items-center gap-1 rounded-md px-2 text-xs font-semibold text-cms-action hover:bg-cms-surface-alt"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restablecer diseño original</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {BUSTOS_SWATCHES.map((swatch) => (
            <button
              key={swatch.name}
              type="button"
              onClick={() =>
                patchStyle({
                  background: swatch.bg,
                  textColor: swatch.text,
                  accentColor: swatch.accent,
                })
              }
              className="flex min-h-touch items-center gap-2 rounded-lg border border-cms-border bg-cms-surface px-2.5 py-2 text-left hover:border-cms-action"
            >
              <span
                className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                style={{ background: swatch.bg }}
              />
              <span className="font-semibold text-cms-text">{swatch.name}</span>
            </button>
          ))}
        </div>
      </div>

      <fieldset className="grid gap-3 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Colores y degradado de la sección</legend>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 font-semibold">
            <span>Fondo</span>
            <input
              type="color"
              value={style.background || "#fbf7f0"}
              onChange={(e) => patchStyle({ background: e.target.value })}
              className="h-10 w-full cursor-pointer rounded border border-cms-border"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Texto general</span>
            <input
              type="color"
              value={style.textColor || "#201915"}
              onChange={(e) => patchStyle({ textColor: e.target.value })}
              className="h-10 w-full cursor-pointer rounded border border-cms-border"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Color acento</span>
            <input
              type="color"
              value={style.accentColor || "#c99354"}
              onChange={(e) => patchStyle({ accentColor: e.target.value })}
              className="h-10 w-full cursor-pointer rounded border border-cms-border"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Fondo botones</span>
            <input
              type="color"
              value={style.buttonBg || "#690e13"}
              onChange={(e) => patchStyle({ buttonBg: e.target.value })}
              className="h-10 w-full cursor-pointer rounded border border-cms-border"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Texto botones</span>
            <input
              type="color"
              value={style.buttonColor || "#ffffff"}
              onChange={(e) => patchStyle({ buttonColor: e.target.value })}
              className="h-10 w-full cursor-pointer rounded border border-cms-border"
            />
          </label>
        </div>

        {/* código nuevo edizon */}
        <div className="grid gap-2 border-t border-cms-border pt-2.5">
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={Boolean(style.bgGradientEnabled)}
              onChange={(e) =>
                patchStyle({
                  bgGradientEnabled: e.target.checked,
                  ...(e.target.checked && !style.bgGradientFrom ? { bgGradientFrom: "#690e13" } : {}),
                  ...(e.target.checked && !style.bgGradientTo ? { bgGradientTo: "#241a15" } : {}),
                })
              }
            />
            <span>Usar fondo en degradado (2 colores)</span>
          </label>
          {style.bgGradientEnabled && (
            <div className="grid grid-cols-3 gap-2">
              <label className="grid gap-1 font-semibold">
                <span>Inicio</span>
                <input
                  type="color"
                  value={style.bgGradientFrom || "#690e13"}
                  onChange={(e) => patchStyle({ bgGradientFrom: e.target.value })}
                  className="h-9 w-full rounded border border-cms-border"
                />
              </label>
              <label className="grid gap-1 font-semibold">
                <span>Fin</span>
                <input
                  type="color"
                  value={style.bgGradientTo || "#241a15"}
                  onChange={(e) => patchStyle({ bgGradientTo: e.target.value })}
                  className="h-9 w-full rounded border border-cms-border"
                />
              </label>
              <label className="grid gap-1 font-semibold">
                <span>Ángulo ({style.bgGradientAngle ?? 135}°)</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={style.bgGradientAngle ?? 135}
                  onChange={(e) => patchStyle({ bgGradientAngle: Number(e.target.value) })}
                />
              </label>
            </div>
          )}
        </div>
      </fieldset>

      <fieldset className="grid gap-3 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Tipografía y tamaños</legend>
        <label className="grid gap-1 font-semibold">
          <span>Tipo de letra (Fuente)</span>
          <select
            value={style.fontFamily || "montserrat"}
            onChange={(e) => patchStyle({ fontFamily: e.target.value as FontFamilyKey })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          >
            {FONT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 font-semibold">
            <span>Tamaño títulos ({style.headingSize ?? "Auto"} px)</span>
            <input
              type="range"
              min={20}
              max={80}
              value={style.headingSize ?? 42}
              onChange={(e) => patchStyle({ headingSize: Number(e.target.value) })}
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Tamaño párrafos ({style.fontSize ?? "Auto"} px)</span>
            <input
              type="range"
              min={12}
              max={32}
              value={style.fontSize ?? 16}
              onChange={(e) => patchStyle({ fontSize: Number(e.target.value) })}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="grid gap-3 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Alineación y espaciado</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {(["left", "center", "right"] as const).map((align) => (
            <button
              key={align}
              type="button"
              onClick={() => patchStyle({ align })}
              className={`min-h-touch rounded-lg border px-2 py-1.5 font-semibold ${
                style.align === align
                  ? "border-cms-action bg-cms-action text-white"
                  : "border-cms-border bg-cms-surface text-cms-text"
              }`}
            >
              {align === "left" ? "Izquierda" : align === "center" ? "Centro" : "Derecha"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 font-semibold">
            <span>Espacio superior ({style.paddingTop ?? 72} px)</span>
            <input
              type="range"
              min={0}
              max={200}
              value={style.paddingTop ?? 72}
              onChange={(e) => patchStyle({ paddingTop: Number(e.target.value) })}
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Espacio inferior ({style.paddingBottom ?? 72} px)</span>
            <input
              type="range"
              min={0}
              max={200}
              value={style.paddingBottom ?? 72}
              onChange={(e) => patchStyle({ paddingBottom: Number(e.target.value) })}
            />
          </label>
        </div>

        {/* código nuevo edizon */}
        <details className="rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
          <summary className="cursor-pointer font-semibold">Contenedor, ancho, altura y bordes</summary>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <label className="grid gap-1 font-semibold">
              <span>Ancho máximo ({style.maxWidthPx ?? 1240} px)</span>
              <input
                type="range"
                min={640}
                max={1920}
                step={20}
                value={style.maxWidthPx ?? 1240}
                onChange={(e) => patchStyle({ maxWidthPx: Number(e.target.value) })}
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Alto mínimo (px)</span>
              <input
                type="number"
                min={0}
                max={1200}
                placeholder="Auto"
                value={style.minHeightPx ?? ""}
                onChange={(e) => patchStyle({ minHeightPx: e.target.value ? Number(e.target.value) : undefined })}
                className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Margen lateral (px)</span>
              <input
                type="number"
                min={0}
                max={160}
                value={style.paddingX ?? 0}
                onChange={(e) => patchStyle({ paddingX: Number(e.target.value) })}
                className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Redondeo esquinas (px)</span>
              <input
                type="number"
                min={0}
                max={40}
                value={style.borderRadius ?? 0}
                onChange={(e) => patchStyle({ borderRadius: Number(e.target.value) })}
                className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Grosor borde (px)</span>
              <input
                type="number"
                min={0}
                max={12}
                value={style.borderWidth ?? 0}
                onChange={(e) => patchStyle({ borderWidth: Number(e.target.value) })}
                className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
              />
            </label>
            <label className="grid gap-1 font-semibold">
              <span>Color borde</span>
              <input
                type="color"
                value={style.borderColor || "#c99354"}
                onChange={(e) => patchStyle({ borderColor: e.target.value })}
                className="h-10 w-full rounded border border-cms-border bg-white"
              />
            </label>
          </div>
        </details>
      </fieldset>

      {canReadMedia && (
        <fieldset className="grid gap-3 rounded-xl border border-cms-border p-3">
          <legend className="px-1 font-bold text-cms-text">Imagen de fondo de sección</legend>
          {style.backgroundImageId && (
            <img
              src={`/api/admin/media/${encodeURIComponent(style.backgroundImageId)}/file`}
              alt="Fondo de sección"
              className="max-h-28 w-full rounded-lg border border-cms-border object-cover"
            />
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                openImagePicker(style.backgroundImageId, (selection) => {
                  onBackgroundImageChoice(selection);
                  patchStyle({ backgroundImageId: selection.mediaId });
                })
              }
              className="cms-btn-secondary min-h-touch flex-1 text-xs"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{style.backgroundImageId ? "Cambiar fondo" : "Elegir imagen de fondo"}</span>
            </button>
            {style.backgroundImageId && (
              <button
                type="button"
                onClick={() => patchStyle({ backgroundImageId: undefined })}
                className="cms-btn-secondary min-h-touch text-xs text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Quitar</span>
              </button>
            )}
          </div>
          {style.backgroundImageId && (
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 font-semibold">
                <span>Color filtro oscuro</span>
                <input
                  type="color"
                  value={style.overlayColor || "#16110e"}
                  onChange={(e) => patchStyle({ overlayColor: e.target.value })}
                  className="h-10 w-full cursor-pointer rounded border border-cms-border"
                />
              </label>
              <label className="grid gap-1 font-semibold">
                <span>Opacidad filtro ({style.overlayOpacity ?? 45}%)</span>
                <input
                  type="range"
                  min={0}
                  max={90}
                  value={style.overlayOpacity ?? 45}
                  onChange={(e) => patchStyle({ overlayOpacity: Number(e.target.value) })}
                />
              </label>
            </div>
          )}
        </fieldset>
      )}

      {detectedSlots.length > 0 && (
        <details className="rounded-xl border border-cms-border p-3">
          <summary className="min-h-touch cursor-pointer py-1 font-bold text-cms-text">
            Estilo individual por texto ({detectedSlots.length})
          </summary>
          <div className="mt-3 grid gap-3">
            {detectedSlots.map((slot) => {
              const current = textStyles[slot.key] ?? {};
              return (
                <div key={slot.key} className="grid gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-cms-text">
                      {slot.label}: “{slot.text.slice(0, 32)}”
                    </span>
                    {Object.keys(current).length > 0 && (
                      <button
                        type="button"
                        onClick={() => onChangeSlotStyle(slot.key, null)}
                        className="text-[11px] font-semibold text-cms-action hover:underline"
                      >
                        Limpiar
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="grid gap-1">
                      <span>Color</span>
                      <input
                        type="color"
                        value={current.color || "#201915"}
                        onChange={(e) => onChangeSlotStyle(slot.key, { ...current, color: e.target.value })}
                        className="h-9 w-full rounded border border-cms-border"
                      />
                    </label>
                    <label className="grid gap-1">
                      <span>Tamaño (px)</span>
                      <input
                        type="number"
                        min={10}
                        max={120}
                        placeholder="Auto"
                        value={current.fontSize ?? ""}
                        onChange={(e) =>
                          onChangeSlotStyle(slot.key, {
                            ...current,
                            fontSize: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                      />
                    </label>
                    <label className="grid gap-1">
                      <span>Fuente</span>
                      <select
                        value={current.fontFamily ?? ""}
                        onChange={(e) =>
                          onChangeSlotStyle(slot.key, {
                            ...current,
                            fontFamily: (e.target.value || undefined) as FontFamilyKey | undefined,
                          })
                        }
                        className="min-h-touch rounded border border-cms-border bg-white px-1.5 py-1"
                      >
                        <option value="">Heredar</option>
                        {FONT_OPTIONS.map((f) => (
                          <option key={f.value} value={f.value}>{f.label.split(" ")[0]}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {/* código nuevo edizon */}
                  <div className="grid grid-cols-3 gap-2">
                    <label className="grid gap-1">
                      <span>Peso</span>
                      <select
                        value={current.fontWeight ?? ""}
                        onChange={(e) =>
                          onChangeSlotStyle(slot.key, {
                            ...current,
                            fontWeight: (e.target.value || undefined) as TextSlotStyle["fontWeight"],
                          })
                        }
                        className="min-h-touch rounded border border-cms-border bg-white px-1.5 py-1"
                      >
                        <option value="">Normal</option>
                        <option value="300">Ligera</option>
                        <option value="500">Media</option>
                        <option value="600">Seminegrita</option>
                        <option value="700">Negrita</option>
                        <option value="800">Extranegrita</option>
                      </select>
                    </label>
                    <label className="grid gap-1">
                      <span>Mayúsculas</span>
                      <select
                        value={current.textTransform ?? "none"}
                        onChange={(e) =>
                          onChangeSlotStyle(slot.key, {
                            ...current,
                            textTransform: e.target.value as TextSlotStyle["textTransform"],
                          })
                        }
                        className="min-h-touch rounded border border-cms-border bg-white px-1.5 py-1"
                      >
                        <option value="none">Normal</option>
                        <option value="uppercase">MAYÚSCULAS</option>
                        <option value="capitalize">Capitalizado</option>
                      </select>
                    </label>
                    <label className="grid gap-1">
                      <span>Alineación</span>
                      <select
                        value={current.align ?? ""}
                        onChange={(e) =>
                          onChangeSlotStyle(slot.key, {
                            ...current,
                            align: (e.target.value || undefined) as TextSlotStyle["align"],
                          })
                        }
                        className="min-h-touch rounded border border-cms-border bg-white px-1.5 py-1"
                      >
                        <option value="">Auto</option>
                        <option value="left">Izquierda</option>
                        <option value="center">Centro</option>
                        <option value="right">Derecha</option>
                      </select>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
