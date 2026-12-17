/*
Por qué te di este código: provee editores especializados y completos para las secciones clave del sitio: Portada (con carrusel del Hero), Carrusel universal, Tarjetas (Cards) y Formulario de contacto con campos y entrega.
Qué lógica usé: encapsula cada editor como un componente controlado que recibe data y emite cambios limpios hacia el estado del estudio o hacia Partes Globales, reutilizando ImagePicker para cualquier fotografía.
Por qué este enfoque: da control granular sin depender de formularios genéricos rígidos y permite reutilizar el editor del formulario tanto en una página concreta como en los ajustes globales.
Qué hace paso a paso: renderiza controles intuitivos agrupados por bloques (textos, carrusel, imagen, botones, campos del formulario, destinatarios de envío) con botones táctiles de 44px y reordenamiento directo.
*/
"use client";

// código nuevo edizon
import { ArrowDown, ArrowUp, Copy, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { type ImageSelection } from "../../components/media/image-picker";
import { CarouselFullConfigEditor } from "./carousel-full-config-editor";
import {
  defaultBustosContactFields,
  defaultHeroCarouselLabels,
  FONT_OPTIONS,
  type CardItem,
  type CarouselConfig,
  type ContactFormConfig,
  type ContactFormField,
  type FontFamilyKey,
  type HeroCarouselItem,
} from "./section-builder-types";
import { type OpenMediaModalFn } from "./section-elements-canva-inspector";
import { VisualIconPicker } from "./visual-icon-picker";

// Qué hace: edita por completo la sección Portada (Hero), incluyendo su carrusel personalizable en múltiples estilos.
// Para qué: que el cliente pueda cambiar textos, botones, foto principal, pie de foto, principios y estilo/deslizamiento del carrusel del Hero.
// Pasos: divide la edición en textos principales, carrusel avanzado del Hero, imagen y ubicación, leyenda de foto, principios y botones.
// Cómo cambiarla: agrega más controles de Hero si en el futuro añades un video de portada.
export function HeroSectionEditor({
  data,
  locale,
  canReadMedia,
  defaultImagePreview,
  openImagePicker,
  onChange,
  onHeroImageChoice,
  onClearHeroImage,
  onHeroCarouselItemImageChoice,
  focusSection = "all",
}: {
  data: Record<string, unknown>;
  locale?: string;
  canReadMedia: boolean;
  defaultImagePreview?: string;
  openImagePicker: OpenMediaModalFn;
  onChange: (next: Record<string, unknown>) => void;
  onHeroImageChoice: (selection: ImageSelection) => void;
  onClearHeroImage: () => void;
  onHeroCarouselItemImageChoice?: (itemIndex: number, selection: ImageSelection) => void;
  focusSection?: "all" | "carousel";
}) {
  const carouselItems = Array.isArray(data.carouselItems)
    ? (data.carouselItems as HeroCarouselItem[])
    : [];
  const principles = Array.isArray(data.principles)
    ? (data.principles as { label: string; icon?: string }[])
    : [];
  const links = Array.isArray(data.links)
    ? (data.links as { label: string; href: string }[])
    : [];
  const caption = (data.photoCaption && typeof data.photoCaption === "object"
    ? data.photoCaption
    : {}) as { eyebrow?: string; title?: string; subtitle?: string };
  const imageId = typeof data.imageId === "string" ? data.imageId : undefined;
  const heroCarouselStyle = typeof data.carouselStyle === "string" ? data.carouselStyle : "ticker";
  const isRichHeroCarousel = heroCarouselStyle !== "ticker" && heroCarouselStyle !== "ticker-pill";

  function patch(partial: Record<string, unknown>) {
    onChange({ ...data, ...partial });
  }

  return (
    <div className="grid gap-4 text-xs">
      {focusSection !== "carousel" && (
      <fieldset className="grid gap-2.5 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Textos de la portada</legend>
        <label className="grid gap-1 font-semibold">
          <span>Antetítulo</span>
          <input
            type="text"
            maxLength={70}
            value={typeof data.eyebrow === "string" ? data.eyebrow : ""}
            placeholder="Firma de propiedad intelectual"
            onChange={(e) => patch({ eyebrow: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          />
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Título principal *</span>
          <textarea
            rows={2}
            maxLength={180}
            value={typeof data.heading === "string" ? data.heading : ""}
            onChange={(e) => patch({ heading: e.target.value })}
            className="rounded-lg border border-cms-border bg-white px-2.5 py-2 font-semibold"
          />
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Descripción / Bajada</span>
          <textarea
            rows={3}
            maxLength={1000}
            value={typeof data.intro === "string" ? data.intro : ""}
            onChange={(e) => patch({ intro: e.target.value })}
            className="rounded-lg border border-cms-border bg-white px-2.5 py-2"
          />
        </label>
      </fieldset>
      )}

      {/* código nuevo edizon */}
      <fieldset className="grid gap-3 rounded-xl border border-amber-300/80 bg-amber-50/40 p-3">
        <legend className="px-1 font-bold text-cms-action">Carrusel del Hero (totalmente editable)</legend>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex min-h-touch items-center gap-2 font-semibold text-cms-text">
            <input
              type="checkbox"
              checked={data.carouselEnabled !== false}
              onChange={(e) => patch({ carouselEnabled: e.target.checked })}
            />
            <span>Mostrar carrusel en el Hero</span>
          </label>
          {!carouselItems.length && (
            <button
              type="button"
              onClick={() =>
                patch({
                  carouselEnabled: true,
                  carouselItems: defaultHeroCarouselLabels(locale),
                })
              }
              className="cms-btn-secondary min-h-touch text-[11px]"
            >
              Cargar elementos actuales ({locale === "en" ? "EN" : "ES"})
            </button>
          )}
        </div>

        <label className="grid gap-1 font-semibold">
          <span>Estilo visual del carrusel en el Hero</span>
          <select
            value={heroCarouselStyle}
            onChange={(e) => patch({ carouselStyle: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          >
            <option value="ticker">Titular rotativo clásico Bustos</option>
            <option value="ticker-pill">Pastilla elegante rotativa</option>
            <option value="cards">Tarjetas deslizables (Cards)</option>
            <option value="images">Carrusel de imágenes</option>
            <option value="split">Dividido (imagen + texto)</option>
            <option value="marquee">Cinta continua automática (Marquee)</option>
            <option value="coverflow">Escaparate central destacado</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={data.carouselAutoplay !== false}
              onChange={(e) => patch({ carouselAutoplay: e.target.checked })}
            />
            <span>Rotar automáticamente</span>
          </label>
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={data.carouselDraggable !== false}
              onChange={(e) => patch({ carouselDraggable: e.target.checked })}
            />
            <span>Deslizar con mouse/dedo</span>
          </label>
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={data.carouselShowArrows === true}
              onChange={(e) => patch({ carouselShowArrows: e.target.checked })}
            />
            <span>Flechas Anterior/Siguiente</span>
          </label>
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={data.carouselShowPause !== false}
              onChange={(e) => patch({ carouselShowPause: e.target.checked })}
            />
            <span>Botón Pausa / Play</span>
          </label>
          {isRichHeroCarousel && (
            <>
              <label className="flex min-h-touch items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={data.carouselShowDots === true}
                  onChange={(e) => patch({ carouselShowDots: e.target.checked })}
                />
                <span>Indicadores (puntos)</span>
              </label>
              <label className="grid gap-1 font-semibold">
                <span>Columnas visibles</span>
                <select
                  value={typeof data.carouselSlidesPerView === "number" ? data.carouselSlidesPerView : 1}
                  onChange={(e) => patch({ carouselSlidesPerView: Number(e.target.value) })}
                  className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
                >
                  <option value={1}>1 tarjeta</option>
                  <option value={2}>2 columnas</option>
                  <option value={3}>3 columnas</option>
                  <option value={4}>4 columnas</option>
                </select>
              </label>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="grid gap-1 font-semibold">
            <span>Velocidad (ms)</span>
            <input
              type="number"
              min={1000}
              max={20000}
              step={250}
              value={typeof data.carouselSpeedMs === "number" ? data.carouselSpeedMs : 4500}
              onChange={(e) => patch({ carouselSpeedMs: Number(e.target.value) || 4500 })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Transición</span>
            <select
              value={typeof data.carouselTransition === "string" ? data.carouselTransition : "vertical"}
              onChange={(e) => patch({ carouselTransition: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            >
              <option value="vertical">Rotación vertical</option>
              <option value="slide">Deslizar lateral</option>
              <option value="fade">Desvanecer</option>
              <option value="scale">Zoom suave</option>
            </select>
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Color texto / acento</span>
            <input
              type="color"
              value={typeof data.carouselColor === "string" ? data.carouselColor : "#c99354"}
              onChange={(e) => patch({ carouselColor: e.target.value })}
              className="h-10 w-full cursor-pointer rounded border border-cms-border"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Tamaño texto (px)</span>
            <input
              type="number"
              min={12}
              max={56}
              placeholder="Auto"
              value={typeof data.carouselFontSize === "number" ? data.carouselFontSize : ""}
              onChange={(e) => patch({ carouselFontSize: e.target.value ? Number(e.target.value) : undefined })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
            />
          </label>
          <label className="col-span-2 grid gap-1 font-semibold">
            <span>Tipografía del carrusel</span>
            <select
              value={typeof data.carouselFontFamily === "string" ? data.carouselFontFamily : "montserrat"}
              onChange={(e) => patch({ carouselFontFamily: e.target.value as FontFamilyKey })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-2">
          {carouselItems.map((item, idx) => (
            <div key={idx} className="grid gap-2 rounded-lg border border-cms-border bg-white p-2.5">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-cms-muted">#{idx + 1}</span>
                <input
                  type="text"
                  value={item.label}
                  placeholder="Título o servicio del carrusel"
                  onChange={(e) =>
                    patch({
                      carouselItems: carouselItems.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)),
                    })
                  }
                  className="min-h-touch flex-1 rounded border border-cms-border px-2 py-1 font-semibold"
                />
                <button
                  type="button"
                  aria-label="Subir elemento del carrusel"
                  disabled={idx === 0}
                  onClick={() => {
                    const next = [...carouselItems];
                    [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                    patch({ carouselItems: next });
                  }}
                  className="grid h-9 w-9 place-items-center rounded border border-cms-border disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Quitar elemento del carrusel"
                  onClick={() => patch({ carouselItems: carouselItems.filter((_, i) => i !== idx) })}
                  className="grid h-9 w-9 place-items-center rounded border border-cms-border text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={item.href ?? ""}
                placeholder="Enlace opcional (ej. /areas-de-practica/marcas)"
                onChange={(e) =>
                  patch({
                    carouselItems: carouselItems.map((row, i) =>
                      i === idx ? { ...row, href: e.target.value || undefined } : row,
                    ),
                  })
                }
                className="min-h-touch rounded border border-cms-border px-2 py-1 text-[11px]"
              />
              {isRichHeroCarousel && (
                <div className="grid gap-2 border-t border-cms-border pt-2">
                  {canReadMedia && (
                    <div className="flex items-center gap-2">
                      {item.imageId && (
                        <img
                          src={`/api/admin/media/${encodeURIComponent(item.imageId)}/file`}
                          alt=""
                          className="h-10 w-14 rounded border border-cms-border object-cover"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          openImagePicker(item.imageId, (selection) => {
                            onHeroCarouselItemImageChoice?.(idx, selection);
                            patch({
                              carouselItems: carouselItems.map((row, i) =>
                                i === idx ? { ...row, imageId: selection.mediaId } : row,
                              ),
                            });
                          })
                        }
                        className="cms-btn-secondary min-h-touch flex-1 text-[11px]"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span>{item.imageId ? "Cambiar imagen" : "Imagen opcional"}</span>
                      </button>
                    </div>
                  )}
                  <input
                    type="text"
                    value={item.subtitle ?? ""}
                    placeholder="Subtítulo opcional"
                    onChange={(e) =>
                      patch({
                        carouselItems: carouselItems.map((row, i) =>
                          i === idx ? { ...row, subtitle: e.target.value || undefined } : row,
                        ),
                      })
                    }
                    className="min-h-touch rounded border border-cms-border px-2 py-1 text-[11px]"
                  />
                  <textarea
                    rows={2}
                    value={item.text ?? ""}
                    placeholder="Texto descriptivo opcional"
                    onChange={(e) =>
                      patch({
                        carouselItems: carouselItems.map((row, i) =>
                          i === idx ? { ...row, text: e.target.value || undefined } : row,
                        ),
                      })
                    }
                    className="rounded border border-cms-border px-2 py-1 text-[11px]"
                  />
                </div>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => patch({ carouselItems: [...carouselItems, { label: "Nuevo servicio destacado", href: "/contacto" }] })}
            className="cms-btn-secondary min-h-touch text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar elemento al carrusel del Hero</span>
          </button>
        </div>
      </fieldset>

      {focusSection !== "carousel" && (
      <>
      <fieldset className="grid gap-3 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Imagen principal y tamaño</legend>
        {imageId && canReadMedia ? (
          <img
            src={`/api/admin/media/${encodeURIComponent(imageId)}/file`}
            alt="Imagen del Hero"
            className="max-h-40 w-full rounded-lg border border-cms-border object-cover"
          />
        ) : defaultImagePreview ? (
          <img
            src={defaultImagePreview}
            alt="Imagen actual de portada"
            className="max-h-40 w-full rounded-lg border border-cms-border object-cover"
          />
        ) : null}
        {canReadMedia && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                openImagePicker(imageId, (selection) => {
                  onHeroImageChoice(selection);
                  patch({ imageId: selection.mediaId });
                })
              }
              className="cms-btn-secondary min-h-touch flex-1 text-xs"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{imageId ? "Cambiar foto" : "Elegir o subir foto"}</span>
            </button>
            {imageId && (
              <button
                type="button"
                onClick={() => {
                  onClearHeroImage();
                  patch({ imageId: undefined });
                }}
                className="cms-btn-secondary min-h-touch text-xs text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Restaurar original</span>
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {/* código nuevo edizon */}
          <label className="col-span-2 grid gap-1 font-semibold">
            <span>Posición de la imagen respecto al texto</span>
            <select
              value={typeof data.imageLayout === "string" ? data.imageLayout : "right"}
              onChange={(e) => patch({ imageLayout: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2 py-1"
            >
              <option value="right">A la derecha del texto (2 columnas)</option>
              <option value="left">A la izquierda del texto (2 columnas)</option>
              <option value="bottom">Debajo del texto</option>
              <option value="top">Arriba del texto</option>
              <option value="background">De fondo detrás del texto</option>
            </select>
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Ajuste de imagen</span>
            <select
              value={typeof data.imageFit === "string" ? data.imageFit : "cover"}
              onChange={(e) => patch({ imageFit: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2 py-1"
            >
              <option value="cover">Llenar marco (Cover)</option>
              <option value="contain">Mostrar completa (Contain)</option>
            </select>
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Encuadre</span>
            <select
              value={typeof data.imagePosition === "string" ? data.imagePosition : "center"}
              onChange={(e) => patch({ imagePosition: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2 py-1"
            >
              <option value="center">Centro</option>
              <option value="top">Arriba (rostro)</option>
              <option value="bottom">Abajo</option>
              <option value="left">Izquierda</option>
              <option value="right">Derecha</option>
            </select>
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Ancho ({typeof data.imageWidthPct === "number" ? data.imageWidthPct : 100}%)</span>
            <input
              type="range"
              min={40}
              max={100}
              value={typeof data.imageWidthPct === "number" ? data.imageWidthPct : 100}
              onChange={(e) => patch({ imageWidthPct: Number(e.target.value) })}
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Alto (px, opcional)</span>
            <input
              type="number"
              min={180}
              max={900}
              placeholder="Auto"
              value={typeof data.imageHeightPx === "number" ? data.imageHeightPx : ""}
              onChange={(e) =>
                patch({ imageHeightPx: e.target.value ? Number(e.target.value) : undefined })
              }
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2 py-1"
            />
          </label>
        </div>

        <details className="rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
          <summary className="cursor-pointer font-semibold">Leyenda sobre la fotografía</summary>
          <div className="mt-2.5 grid gap-2">
            <input
              type="text"
              placeholder="Etiqueta superior (ej. PERSONAS DETRÁS DE CADA ESTRATEGIA)"
              value={caption.eyebrow ?? ""}
              onChange={(e) => patch({ photoCaption: { ...caption, eyebrow: e.target.value } })}
              className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
            />
            <input
              type="text"
              placeholder="Nombre destacado (ej. Henry Bustos)"
              value={caption.title ?? ""}
              onChange={(e) => patch({ photoCaption: { ...caption, title: e.target.value } })}
              className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
            />
            <input
              type="text"
              placeholder="Cargo (ej. Socio fundador)"
              value={caption.subtitle ?? ""}
              onChange={(e) => patch({ photoCaption: { ...caption, subtitle: e.target.value } })}
              className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
            />
          </div>
        </details>
      </fieldset>

      <fieldset className="grid gap-2.5 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Botones de la portada</legend>
        {links.map((link, idx) => (
          <div key={idx} className="grid gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={link.label}
                placeholder="Texto del botón"
                onChange={(e) =>
                  patch({ links: links.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)) })
                }
                className="min-h-touch flex-1 rounded border border-cms-border bg-white px-2 py-1"
              />
              <button
                type="button"
                aria-label="Quitar botón"
                onClick={() => patch({ links: links.filter((_, i) => i !== idx) })}
                className="grid h-10 w-10 place-items-center rounded border border-cms-border bg-white text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={link.href}
              placeholder="/contacto o /areas-de-practica"
              onChange={(e) =>
                patch({ links: links.map((row, i) => (i === idx ? { ...row, href: e.target.value } : row)) })
              }
              className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => patch({ links: [...links, { label: "Hablemos de su caso", href: "/contacto" }] })}
          className="cms-btn-secondary min-h-touch text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Agregar botón</span>
        </button>
      </fieldset>

      <details className="rounded-xl border border-cms-border p-3">
        <summary className="cursor-pointer font-bold text-cms-text">
          Pilares / Principios del Hero ({principles.length || 3})
        </summary>
        <div className="mt-3 grid gap-2">
          {!principles.length && (
            <button
              type="button"
              onClick={() =>
                patch({
                  principles: [
                    { label: "Estrategia", icon: "target" },
                    { label: "Protección", icon: "shield" },
                    { label: "Crecimiento", icon: "trending-up" },
                  ],
                })
              }
              className="cms-btn-secondary text-xs"
            >
              Personalizar los 3 pilares actuales
            </button>
          )}
          {principles.map((p, idx) => (
            <div key={idx} className="grid gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt p-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={p.label}
                  onChange={(e) =>
                    patch({
                      principles: principles.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)),
                    })
                  }
                  className="min-h-touch flex-1 rounded border border-cms-border bg-white px-2"
                />
                <button
                  type="button"
                  onClick={() => patch({ principles: principles.filter((_, i) => i !== idx) })}
                  className="grid h-10 w-10 place-items-center rounded border border-cms-border bg-white text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <VisualIconPicker
                value={p.icon ?? "shield"}
                allowClear={false}
                onChange={(nextIcon) =>
                  patch({
                    principles: principles.map((row, i) => (i === idx ? { ...row, icon: nextIcon } : row)),
                  })
                }
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => patch({ principles: [...principles, { label: "Nuevo pilar", icon: "check" }] })}
            className="cms-btn-secondary min-h-touch text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar pilar</span>
          </button>
        </div>
      </details>
      </>
      )}
    </div>
  );
}

// código nuevo edizon
// Qué hace: edita una sección Carrusel universal delegando estilo, movimiento, controles y slides al editor unificado.
// Para qué: crear o modificar cualquier carrusel de tarjetas, imágenes, texto rotativo, testimonios o cinta continua.
// Pasos: gestiona encabezado de la sección y sincroniza el resto de campos mediante CarouselFullConfigEditor.
// Cómo cambiarla: agrega más controles de encabezado si la sección Carrusel incorpora subtítulos extra.
export function CarouselSectionEditor({
  data,
  variant,
  canReadMedia,
  openImagePicker,
  onChange,
  onChangeVariant,
  onSlideImageChoice,
}: {
  data: Record<string, unknown>;
  variant?: string;
  canReadMedia: boolean;
  openImagePicker: OpenMediaModalFn;
  onChange: (next: Record<string, unknown>) => void;
  onChangeVariant?: (nextVariant: string) => void;
  onSlideImageChoice: (slideIndex: number, selection: ImageSelection) => void;
}) {
  const patch = (partial: Record<string, unknown>) => onChange({ ...data, ...partial });

  return (
    <div className="grid gap-4 text-xs">
      <fieldset className="grid gap-2.5 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Encabezado del carrusel</legend>
        <input
          type="text"
          placeholder="Antetítulo opcional"
          value={typeof data.eyebrow === "string" ? data.eyebrow : ""}
          onChange={(e) => patch({ eyebrow: e.target.value })}
          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
        />
        <input
          type="text"
          placeholder="Título del carrusel"
          value={typeof data.heading === "string" ? data.heading : ""}
          onChange={(e) => patch({ heading: e.target.value })}
          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5 font-semibold"
        />
        <textarea
          rows={2}
          placeholder="Descripción opcional"
          value={typeof data.intro === "string" ? data.intro : ""}
          onChange={(e) => patch({ intro: e.target.value })}
          className="rounded-lg border border-cms-border bg-white px-2.5 py-2"
        />
      </fieldset>

      <CarouselFullConfigEditor
        config={data as CarouselConfig}
        variantOverride={variant}
        showStyleSelector
        canReadMedia={canReadMedia}
        openImagePicker={openImagePicker}
        onChangeVariant={onChangeVariant}
        onChange={(nextConfig) => onChange({ ...data, ...nextConfig })}
        onSlideImageChoice={onSlideImageChoice}
      />
    </div>
  );
}

// Qué hace: edita una sección de Tarjetas (Cards) con columnas, separación, bordes e ítems editables.
// Para qué: permitir diseñar tarjetas de servicios, planes o beneficios con distribución personalizada.
// Pasos: ajusta columnas/colores globales de las cards y permite crear, reordenar y editar cada tarjeta.
// Cómo cambiarla: agrega más controles por tarjeta si necesitas fechas o precios.
export function CardsGridSectionEditor({
  data,
  canReadMedia,
  openImagePicker,
  onChange,
  onCardImageChoice,
}: {
  data: Record<string, unknown>;
  canReadMedia: boolean;
  openImagePicker: OpenMediaModalFn;
  onChange: (next: Record<string, unknown>) => void;
  onCardImageChoice: (itemIndex: number, selection: ImageSelection) => void;
}) {
  const items = Array.isArray(data.items) ? (data.items as CardItem[]) : [];
  const patch = (partial: Record<string, unknown>) => onChange({ ...data, ...partial });

  return (
    <div className="grid gap-4 text-xs">
      <fieldset className="grid gap-2.5 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Distribución y diseño de tarjetas</legend>
        <input
          type="text"
          placeholder="Antetítulo opcional"
          value={typeof data.eyebrow === "string" ? data.eyebrow : ""}
          onChange={(e) => patch({ eyebrow: e.target.value })}
          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
        />
        <input
          type="text"
          placeholder="Título de la sección"
          value={typeof data.heading === "string" ? data.heading : ""}
          onChange={(e) => patch({ heading: e.target.value })}
          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5 font-semibold"
        />
        <textarea
          rows={2}
          placeholder="Descripción opcional"
          value={typeof data.intro === "string" ? data.intro : ""}
          onChange={(e) => patch({ intro: e.target.value })}
          className="rounded-lg border border-cms-border bg-white px-2.5 py-2"
        />
        <div className="grid grid-cols-3 gap-2">
          <label className="grid gap-1 font-semibold">
            <span>Columnas</span>
            <select
              value={typeof data.columns === "number" ? data.columns : 3}
              onChange={(e) => patch({ columns: Number(e.target.value) })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            >
              <option value={1}>1 col</option>
              <option value={2}>2 cols</option>
              <option value={3}>3 cols</option>
              <option value={4}>4 cols</option>
            </select>
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Espacio (px)</span>
            <input
              type="number"
              min={8}
              max={48}
              value={typeof data.gapPx === "number" ? data.gapPx : 24}
              onChange={(e) => patch({ gapPx: Number(e.target.value) || 24 })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Radio (px)</span>
            <input
              type="number"
              min={0}
              max={32}
              value={typeof data.cardRadius === "number" ? data.cardRadius : 14}
              onChange={(e) => patch({ cardRadius: Number(e.target.value) || 0 })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            />
          </label>
        </div>
        {/* código nuevo edizon */}
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1 font-semibold">
            <span>Alineación</span>
            <select
              value={typeof data.contentAlign === "string" ? data.contentAlign : "left"}
              onChange={(e) => patch({ contentAlign: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            >
              <option value="left">Izquierda</option>
              <option value="center">Centro</option>
              <option value="right">Derecha</option>
            </select>
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Sombra</span>
            <select
              value={typeof data.shadow === "string" ? data.shadow : "soft"}
              onChange={(e) => patch({ shadow: e.target.value })}
              className="min-h-touch rounded-lg border border-cms-border bg-white px-2"
            >
              <option value="none">Sin sombra</option>
              <option value="soft">Suave</option>
              <option value="strong">Pronunciada</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <label className="grid gap-1 font-semibold">
            <span>Fondo card</span>
            <input
              type="color"
              value={typeof data.cardBg === "string" ? data.cardBg : "#ffffff"}
              onChange={(e) => patch({ cardBg: e.target.value })}
              className="h-9 w-full rounded border border-cms-border"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Texto card</span>
            <input
              type="color"
              value={typeof data.cardText === "string" ? data.cardText : "#201915"}
              onChange={(e) => patch({ cardText: e.target.value })}
              className="h-9 w-full rounded border border-cms-border"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Borde card</span>
            <input
              type="color"
              value={typeof data.cardBorder === "string" ? data.cardBorder : "#ded6ca"}
              onChange={(e) => patch({ cardBorder: e.target.value })}
              className="h-9 w-full rounded border border-cms-border"
            />
          </label>
        </div>
      </fieldset>

      <div className="grid gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider text-cms-muted">Tarjetas ({items.length})</span>
          <button
            type="button"
            onClick={() =>
              patch({
                items: [
                  ...items,
                  { title: `Nueva tarjeta ${items.length + 1}`, icon: "shield", text: "Descripción de la tarjeta.", buttonLabel: "Consultar", buttonHref: "/contacto" },
                ],
              })
            }
            className="cms-btn-secondary text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar tarjeta</span>
          </button>
        </div>

        {items.map((item, idx) => (
          <details key={idx} open={idx === 0} className="rounded-xl border border-cms-border bg-cms-surface p-3">
            <summary className="flex min-h-touch cursor-pointer items-center justify-between gap-2 font-bold">
              <span className="truncate">#{idx + 1} · {item.title || "Tarjeta"}</span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  title="Duplicar tarjeta"
                  onClick={(e) => {
                    e.preventDefault();
                    patch({ items: [...items.slice(0, idx + 1), { ...item }, ...items.slice(idx + 1)] });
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
                    const next = [...items];
                    [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                    patch({ items: next });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={(e) => {
                    e.preventDefault();
                    patch({ items: items.filter((_, i) => i !== idx) });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border text-red-700 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            </summary>

            <div className="mt-3 grid gap-2.5">
              {item.imageId && canReadMedia && (
                <img
                  src={`/api/admin/media/${encodeURIComponent(item.imageId)}/file`}
                  alt=""
                  className="max-h-28 w-full rounded-lg border border-cms-border object-cover"
                />
              )}
              {canReadMedia && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openImagePicker(item.imageId, (selection) => {
                        onCardImageChoice(idx, selection);
                        patch({
                          items: items.map((c, i) => (i === idx ? { ...c, imageId: selection.mediaId } : c)),
                        });
                      })
                    }
                    className="cms-btn-secondary flex-1 text-xs"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{item.imageId ? "Cambiar imagen" : "Agregar imagen"}</span>
                  </button>
                  {item.imageId && (
                    <button
                      type="button"
                      onClick={() =>
                        patch({ items: items.map((c, i) => (i === idx ? { ...c, imageId: undefined } : c)) })
                      }
                      className="cms-btn-secondary text-xs text-red-700"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <VisualIconPicker
                  value={item.icon ?? ""}
                  onChange={(nextIcon) =>
                    patch({ items: items.map((c, i) => (i === idx ? { ...c, icon: nextIcon || undefined } : c)) })
                  }
                />
                <input
                  type="text"
                  placeholder="Etiqueta / Badge"
                  value={item.badge ?? ""}
                  onChange={(e) =>
                    patch({ items: items.map((c, i) => (i === idx ? { ...c, badge: e.target.value } : c)) })
                  }
                  className="min-h-touch rounded border border-cms-border px-2 py-1"
                />
              </div>
              <input
                type="text"
                placeholder="Título *"
                value={item.title}
                onChange={(e) =>
                  patch({ items: items.map((c, i) => (i === idx ? { ...c, title: e.target.value } : c)) })
                }
                className="min-h-touch rounded border border-cms-border px-2 py-1 font-semibold"
              />
              <textarea
                rows={2}
                placeholder="Descripción"
                value={item.text ?? ""}
                onChange={(e) =>
                  patch({ items: items.map((c, i) => (i === idx ? { ...c, text: e.target.value } : c)) })
                }
                className="rounded border border-cms-border px-2 py-1.5"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Texto del botón"
                  value={item.buttonLabel ?? ""}
                  onChange={(e) =>
                    patch({ items: items.map((c, i) => (i === idx ? { ...c, buttonLabel: e.target.value } : c)) })
                  }
                  className="min-h-touch rounded border border-cms-border px-2 py-1"
                />
                <input
                  type="text"
                  placeholder="Enlace (/contacto)"
                  value={item.buttonHref ?? ""}
                  onChange={(e) =>
                    patch({ items: items.map((c, i) => (i === idx ? { ...c, buttonHref: e.target.value } : c)) })
                  }
                  className="min-h-touch rounded border border-cms-border px-2 py-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1">
                  <span>Fondo botón</span>
                  <input
                    type="color"
                    value={item.buttonBg || "#690e13"}
                    onChange={(e) =>
                      patch({ items: items.map((c, i) => (i === idx ? { ...c, buttonBg: e.target.value } : c)) })
                    }
                    className="h-9 w-full rounded border border-cms-border"
                  />
                </label>
                <label className="grid gap-1">
                  <span>Texto botón</span>
                  <input
                    type="color"
                    value={item.buttonColor || "#ffffff"}
                    onChange={(e) =>
                      patch({ items: items.map((c, i) => (i === idx ? { ...c, buttonColor: e.target.value } : c)) })
                    }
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

// Qué hace: edita textos, campos dinámicos (inputs) y destino de mensajes del Formulario de Contacto.
// Para qué: personalizar cada campo del formulario y definir dónde llegan las consultas (CMS, correo, WhatsApp, webhook).
// Pasos: agrupa controles de textos, constructor de campos reordenables y configuración de envío/notificaciones.
// Cómo cambiarla: agrega más tipos de entrada si el formulario incorpora archivos o campos numéricos.
export function ContactFormSectionEditor({
  value,
  onChange,
}: {
  value: ContactFormConfig;
  onChange: (next: ContactFormConfig) => void;
}) {
  const fields = value.fields ?? [];
  const delivery = value.delivery ?? { saveToCms: true };

  function patch(partial: Partial<ContactFormConfig>) {
    onChange({ ...value, ...partial });
  }

  function addField() {
    const idx = fields.length + 1;
    const nextField: ContactFormField = {
      id: `field-${Date.now().toString(36)}`,
      name: `campo_${idx}`,
      label: `Nuevo campo ${idx}`,
      type: "text",
      placeholder: "",
      required: false,
      width: "full",
    };
    patch({ fields: [...fields, nextField] });
  }

  function updateField(index: number, partial: Partial<ContactFormField>) {
    patch({ fields: fields.map((f, i) => (i === index ? { ...f, ...partial } : f)) });
  }

  return (
    <div className="grid gap-4 text-xs">
      <fieldset className="grid gap-2.5 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Textos y botón del formulario</legend>
        <input
          type="text"
          placeholder="Antetítulo (ej. FORMULARIO DE CONTACTO)"
          data-part-field="eyebrow" value={value.eyebrow ?? ""}
          onChange={(e) => patch({ eyebrow: e.target.value })}
          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
        />
        <input
          type="text"
          placeholder="Título del formulario (ej. Cuéntenos su caso.)"
          data-part-field="heading" value={value.heading ?? ""}
          onChange={(e) => patch({ heading: e.target.value })}
          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5 font-semibold"
        />
        <textarea
          rows={2}
          placeholder="Introducción / instrucciones"
          data-part-field="intro" value={value.intro ?? ""}
          onChange={(e) => patch({ intro: e.target.value })}
          className="rounded-lg border border-cms-border bg-white px-2.5 py-2"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Texto botón enviar"
            data-part-field="submitLabel" value={value.submitLabel ?? ""}
            onChange={(e) => patch({ submitLabel: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          />
          <input
            type="text"
            placeholder="Título mensaje enviado"
            value={value.successHeading ?? ""}
            onChange={(e) => patch({ successHeading: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          />
        </div>
        <textarea
          rows={2}
          placeholder="Mensaje de éxito personalizado"
          value={value.successMessage ?? ""}
          onChange={(e) => patch({ successMessage: e.target.value })}
          className="rounded-lg border border-cms-border bg-white px-2.5 py-2"
        />
        <input
          type="text"
          placeholder="Texto aviso de privacidad"
          data-part-field="privacyText" value={value.privacyText ?? ""}
          onChange={(e) => patch({ privacyText: e.target.value })}
          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
        />
        {(["privacyLabel","privacyHref","privacySuffix"] as const).map((key,i)=>
          <label key={key}>{["Texto del enlace de privacidad","Destino","Texto después del enlace"][i]}
            <input className="cms-input" data-part-field={key} value={value[key] ?? ""} placeholder={i===1?"/privacidad":"Usar texto original"} onChange={e=>patch({[key]:e.target.value})}/>
          </label>)}
        {!fields.length && <details><summary className="cursor-pointer font-bold">Campos del formulario original</summary>
        {['name', 'email', 'phone', 'country', 'topic', 'message'].map((name,i)=><div key={name} className="grid gap-2 py-2">
          <strong>{['Nombre completo', 'Correo electrónico', 'Teléfono', 'País relacionado', 'Tema de consulta', 'Describa brevemente su necesidad'][i]}</strong>
          {["label-","placeholder-"].map(prefix=><label key={prefix}>{prefix==="label-"?"Etiqueta":"Texto de ayuda"}
          <input className="cms-input" data-part-field={prefix+name} maxLength={200} placeholder="Usar original"
            value={value.nativeFields?.[prefix+name] ?? ""} onChange={e=>patch({nativeFields:{...value.nativeFields,[prefix+name]:e.target.value}})}/></label>)}
        </div>)}</details>}
        <input
          type="text"
          placeholder="Nota al pie (* Campos obligatorios...)"
          data-part-field="footnote" value={value.footnote ?? ""}
          onChange={(e) => patch({ footnote: e.target.value })}
          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
        />
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1 font-semibold">
            <span>Color fondo botón</span>
            <input
              type="color"
              value={value.buttonBg || "#690e13"}
              onChange={(e) => patch({ buttonBg: e.target.value })}
              className="h-9 w-full rounded border border-cms-border"
            />
          </label>
          <label className="grid gap-1 font-semibold">
            <span>Color texto botón</span>
            <input
              type="color"
              value={value.buttonText || "#ffffff"}
              onChange={(e) => patch({ buttonText: e.target.value })}
              className="h-9 w-full rounded border border-cms-border"
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="grid gap-3 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Campos del formulario ({fields.length || "Por defecto"})</legend>
        <div className="flex flex-wrap gap-2">
          {!fields.length && (
            <button
              type="button"
              onClick={() => patch({ fields: defaultBustosContactFields() })}
              className="cms-btn-secondary min-h-touch flex-1 text-xs"
            >
              Cargar campos actuales para editarlos
            </button>
          )}
          <button type="button" onClick={addField} className="cms-btn-secondary min-h-touch text-xs">
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar campo</span>
          </button>
        </div>

        {fields.map((field, idx) => (
          <details key={field.id} className="rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
            <summary className="flex min-h-touch cursor-pointer items-center justify-between gap-2 font-bold">
              <span className="truncate">{field.label} ({field.type})</span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={(e) => {
                    e.preventDefault();
                    const next = [...fields];
                    [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                    patch({ fields: next });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border bg-white disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === fields.length - 1}
                  onClick={(e) => {
                    e.preventDefault();
                    const next = [...fields];
                    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                    patch({ fields: next });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border bg-white disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    patch({ fields: fields.filter((_, i) => i !== idx) });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border bg-white text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            </summary>

            <div className="mt-2.5 grid gap-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 font-semibold">
                  <span>Etiqueta visible *</span>
                  <input
                    type="text"
                    data-part-field={`field-${field.id}`} value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                  />
                </label>
                <label className="grid gap-1 font-semibold">
                  <span>Nombre interno</span>
                  <input
                    type="text"
                    value={field.name}
                    onChange={(e) =>
                      updateField(idx, { name: e.target.value.replace(/[^a-zA-Z0-9_-]/g, "") || `campo_${idx + 1}` })
                    }
                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="grid gap-1 font-semibold">
                  <span>Tipo</span>
                  <select
                    value={field.type}
                    onChange={(e) => updateField(idx, { type: e.target.value as ContactFormField["type"] })}
                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                  >
                    <option value="text">Texto</option>
                    <option value="email">Correo</option>
                    <option value="tel">Teléfono</option>
                    <option value="select">Desplegable</option>
                    <option value="textarea">Mensaje largo</option>
                    <option value="date">Fecha</option>
                    <option value="checkbox">Casilla</option>
                  </select>
                </label>
                <label className="grid gap-1 font-semibold">
                  <span>Ancho</span>
                  <select
                    value={field.width ?? "full"}
                    onChange={(e) => updateField(idx, { width: e.target.value as "full" | "half" })}
                    className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
                  >
                    <option value="full">Ancho completo</option>
                    <option value="half">Media fila</option>
                  </select>
                </label>
                <label className="flex min-h-touch items-center gap-1.5 pt-4 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(field.required)}
                    onChange={(e) => updateField(idx, { required: e.target.checked })}
                  />
                  <span>Obligatorio</span>
                </label>
              </div>
              <input
                type="text"
                placeholder="Texto de ayuda (placeholder)"
                data-part-field={`custom-${field.id}`} value={field.placeholder ?? ""}
                onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
              />
              {field.type === "select" && (
                <label className="grid gap-1 font-semibold">
                  <span>Opciones (una por línea)</span>
                  <textarea
                    rows={3}
                    value={(field.options ?? []).join("\n")}
                    onChange={(e) =>
                      updateField(idx, {
                        options: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="rounded border border-cms-border bg-white px-2 py-1.5"
                  />
                </label>
              )}
            </div>
          </details>
        ))}
      </fieldset>

      <fieldset className="grid gap-2.5 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">A dónde llegan los mensajes</legend>
        <label className="flex min-h-touch items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={delivery.saveToCms !== false}
            onChange={(e) => patch({ delivery: { ...delivery, saveToCms: e.target.checked } })}
          />
          <span>Guardar consultas en la bandeja Contactos del CMS</span>
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Enviar copia por correo a:</span>
          <input
            type="email"
            placeholder="abogados@bustosabogados.com"
            value={delivery.recipientEmail ?? ""}
            onChange={(e) => patch({ delivery: { ...delivery, recipientEmail: e.target.value || undefined } })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          />
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Asunto del correo</span>
          <input
            type="text"
            placeholder="Nueva consulta web Bustos Abogados"
            value={delivery.emailSubject ?? ""}
            onChange={(e) => patch({ delivery: { ...delivery, emailSubject: e.target.value || undefined } })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          />
        </label>
        <div className="grid gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={Boolean(delivery.whatsappEnabled)}
              onChange={(e) => patch({ delivery: { ...delivery, whatsappEnabled: e.target.checked } })}
            />
            <span>Mostrar botón de continuar por WhatsApp al enviar</span>
          </label>
          {delivery.whatsappEnabled && (
            <>
              <input
                type="text"
                placeholder="Número WhatsApp con indicativo (ej. 573001234567)"
                value={delivery.whatsappNumber ?? ""}
                onChange={(e) => patch({ delivery: { ...delivery, whatsappNumber: e.target.value || undefined } })}
                className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
              />
              <input
                type="text"
                placeholder="Mensaje inicial para WhatsApp"
                value={delivery.whatsappIntro ?? ""}
                onChange={(e) => patch({ delivery: { ...delivery, whatsappIntro: e.target.value || undefined } })}
                className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
              />
            </>
          )}
        </div>
        <div className="grid gap-2 rounded-lg border border-cms-border bg-cms-surface-alt p-2.5">
          <label className="flex min-h-touch items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={Boolean(delivery.webhookEnabled)}
              onChange={(e) => patch({ delivery: { ...delivery, webhookEnabled: e.target.checked } })}
            />
            <span>Enviar también a un Webhook externo (HTTPS)</span>
          </label>
          {delivery.webhookEnabled && (
            <input
              type="url"
              placeholder="https://hooks.ejemplo.com/consultas"
              value={delivery.webhookUrl ?? ""}
              onChange={(e) => patch({ delivery: { ...delivery, webhookUrl: e.target.value || undefined } })}
              className="min-h-touch rounded border border-cms-border bg-white px-2 py-1"
            />
          )}
        </div>
      </fieldset>
    </div>
  );
}

// código nuevo edizon
// Qué hace: edita visualmente secciones de marcas que confían o menciones en prensa permitiendo agregar, reordenar, borrar o subir logos y enlaces.
// Para qué: hacer la Sección 02 (Marcas que confían) y prensa 100% editables sin formularios ocultos.
// Pasos: gestiona el título, selector de diseño (logos o prensa) y cada tarjeta de marca con imagen, nombre y enlace.
// Cómo cambiarla: agrega aquí nuevos campos si se incorporan subtítulos o descripciones por marca.
export function BrandGridSectionEditor({
  data,
  variant,
  canReadMedia,
  openImagePicker,
  onChange,
  onChangeVariant,
  onItemImageChoice,
}: {
  data: Record<string, unknown>;
  variant: string;
  canReadMedia: boolean;
  openImagePicker: OpenMediaModalFn;
  onChange: (next: Record<string, unknown>) => void;
  onChangeVariant: (nextVariant: string) => void;
  onItemImageChoice: (itemIndex: number, selection: ImageSelection) => void;
}) {
  const items = Array.isArray(data.items)
    ? (data.items as { name?: string; url?: string; imageId?: string }[])
    : [];
  const patch = (partial: Record<string, unknown>) => onChange({ ...data, ...partial });

  return (
    <div className="grid gap-4 text-xs">
      <fieldset className="grid gap-2.5 rounded-xl border border-cms-border p-3">
        <legend className="px-1 font-bold text-cms-text">Encabezado y formato de marcas</legend>
        <label className="grid gap-1 font-semibold">
          <span>Título de la sección</span>
          <input
            type="text"
            value={typeof data.heading === "string" ? data.heading : ""}
            placeholder="Marcas que confían en nuestro criterio"
            onChange={(e) => patch({ heading: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5 font-semibold"
          />
        </label>
        <label className="grid gap-1 font-semibold">
          <span>Estilo de presentación</span>
          <select
            value={variant}
            onChange={(e) => onChangeVariant(e.target.value)}
            className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
          >
            <option value="logos">Cuadrícula de logos de clientes</option>
            <option value="press">Menciones en medios / prensa</option>
          </select>
        </label>
      </fieldset>

      <div className="grid gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider text-cms-muted">Marcas / Logos ({items.length})</span>
          <button
            type="button"
            onClick={() => patch({ items: [...items, { name: `Marca ${items.length + 1}`, url: "" }] })}
            className="cms-btn-secondary text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar marca o logo</span>
          </button>
        </div>

        {items.map((item, idx) => (
          <div key={idx} className="grid gap-2 rounded-xl border border-cms-border bg-cms-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-cms-text">#{idx + 1} · {item.name || "Sin nombre"}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => {
                    const next = [...items];
                    [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                    patch({ items: next });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border disabled:opacity-30"
                  title="Subir"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx >= items.length - 1}
                  onClick={() => {
                    const next = [...items];
                    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                    patch({ items: next });
                  }}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border disabled:opacity-30"
                  title="Bajar"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => patch({ items: items.filter((_, i) => i !== idx) })}
                  className="grid h-8 w-8 place-items-center rounded border border-cms-border text-red-700"
                  title="Eliminar marca"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Nombre de la empresa o medio"
                value={item.name ?? ""}
                onChange={(e) => patch({ items: items.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)) })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
              />
              <input
                type="text"
                placeholder="Enlace opcional (/ruta o https://...)"
                value={item.url ?? ""}
                onChange={(e) => patch({ items: items.map((row, i) => (i === idx ? { ...row, url: e.target.value || undefined } : row)) })}
                className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
              />
            </div>

            {canReadMedia && (
              <div className="flex flex-wrap items-center gap-2">
                {item.imageId && (
                  <img
                    src={`/api/admin/media/${encodeURIComponent(item.imageId)}/file`}
                    alt={item.name || "Logo"}
                    className="h-10 w-24 rounded border border-cms-border bg-white object-contain p-1"
                  />
                )}
                <button
                  type="button"
                  onClick={() =>
                    openImagePicker(item.imageId, (sel) => {
                      onItemImageChoice(idx, sel);
                      patch({ items: items.map((row, i) => (i === idx ? { ...row, imageId: sel.mediaId } : row)) });
                    })
                  }
                  className="cms-btn-secondary min-h-touch text-xs"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>{item.imageId ? "Cambiar imagen del logo" : "Elegir o subir logo"}</span>
                </button>
                {item.imageId && (
                  <button
                    type="button"
                    onClick={() => patch({ items: items.map((row, i) => (i === idx ? { ...row, imageId: undefined } : row)) })}
                    className="rounded border border-cms-border px-2.5 py-1.5 text-red-700"
                  >
                    Quitar imagen
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
