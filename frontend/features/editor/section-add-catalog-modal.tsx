/*
Por qué te di este código: muestra un catálogo visual organizado por categorías para insertar cualquier sección nueva en el punto exacto de la página.
Qué lógica usé: agrupa los tipos de bloques permitidos en dos categorías claras ("Diseño y formato libre" vs "Secciones Bustos") respetando los límites maxCount definidos por el esquema del backend.
Por qué este enfoque: evita que el cliente busque entre nombres técnicos crudos y muestra una descripción directa de para qué sirve cada sección antes de insertarla.
Qué hace paso a paso: recibe los tipos disponibles del esquema, filtra los que no pueden duplicarse o alcanzaron su límite, y al hacer clic dispara onSelect con el tipo y variante inicial.
*/
"use client";

import {
  Building2,
  GalleryHorizontalEnd,
  HelpCircle,
  Image as ImageIcon,
  LayoutGrid,
  ListOrdered,
  Mail,
  Megaphone,
  MessageSquareQuote,
  Scale,
  Sparkles,
  Type,
  Users,
  Video,
  X,
} from "lucide-react";
import { type FieldSchema } from "./field-controls";
import { type StudioBlock } from "./section-builder-types";

type SchemaMap = Record<string, { label: string; variants: string[]; position: string; maxCount: number; data: FieldSchema }>;

const SECTION_DESCRIPTIONS: Record<string, { title: string; desc: string; category: "visual" | "bustos"; Icon: typeof Type }> = {
  carousel: {
    title: "Carrusel personalizado",
    desc: "Carrusel de tarjetas, imágenes, texto rotativo, cinta continua o testimonios 100% editable.",
    category: "visual",
    Icon: GalleryHorizontalEnd,
  },
  // código nuevo edizon
  canvas: {
    title: "Lienzo libre (estilo Canva)",
    desc: "Sección en blanco para diseñar libremente con carruseles, imágenes, tarjetas, formas, textos y videos.",
    category: "visual",
    Icon: Sparkles,
  },
  "cards-grid": {
    title: "Tarjetas (Cards)",
    desc: "Cuadrícula de tarjetas con imagen, icono, texto y botón; elige columnas y bordes.",
    category: "visual",
    Icon: LayoutGrid,
  },
  "rich-text": {
    title: "Texto y botones",
    desc: "Bloque de título, párrafos con formato y botones de enlace.",
    category: "visual",
    Icon: Type,
  },
  image: {
    title: "Imagen destacada",
    desc: "Fotografía o gráfico con pie de imagen.",
    category: "visual",
    Icon: ImageIcon,
  },
  cta: {
    title: "Llamado a la acción",
    desc: "Franja o recuadro destacado con título, bajada y botón.",
    category: "visual",
    Icon: Megaphone,
  },
  "contact-form": {
    title: "Formulario de contacto",
    desc: "Formulario con campos configurables y destino de mensajes.",
    category: "visual",
    Icon: Mail,
  },
  areas: {
    title: "Áreas de práctica",
    desc: "Tarjetas vinculadas a las áreas legales publicadas.",
    category: "bustos",
    Icon: Scale,
  },
  team: {
    title: "Equipo",
    desc: "Perfiles publicados de socios y abogados.",
    category: "bustos",
    Icon: Users,
  },
  features: {
    title: "Propuesta / Puntos clave",
    desc: "Lista numerada con imagen lateral.",
    category: "bustos",
    Icon: Sparkles,
  },
  steps: {
    title: "Pasos",
    desc: "Flujo numerado paso a paso o línea de tiempo.",
    category: "bustos",
    Icon: ListOrdered,
  },
  testimonials: {
    title: "Testimonios",
    desc: "Citas de clientes con calificación y retrato.",
    category: "bustos",
    Icon: MessageSquareQuote,
  },
  videos: {
    title: "Videos y entrevistas",
    desc: "Reproductor de videos de YouTube con portada.",
    category: "bustos",
    Icon: Video,
  },
  articles: {
    title: "Artículos del blog",
    desc: "Publicaciones recientes o seleccionadas de AutorIA Blog.",
    category: "bustos",
    Icon: Type,
  },
  faq: {
    title: "Preguntas frecuentes",
    desc: "Acordeón desplegable o lista de preguntas y respuestas.",
    category: "bustos",
    Icon: HelpCircle,
  },
  "brand-grid": {
    title: "Marcas y menciones",
    desc: "Logos de clientes, prensa o membresías.",
    category: "bustos",
    Icon: LayoutGrid,
  },
  contact: {
    title: "Canales de contacto",
    desc: "Enlaces directos a teléfono, correo, WhatsApp y sedes.",
    category: "bustos",
    Icon: Mail,
  },
  offices: {
    title: "Ubicaciones y sedes",
    desc: "Direcciones de oficinas con enlace a mapa.",
    category: "bustos",
    Icon: Building2,
  },
  legal: {
    title: "Nota o política legal",
    desc: "Texto legal extenso para políticas o avisos.",
    category: "bustos",
    Icon: Scale,
  },
};

// Qué hace: renderiza el modal accesible para elegir e insertar una nueva sección en la página.
// Para qué: permitir construir páginas modulares añadiendo carruseles, tarjetas, textos o bloques Bustos donde el usuario quiera.
// Pasos: calcula cuántos bloques existen por tipo, separa en categorías y dispara onSelect al hacer clic en una tarjeta.
// Cómo cambiarla: agrega nuevas entradas en SECTION_DESCRIPTIONS cuando incorpores otros bloques.
export function SectionAddCatalogModal({
  open,
  schema,
  blocks,
  busy,
  onClose,
  onSelect,
}: {
  open: boolean;
  schema: SchemaMap;
  blocks: StudioBlock[];
  busy: boolean;
  onClose: () => void;
  onSelect: (type: string, variant: string) => void;
}) {
  if (!open) return null;

  const available = Object.entries(schema).filter(([type, rule]) => {
    if (rule.position === "first") return false;
    const currentCount = blocks.filter((b) => b.type === type).length;
    return currentCount < rule.maxCount;
  });

  const visual = available.filter(([type]) => (SECTION_DESCRIPTIONS[type]?.category ?? "bustos") === "visual");
  const bustos = available.filter(([type]) => (SECTION_DESCRIPTIONS[type]?.category ?? "bustos") === "bustos");

  const renderCards = (entries: typeof available) => (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {entries.map(([type, rule]) => {
        const meta = SECTION_DESCRIPTIONS[type];
        const Icon = meta?.Icon ?? LayoutGrid;
        return (
          <button
            key={type}
            type="button"
            disabled={busy}
            onClick={() => onSelect(type, rule.variants[0] ?? "default")}
            className="flex min-h-touch items-start gap-3 rounded-xl border border-cms-border bg-cms-surface p-3.5 text-left transition hover:border-cms-action hover:bg-cms-surface-alt disabled:opacity-50"
          >
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cms-surface-alt text-cms-action ring-1 ring-cms-border">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <strong className="block text-sm font-bold text-cms-text">{meta?.title ?? rule.label}</strong>
              <span className="mt-0.5 block text-xs leading-snug text-cms-muted">
                {meta?.desc ?? `Variante inicial: ${rule.variants[0] ?? "estándar"}`}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-section-modal-title"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
          <div>
            <h2 id="add-section-modal-title" className="text-lg font-bold text-cms-text">
              Agregar nueva sección
            </h2>
            <p className="text-xs text-cms-muted">
              Elige el tipo de sección. Luego podrás editar cada texto, imagen, botón, color y posición.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar catálogo de secciones"
            className="grid h-11 w-11 place-items-center rounded-lg text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-5">
          {visual.length > 0 && (
            <div className="grid gap-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cms-action">
                Diseño visual y bloques flexibles
              </h3>
              {renderCards(visual)}
            </div>
          )}

          {bustos.length > 0 && (
            <div className="grid gap-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cms-muted">
                Secciones de contenido Bustos
              </h3>
              {renderCards(bustos)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
