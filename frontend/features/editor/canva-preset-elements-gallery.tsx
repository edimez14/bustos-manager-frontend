/*
Por qué te di este código: muestra una galería visual estilo Canva con más de 20 elementos predeterminados (listas, carruseles, tarjetas, botones, formas, textos, iconos y videos) con vista previa real en miniatura antes de insertarlos.
Qué lógica usé: define un catálogo estructurado PRESET_CATALOG con filtro por categoría, una miniatura React visualmente fiel a cada preset y una función constructora que genera el BlockElement completo listo para verse al instante en la sección.
Por qué este enfoque: permite al cliente elegir visualmente cómo se ve un elemento o lista antes de agregarlo a la página y empezar a editarlo sin partir de cero.
Qué hace paso a paso: muestra pestañas de categoría, dibuja tarjetas clicables con la miniatura real de cada elemento y al hacer clic dispara onInsert con el BlockElement recién creado.
*/
"use client";

import { useState, type ReactNode } from "react";
import { Check, GalleryHorizontalEnd, Image as ImageIcon, Play, Sparkles } from "lucide-react";
import { renderAdminIcon } from "./visual-icon-picker";
import { type BlockElement } from "./section-builder-types";

type PresetCategory = "Todos" | "Listas" | "Carruseles" | "Botones" | "Tarjetas" | "Formas" | "Textos y Media";

type ElementPreset = {
  id: string;
  category: Exclude<PresetCategory, "Todos">;
  name: string;
  preview: () => ReactNode;
  build: () => BlockElement;
};

function makeId() {
  return `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const PRESET_CATEGORIES: PresetCategory[] = [
  "Todos",
  "Listas",
  "Carruseles",
  "Botones",
  "Tarjetas",
  "Formas",
  "Textos y Media",
];

const PRESET_CATALOG: ElementPreset[] = [
  // LISTAS
  {
    id: "list-checks",
    category: "Listas",
    name: "Lista con checks",
    preview: () => (
      <div className="grid gap-1 text-[10px] text-cms-text">
        <div className="flex items-center gap-1.5">
          <span className="grid h-4 w-4 place-items-center rounded bg-amber-100 text-cms-action"><Check className="h-2.5 w-2.5" /></span>
          <span>Registro de marca</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="grid h-4 w-4 place-items-center rounded bg-amber-100 text-cms-action"><Check className="h-2.5 w-2.5" /></span>
          <span>Defensa jurídica</span>
        </div>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "list",
      placement: "flow-bottom",
      widthPct: 100,
      zIndex: 10,
      listConfig: {
        style: "checks",
        layout: "vertical",
        gapPx: 12,
        iconSize: 18,
        iconColor: "#690e13",
        iconBg: "#f5ebd8",
        iconShape: "rounded",
        dividers: true,
        items: [
          { id: "i1", text: "Registro de marcas y lemas comerciales", description: "Gestión integral en Colombia y Estados Unidos.", icon: "circle-check" },
          { id: "i2", text: "Estrategia y vigilancia preventiva", description: "Seguimiento constante ante nuevas solicitudes.", icon: "circle-check" },
          { id: "i3", text: "Acompañamiento personalizado", icon: "circle-check" },
        ],
      },
    }),
  },
  {
    id: "list-icons-grid",
    category: "Listas",
    name: "Lista con iconos (2 col)",
    preview: () => (
      <div className="grid grid-cols-2 gap-1.5 text-[9px]">
        <div className="flex items-center gap-1 rounded bg-white p-1 ring-1 ring-cms-border">
          <span className="text-cms-action">{renderAdminIcon("scale", 12)}</span>
          <span className="truncate">Legal</span>
        </div>
        <div className="flex items-center gap-1 rounded bg-white p-1 ring-1 ring-cms-border">
          <span className="text-cms-action">{renderAdminIcon("shield", 12)}</span>
          <span className="truncate">Protección</span>
        </div>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "list",
      placement: "flow-bottom",
      widthPct: 100,
      zIndex: 10,
      listConfig: {
        style: "cards",
        layout: "grid-2",
        gapPx: 16,
        iconSize: 20,
        iconColor: "#690e13",
        iconBg: "#f5ebd8",
        iconShape: "circle",
        itemRadius: 14,
        items: [
          { id: "i1", text: "Propiedad Intelectual", description: "Marcas, patentes y derechos de autor.", icon: "shield" },
          { id: "i2", text: "Asesoría Corporativa", description: "Contratos y cumplimiento internacional.", icon: "scale" },
          { id: "i3", text: "Litigio y Oposiciones", description: "Defensa técnica ante autoridades.", icon: "gavel" },
          { id: "i4", text: "Alcance Binacional", description: "Bogotá y Fort Lauderdale.", icon: "globe" },
        ],
      },
    }),
  },
  {
    id: "list-numbered",
    category: "Listas",
    name: "Lista numerada 01 · 02",
    preview: () => (
      <div className="grid gap-1 text-[10px]">
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-cms-action px-1 text-[9px] font-bold text-white">01</span>
          <span>Diagnóstico inicial</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-cms-action px-1 text-[9px] font-bold text-white">02</span>
          <span>Plan de acción</span>
        </div>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "list",
      placement: "flow-bottom",
      widthPct: 100,
      zIndex: 10,
      listConfig: {
        style: "numbered",
        layout: "vertical",
        gapPx: 14,
        iconSize: 18,
        iconColor: "#690e13",
        iconBg: "#f5ebd8",
        iconShape: "circle",
        dividers: true,
        items: [
          { id: "i1", text: "Cuéntenos su objetivo", description: "Revisamos la naturaleza del proyecto o marca." },
          { id: "i2", text: "Búsqueda y estrategia", description: "Evaluamos riesgos y oportunidades de registro." },
          { id: "i3", text: "Presentación y seguimiento", description: "Acompañamiento completo hasta la concesión." },
        ],
      },
    }),
  },
  {
    id: "list-pills",
    category: "Listas",
    name: "Lista píldoras horizontal",
    preview: () => (
      <div className="flex flex-wrap gap-1 text-[9px] font-semibold text-cms-action">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5">
          {renderAdminIcon("stamp", 10)} Marcas
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5">
          {renderAdminIcon("award", 10)} Patentes
        </span>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "list",
      placement: "flow-bottom",
      widthPct: 100,
      zIndex: 10,
      listConfig: {
        style: "pills",
        layout: "horizontal",
        gapPx: 10,
        iconSize: 16,
        iconColor: "#690e13",
        iconShape: "none",
        items: [
          { id: "i1", text: "Registro de marcas", icon: "stamp", href: "/areas-de-practica" },
          { id: "i2", text: "Derechos de autor", icon: "book-open", href: "/areas-de-practica" },
          { id: "i3", text: "Patentes", icon: "lightbulb", href: "/areas-de-practica" },
          { id: "i4", text: "Secretos empresariales", icon: "lock", href: "/areas-de-practica" },
        ],
      },
    }),
  },
  {
    id: "list-timeline",
    category: "Listas",
    name: "Línea de tiempo",
    preview: () => (
      <div className="grid gap-1 border-l-2 border-amber-500 pl-2 text-[10px]">
        <div className="font-semibold">Etapa 1 · Análisis</div>
        <div className="text-cms-muted">Etapa 2 · Registro</div>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "list",
      placement: "flow-bottom",
      widthPct: 100,
      zIndex: 10,
      listConfig: {
        style: "timeline",
        layout: "vertical",
        gapPx: 16,
        iconSize: 18,
        iconColor: "#690e13",
        iconBg: "#f5ebd8",
        iconShape: "circle",
        items: [
          { id: "i1", text: "Revisión de antecedentes", badge: "Semana 1", description: "Validación jurídica previa.", icon: "search" },
          { id: "i2", text: "Radicación formal", badge: "Semana 2", description: "Presentación ante la entidad.", icon: "file-check" },
          { id: "i3", text: "Certificación", badge: "Cierre", description: "Entrega de título y seguimiento.", icon: "award" },
        ],
      },
    }),
  },

  // CARRUSELES
  {
    id: "carousel-cards",
    category: "Carruseles",
    name: "Carrusel de tarjetas",
    preview: () => (
      <div className="grid grid-cols-2 gap-1.5">
        <div className="rounded bg-white p-1.5 ring-1 ring-cms-border">
          <div className="h-4 rounded bg-cms-action/15" />
          <div className="mt-1 h-1.5 w-3/4 rounded bg-cms-text/30" />
        </div>
        <div className="rounded bg-white p-1.5 ring-1 ring-cms-border">
          <div className="h-4 rounded bg-amber-500/20" />
          <div className="mt-1 h-1.5 w-2/3 rounded bg-cms-text/30" />
        </div>
      </div>
    ),
    build: () => ({
      id: makeId(),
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
        heightPx: 200,
        gapPx: 18,
        borderRadius: 14,
        shadow: "soft",
        slides: [
          { badge: "Destacado", title: "Servicio 1", text: "Puedes agregar imagen, icono y botón.", buttonLabel: "Consultar", buttonHref: "/contacto", icon: "shield" },
          { badge: "Novedad", title: "Servicio 2", text: "Desliza con el mouse o déjalo automático.", buttonLabel: "Explorar", buttonHref: "/areas-de-practica", icon: "scale" },
          { badge: "Estrategia", title: "Servicio 3", text: "Cambia columnas, colores y velocidad.", buttonLabel: "Ver más", buttonHref: "/contacto", icon: "target" },
        ],
      },
    }),
  },
  {
    id: "carousel-images",
    category: "Carruseles",
    name: "Carrusel de imágenes",
    preview: () => (
      <div className="flex h-10 items-center justify-between rounded bg-[#241a15] px-2 text-white">
        <span className="text-[9px]">‹</span>
        <GalleryHorizontalEnd className="h-4 w-4 text-amber-300" />
        <span className="text-[9px]">›</span>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "carousel",
      placement: "flow-bottom",
      widthPct: 100,
      zIndex: 10,
      carousel: {
        style: "images",
        slidesPerView: 1,
        transition: "fade",
        autoplay: true,
        draggable: true,
        loop: true,
        showArrows: true,
        arrowsPosition: "sides",
        showDots: true,
        dotsStyle: "progress",
        heightPx: 340,
        overlayOpacity: 45,
        slides: [
          { title: "Protección estratégica", subtitle: "Sube tus fotografías en Diapositivas", buttonLabel: "Conocer más", buttonHref: "/contacto" },
          { title: "Segunda fotografía", subtitle: "Texto superpuesto opcional", buttonLabel: "Hablar con un abogado", buttonHref: "/contacto" },
        ],
      },
    }),
  },
  {
    id: "carousel-ticker",
    category: "Carruseles",
    name: "Carrusel texto rotativo",
    preview: () => (
      <div className="flex items-center justify-between rounded border border-amber-300 bg-amber-50 px-2 py-2 text-[10px] font-bold text-cms-action">
        <span>Registro de marcas</span>
        <span className="rounded bg-white px-1 py-0.5 text-[8px]">❚❚</span>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "carousel",
      placement: "flow-bottom",
      widthPct: 100,
      zIndex: 10,
      carousel: {
        style: "text-ticker",
        slidesPerView: 1,
        transition: "vertical",
        autoplay: true,
        showArrows: true,
        showPause: true,
        intervalMs: 3800,
        slides: [
          { badge: "Destacado", title: "Registro de marcas en Colombia y EE. UU.", buttonHref: "/areas-de-practica" },
          { badge: "Servicio", title: "Defensa y litigio en propiedad intelectual", buttonHref: "/contacto" },
        ],
      },
    }),
  },
  {
    id: "carousel-marquee",
    category: "Carruseles",
    name: "Cinta continua infinita",
    preview: () => (
      <div className="flex items-center gap-1.5 overflow-hidden rounded bg-white p-1.5 ring-1 ring-cms-border text-[9px] font-semibold">
        <span className="rounded bg-cms-surface-alt px-1.5 py-0.5">A</span>
        <span className="rounded bg-cms-surface-alt px-1.5 py-0.5">B</span>
        <span className="rounded bg-cms-surface-alt px-1.5 py-0.5">C →</span>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "carousel",
      placement: "flow-bottom",
      widthPct: 100,
      zIndex: 10,
      carousel: {
        style: "marquee",
        transition: "marquee",
        slidesPerView: 3,
        autoplay: true,
        pauseOnHover: true,
        intervalMs: 4000,
        gapPx: 16,
        slides: [
          { title: "Propiedad Intelectual", icon: "shield" },
          { title: "Marcas y Patentes", icon: "stamp" },
          { title: "Derechos de Autor", icon: "book-open" },
          { title: "Asesoría Corporativa", icon: "briefcase" },
        ],
      },
    }),
  },

  // BOTONES
  {
    id: "btn-vino",
    category: "Botones",
    name: "Botón vino + icono",
    preview: () => (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#690e13] px-3 py-1.5 text-[10px] font-bold text-white">
        {renderAdminIcon("arrow-up-right", 11)} Hablemos hoy
      </span>
    ),
    build: () => ({
      id: makeId(),
      type: "button",
      placement: "flow-bottom",
      text: "Hablemos de su caso",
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
    }),
  },
  {
    id: "btn-gold",
    category: "Botones",
    name: "Botón dorado WhatsApp",
    preview: () => (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#c99354] px-3 py-1.5 text-[10px] font-bold text-[#201915]">
        {renderAdminIcon("message-circle", 11)} Escribir ahora
      </span>
    ),
    build: () => ({
      id: makeId(),
      type: "button",
      placement: "flow-bottom",
      text: "Agendar asesoría",
      href: "/contacto",
      icon: "message-circle",
      iconPosition: "left",
      bgColor: "#c99354",
      color: "#201915",
      buttonVariant: "solid",
      borderRadius: 999,
      fontSize: 15,
      fontWeight: "700",
      zIndex: 14,
    }),
  },
  {
    id: "btn-outline",
    category: "Botones",
    name: "Botón contorno",
    preview: () => (
      <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#690e13] px-3 py-1 text-[10px] font-bold text-[#690e13]">
        Ver áreas →
      </span>
    ),
    build: () => ({
      id: makeId(),
      type: "button",
      placement: "flow-bottom",
      text: "Explorar servicios",
      href: "/areas-de-practica",
      icon: "arrow-right",
      iconPosition: "right",
      bgColor: "#690e13",
      color: "#690e13",
      buttonVariant: "outline",
      borderRadius: 999,
      fontSize: 15,
      fontWeight: "600",
      zIndex: 14,
    }),
  },

  // TARJETAS
  {
    id: "card-light",
    category: "Tarjetas",
    name: "Tarjeta informativa",
    preview: () => (
      <div className="rounded-lg border border-cms-border bg-white p-2 text-[10px]">
        <div className="flex items-center gap-1 text-cms-action font-bold">
          {renderAdminIcon("award", 12)} Sello
        </div>
        <div className="mt-0.5 text-[9px] text-cms-muted">Título + descripción + botón</div>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "card",
      placement: "flow-bottom",
      widthPct: 48,
      title: "Asesoría personalizada",
      subtitle: "Propiedad Intelectual",
      badge: "Destacado",
      text: "Protege tus activos intangibles con respaldo legal especializado.",
      icon: "award",
      buttonLabel: "Consultar",
      buttonHref: "/contacto",
      bgColor: "#ffffff",
      color: "#201915",
      borderRadius: 14,
      shadow: "soft",
      paddingPx: 22,
      zIndex: 12,
    }),
  },
  {
    id: "badge-trust",
    category: "Tarjetas",
    name: "Etiqueta / Sello",
    preview: () => (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-[#690e13]">
        <Sparkles className="h-3 w-3" /> ATENCIÓN BINACIONAL
      </span>
    ),
    build: () => ({
      id: makeId(),
      type: "badge",
      placement: "flow-top",
      text: "Colombia & EE. UU.",
      icon: "sparkles",
      bgColor: "#f5ebd8",
      color: "#690e13",
      fontSize: 12,
      borderRadius: 999,
      zIndex: 14,
    }),
  },

  // FORMAS
  {
    id: "shape-circle",
    category: "Formas",
    name: "Círculo decorativo",
    preview: () => (
      <div className="flex items-center justify-center py-1">
        <span className="h-9 w-9 rounded-full bg-[#c99354]/45 ring-2 ring-[#c99354]" />
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "shape",
      placement: "free",
      xPct: 68,
      yPct: 12,
      widthPx: 180,
      heightPx: 180,
      shapeKind: "circle",
      bgColor: "#c99354",
      opacity: 35,
      zIndex: 2,
    }),
  },
  {
    id: "shape-ring",
    category: "Formas",
    name: "Marco / Anillo",
    preview: () => (
      <div className="flex items-center justify-center py-1">
        <span className="h-9 w-9 rounded-xl border-2 border-[#690e13]" />
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "shape",
      placement: "free",
      xPct: 60,
      yPct: 15,
      widthPx: 200,
      heightPx: 200,
      shapeKind: "ring",
      borderColor: "#c99354",
      borderWidth: 3,
      borderRadius: 20,
      opacity: 60,
      zIndex: 2,
    }),
  },
  {
    id: "divider-gold",
    category: "Formas",
    name: "Línea separadora",
    preview: () => (
      <div className="flex items-center py-3">
        <span className="h-0.5 w-full rounded bg-[#c99354]" />
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "divider",
      placement: "flow-bottom",
      widthPct: 100,
      dividerThickness: 2,
      color: "#c99354",
      opacity: 80,
      zIndex: 6,
    }),
  },

  // TEXTOS Y MEDIA
  {
    id: "text-title",
    category: "Textos y Media",
    name: "Título libre editable",
    preview: () => (
      <div className="text-left">
        <div className="text-xs font-extrabold text-cms-text">Título grande</div>
        <div className="text-[9px] text-cms-muted">Cualquier fuente y color</div>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "text",
      placement: "flow-bottom",
      widthPct: 100,
      text: "Título o subtítulo personalizado",
      fontSize: 28,
      fontWeight: "700",
      fontFamily: "playfair",
      zIndex: 14,
    }),
  },
  {
    id: "icon-badge",
    category: "Textos y Media",
    name: "Icono con texto",
    preview: () => (
      <div className="flex items-center gap-1.5 text-[10px] font-bold text-cms-action">
        {renderAdminIcon("shield", 16)}
        <span>Respaldo legal</span>
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "icon",
      placement: "flow-top",
      icon: "shield",
      text: "Respaldo jurídico integral",
      color: "#c99354",
      fontSize: 30,
      zIndex: 14,
    }),
  },
  {
    id: "media-image",
    category: "Textos y Media",
    name: "Imagen posicionable",
    preview: () => (
      <div className="flex h-10 items-center justify-center gap-1 rounded border border-dashed border-cms-border-strong bg-cms-surface-alt text-[10px] font-semibold text-cms-muted">
        <ImageIcon className="h-4 w-4 text-cms-action" /> Foto o gráfico
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "image",
      placement: "flow-bottom",
      widthPct: 45,
      heightPx: 240,
      imageFit: "cover",
      borderRadius: 12,
      shadow: "soft",
      zIndex: 12,
    }),
  },
  {
    id: "media-video",
    category: "Textos y Media",
    name: "Video YouTube",
    preview: () => (
      <div className="flex h-10 items-center justify-center gap-1 rounded bg-[#201915] text-[10px] font-semibold text-white">
        <Play className="h-3.5 w-3.5 text-amber-300" /> Video
      </div>
    ),
    build: () => ({
      id: makeId(),
      type: "video",
      placement: "flow-bottom",
      widthPct: 75,
      heightPx: 320,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      borderRadius: 14,
      shadow: "soft",
      zIndex: 10,
    }),
  },
];

// Qué hace: renderiza la galería visual de elementos predeterminados listos para insertar con un clic.
// Para qué: que el usuario pueda explorar visualmente listas, carruseles, tarjetas, botones y formas antes de agregarlos.
// Pasos: filtra PRESET_CATALOG por categoría y dispara onInsert(preset.build()) al hacer clic en una tarjeta.
// Cómo cambiarla: agrega nuevas entradas en PRESET_CATALOG para ampliar los diseños predefinidos.
export function CanvaPresetElementsGallery({
  onInsert,
}: {
  onInsert: (element: BlockElement) => void;
}) {
  const [category, setCategory] = useState<PresetCategory>("Todos");

  const items = category === "Todos"
    ? PRESET_CATALOG
    : PRESET_CATALOG.filter((p) => p.category === category);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1">
        {PRESET_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`min-h-[32px] rounded-full border px-2.5 text-[11px] font-semibold transition ${
              category === cat
                ? "border-cms-action bg-cms-action text-white"
                : "border-cms-border bg-white text-cms-text hover:border-cms-action/60"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {items.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onInsert(preset.build())}
            className="flex flex-col justify-between gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-left transition hover:border-cms-action hover:bg-white hover:shadow-xs"
          >
            <div className="w-full rounded-lg border border-black/5 bg-white/80 p-2">
              {preset.preview()}
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-bold text-cms-text">{preset.name}</span>
              <span className="shrink-0 rounded bg-cms-action/10 px-1.5 py-0.5 text-[10px] font-bold text-cms-action">
                + Usar
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
