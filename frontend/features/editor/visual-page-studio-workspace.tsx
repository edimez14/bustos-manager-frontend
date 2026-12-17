/*
Por qué te di este código: ofrece un estudio visual en tiempo real para editar páginas y artículos viendo la web real de Bustos Abogados con lápices interactivos, colores y secciones.
Qué lógica usé: conecta la vista previa en vivo dentro de un iframe mediante postMessage con un panel lateral de secciones a la izquierda y un inspector de contenido y diseño a la derecha, manteniendo sincronizada la versión optimista del borrador.
Por qué este enfoque: evita que el usuario llene formularios desconectados y permite hacer clic en cualquier parte de la página para cambiar textos, imágenes, colores, orden, visibilidad o agregar nuevas secciones en el mismo lugar.
Qué hace paso a paso: solicita una concesión temporal de vista previa al cargar y tras guardar, escucha clics del lápiz en la vista previa, aplica cambios en vivo mientras se edita, guarda en NestJS y permite publicar o ajustar SEO sin salir del estudio.
*/
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  History,
  Layers,
  Monitor,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings2,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";
import { ImagePicker, type ImageSelection } from "../../components/media/image-picker";
import { ArchiveContent } from "../content/archive-content";
import { ArticleAuthor, type AuthorChoices } from "../posts/article-author";
import { ArticleSchedule, type ScheduleData } from "../posts/article-schedule";
import { ArticleSlug } from "../posts/article-slug";
import { ArticleTaxonomy, type Term, type TermSelection } from "../posts/article-taxonomy";
import { DuplicateArticle } from "../posts/duplicate-article";
import { EditorialDocument, type PreviewDocument } from "../preview/editorial-document";
import { DraftRoute } from "../publication/draft-route";
import { ArticleRichText } from "../rich-text/article-rich-text";
import { documentImages } from "../rich-text/rich-text-renderer";
import { BasicSeo, type BasicSeoData } from "../seo/basic-seo";
import { ArticleReferences } from "./article-references";
import { cleanFields, ObjectFields, type FieldSchema } from "./field-controls";
import { changedValue, equalDraftValue, rebaseDraftData, retainImageSelection, simultaneousChange } from "./rebase-draft";

export type BlockStyle = {
  background?: string;
  textColor?: string;
  accentColor?: string;
  align?: "left" | "center" | "right";
  spacing?: "compact" | "normal" | "spacious";
};

export type StudioBlock = {
  id: string;
  type: string;
  variant: string;
  version: number;
  visible?: boolean;
  anchor?: string;
  style?: BlockStyle;
  // código nuevo edizon
  edits?: Record<string, string>;
  data: Record<string, unknown>;
};

type MediaUse = {
  location: string;
  altOverride: string | null;
  decorative: boolean;
  media: { id: string; name: string; alt: string | null };
};

export type StudioDraft = {
  title: string;
  lockVersion: number;
  baseRevisionId: string | null;
  blocks: StudioBlock[];
  schema: Record<string, { label: string; variants: string[]; position: string; maxCount: number; data: FieldSchema }>;
  mediaUses: MediaUse[];
};

type Grant = { token: string; revisionId: string; expiresAt: string };

const VARIANT_LABELS: Record<string, string> = {
  split: "Dividido con imagen",
  centered: "Centrado",
  compact: "Compacto",
  prose: "Lectura editorial",
  highlight: "Resaltado",
  inline: "En columna",
  wide: "Ancho completo",
  banner: "Franja destacada",
  panel: "Panel con marco",
  logos: "Logos de clientes",
  press: "Menciones de prensa",
  memberships: "Membresías",
  grid: "Cuadrícula",
  related: "Relacionados",
  cards: "Tarjetas",
  author: "Ficha de autor",
  columns: "Columnas",
  map: "Con mapa",
  numbered: "Numerados",
  timeline: "Línea de tiempo",
  quotes: "Citas destacadas",
  featured: "Destacados",
  archive: "Archivo del blog",
  accordion: "Acordeón desplegable",
  list: "Lista abierta",
  channels: "Canales de contacto",
  site: "Canales del sitio",
  standalone: "Página dedicada",
  "with-map": "Con mapa",
  notice: "Aviso informativo",
};

// código nuevo edizon
const HOME_HIDDEN_GHOST_ANCHORS = new Set([
  "seccion-importada-1",
  "seccion-importada-7",
  "press-title-continuacion",
]);

const HOME_STRUCTURED_ANCHORS: Record<string, { label: string; defaultTitle: string; defaultIntro: string }> = {
  "nota-directorio": {
    label: "Enlace a áreas de práctica",
    defaultTitle: "Ver todas las áreas de práctica",
    defaultIntro: "Texto del enlace hacia el directorio de áreas de práctica.",
  },
  "seccion-importada-4": {
    label: "¿Por qué elegir a Bustos?",
    defaultTitle: "¿Por qué elegir a Bustos Abogados?",
    defaultIntro: "Asesoría en propiedad intelectual con experiencia local y alcance internacional.",
  },
  "seccion-importada-5": {
    label: "Su consulta paso a paso",
    defaultTitle: "Su consulta, paso a paso.",
    defaultIntro: "No necesita tener todas las respuestas. Una primera conversación nos permite conocer el asunto y orientar los siguientes pasos.",
  },
  "seccion-importada-6": {
    label: "Equipo de la firma",
    defaultTitle: "Conozca a quienes están detrás de la firma.",
    defaultIntro: "Socios y equipo mostrados en la portada.",
  },
  "seccion-importada-8": {
    label: "Videos y entrevistas",
    defaultTitle: "Entrevistas y presentación",
    defaultIntro: "Videos de NTN24 y presentación de Bustos Abogados.",
  },
  "recursos-continuacion": {
    label: "Invitación a Preguntas Frecuentes",
    defaultTitle: "¿Tiene una pregunta frecuente?",
    defaultIntro: "Reunimos respuestas claras a dudas comunes sobre marcas, derechos de autor y consultas iniciales.",
  },
};

const HOME_ANCHOR_LABELS: Record<string, string> = {
  "hero-title": "Portada principal",
  "client-logos-title": "Marcas que confían",
  servicios: "Nuestros servicios",
  "nota-directorio": HOME_STRUCTURED_ANCHORS["nota-directorio"].label,
  "seccion-importada-4": HOME_STRUCTURED_ANCHORS["seccion-importada-4"].label,
  "seccion-importada-5": HOME_STRUCTURED_ANCHORS["seccion-importada-5"].label,
  "seccion-importada-6": HOME_STRUCTURED_ANCHORS["seccion-importada-6"].label,
  testimonios: "Testimonios de clientes",
  "seccion-importada-8": HOME_STRUCTURED_ANCHORS["seccion-importada-8"].label,
  "recursos-destacados": "Artículos del blog",
  "recursos-continuacion": HOME_STRUCTURED_ANCHORS["recursos-continuacion"].label,
  "press-title": "Menciones en prensa",
  consulta: "Formulario de contacto",
};

const BLOCK_DESCRIPTIONS: Record<string, string> = {
  "rich-text": "Párrafos, títulos, listas, enlaces, tablas o imágenes.",
  cta: "Invitación destacada con botón de acción.",
  image: "Fotografía o gráfico con pie de foto.",
  "brand-grid": "Logotipos de clientes, prensa o membresías.",
  areas: "Cuadrícula de áreas de práctica publicadas.",
  team: "Tarjetas del equipo de abogados.",
  features: "Puntos clave o propuesta de valor.",
  steps: "Proceso o pasos numerados.",
  testimonials: "Citas y reseñas de clientes.",
  videos: "Videos de YouTube con imagen de portada.",
  articles: "Artículos destacados o archivo del blog.",
  faq: "Preguntas frecuentes en acordeón o lista.",
  contact: "Canales de atención, correo y teléfonos.",
  "contact-form": "Formulario de consulta jurídica.",
  offices: "Direcciones de sedes u oficinas.",
  legal: "Texto o aviso legal informativo.",
};

const COLOR_PRESETS: { name: string; style: BlockStyle | null; swatch: string }[] = [
  { name: "Original", style: null, swatch: "#e2dcd3" },
  { name: "Blanco limpio", style: { background: "#ffffff", textColor: "#202630", accentColor: "#690e13" }, swatch: "#ffffff" },
  { name: "Crema editorial", style: { background: "#f8f5f0", textColor: "#202630", accentColor: "#690e13" }, swatch: "#f8f5f0" },
  { name: "Vino Bustos", style: { background: "#690e13", textColor: "#ffffff", accentColor: "#c99354" }, swatch: "#690e13" },
  { name: "Vino profundo", style: { background: "#470a10", textColor: "#ffffff", accentColor: "#e9c89c" }, swatch: "#470a10" },
  { name: "Azul marino", style: { background: "#171f2d", textColor: "#ffffff", accentColor: "#c99354" }, swatch: "#171f2d" },
];

// Qué hace: devuelve un texto seguro o cadena vacía si el valor no es texto.
// Para qué: evitar errores de lectura en campos opcionales de bloques dinámicos.
// Pasos: verifica el tipo con typeof y retorna el string o vacío.
// Cómo cambiarla: agrega conversión de números si algún bloque requiere mostrar enteros como texto.
function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

// Qué hace: construye los valores iniciales válidos cuando el usuario agrega una nueva sección.
// Para qué: permitir insertar cualquier bloque compatible sin errores de validación por campos obligatorios vacíos.
// Pasos: selecciona un objeto plantilla en español o inglés según el tipo de bloque elegido.
// Cómo cambiarla: edita o agrega entradas si se incorporan nuevos tipos de bloque en registry.v1.json.
function starterDataForType(type: string, locale: string): Record<string, unknown> {
  const en = locale === "en";
  switch (type) {
    case "rich-text":
      return {
        heading: en ? "New section" : "Nueva sección",
        content: en ? "Write the section content here." : "Escribe aquí el contenido de esta sección.",
      };
    case "cta":
      return {
        heading: en ? "Need legal advice?" : "¿Necesitas asesoría legal?",
        intro: en ? "Schedule a consultation with our team." : "Agenda una consulta con nuestro equipo.",
        link: { label: en ? "Contact us" : "Contactar", href: en ? "/en/contacto" : "/contacto" },
      };
    case "brand-grid":
      return {
        heading: en ? "Featured clients" : "Marcas destacadas",
        items: [{ name: en ? "Client example" : "Cliente de ejemplo" }],
      };
    case "areas":
      return { heading: en ? "Practice areas" : "Áreas de práctica" };
    case "team":
      return { heading: en ? "Our team" : "Nuestro equipo" };
    case "features":
      return {
        heading: en ? "Our approach" : "Nuestra propuesta",
        items: [{ title: en ? "Direct guidance" : "Acompañamiento directo", text: en ? "Tailored legal strategy." : "Estrategia jurídica a la medida." }],
      };
    case "steps":
      return {
        heading: en ? "How we work" : "Cómo trabajamos",
        items: [{ title: en ? "Initial review" : "Diagnóstico inicial", text: en ? "We assess your case." : "Analizamos tu caso y definimos ruta." }],
      };
    case "testimonials":
      return {
        heading: en ? "Client testimonials" : "Testimonios",
        items: [{ quote: en ? "Clear and reliable legal advice." : "Asesoría clara y resultados confiables.", author: en ? "Client" : "Cliente de la firma" }],
      };
    case "videos":
      return {
        heading: en ? "Featured videos" : "Videos destacados",
        items: [{ label: en ? "Firm overview" : "Presentación de la firma", href: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }],
      };
    case "articles":
      return { heading: en ? "Resources & articles" : "Recursos y publicaciones" };
    case "faq":
      return {
        heading: en ? "Frequently asked questions" : "Preguntas frecuentes",
        items: [{ question: en ? "How can we start?" : "¿Cómo iniciamos una consulta?", answer: en ? "Send us a message through the contact form." : "Escríbenos desde nuestro formulario de contacto." }],
      };
    case "contact":
      return { heading: en ? "Contact channels" : "Canales de contacto", intro: en ? "Reach out to our team." : "Comunícate con nuestra firma." };
    case "contact-form":
      return { heading: en ? "Request a consultation" : "Solicita una consulta" };
    case "offices":
      return {
        heading: en ? "Our offices" : "Nuestras oficinas",
        items: [{ name: en ? "Main office" : "Sede principal", address: "Bogotá, Colombia" }],
      };
    case "legal":
      return { heading: en ? "Legal notice" : "Nota legal", content: en ? "Legal information subject to review." : "Información jurídica sujeta a revisión." };
    default:
      return {};
  }
}

// Qué hace: filtra los datos del bloque según el esquema para enviar solo campos permitidos al guardar.
// Para qué: evitar rechazos de AJV cuando un bloque cambia de datos o contiene propiedades internas.
// Pasos: limpia los campos definidos en el esquema y conserva el documento Tiptap cuando es texto enriquecido.
// Cómo cambiarla: incluye otras propiedades especiales si algún nuevo bloque usa un editor distinto.
function editableBlockData(type: string, data: Record<string, unknown>, schema: FieldSchema): Record<string, unknown> {
  return {
    ...(cleanFields(data, schema) as Record<string, unknown>),
    ...(type === "rich-text" && data.document ? { document: data.document } : {}),
  };
}

// Qué hace: convierte los usos de imagen del servidor en un mapa de selecciones indexado por ruta del campo.
// Para qué: mostrar las miniaturas y textos alternativos actuales al abrir cualquier bloque en el inspector.
// Pasos: filtra los usos pertenecientes al bloque actual y extrae su modo e identificador de medio.
// Cómo cambiarla: ajusta el prefijo si cambia la convención de ubicación en el backend.
function initialChoices(blockId: string, uses: MediaUse[]) {
  const prefix = `block:${blockId}:`;
  return Object.fromEntries(uses.filter(({ location }) => location.startsWith(prefix)).map((use) => [
    use.location.slice(prefix.length),
    {
      mediaId: use.media.id,
      mode: use.decorative ? "decorative" : use.altOverride ? "text" : "inherit",
      alt: use.altOverride ?? undefined,
    } as ImageSelection,
  ]));
}

// Qué hace: genera una ruta pública sugerida a partir del título, tipo e idioma del borrador.
// Para qué: ofrecer al usuario una URL limpia lista para confirmar al publicar contenido nuevo.
// Pasos: normaliza acentos, convierte a slug y antepone el prefijo de sección e idioma.
// Cómo cambiarla: modifica los prefijos de sección si cambian las rutas públicas de la landing.
function suggestedPath(title: string, kind: string, locale: string) {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-+|-+$/g, "") || "contenido";
  const prefix = locale === "en" ? "/en" : "";
  const section = kind === "PRACTICE_AREA" ? "/areas-de-practica"
    : kind === "PROFILE" ? "/abogados"
    : kind === "FAQ" ? "/preguntas-frecuentes"
    : kind === "ARTICLE" ? "/recursos" : "";
  return `${prefix}${section}/${slug}`;
}

export function VisualPageStudioWorkspace({
  id,
  draft,
  contentKind,
  locale,
  backHref,
  publishedPath,
  pendingPath,
  isPublished,
  canReadMedia,
  canPublish,
  canWrite,
  renderer,
  revisions,
  seo,
  author,
  taxonomy,
  schedule,
  canArchive,
}: {
  id: string;
  draft: StudioDraft;
  contentKind: string;
  locale: string;
  backHref: string;
  publishedPath: string | null;
  pendingPath: string | null;
  isPublished: boolean;
  canReadMedia: boolean;
  canPublish: boolean;
  canWrite: boolean;
  renderer?: string;
  revisions: { id: string; sequence: number; published: boolean }[];
  seo?: BasicSeoData;
  author?: AuthorChoices;
  taxonomy?: { terms: Term[]; selection: TermSelection };
  schedule?: ScheduleData;
  canArchive: boolean;
}) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<StudioBlock[]>(draft.blocks);
  const [version, setVersion] = useState(draft.lockVersion);
  const [baseRevisionId, setBaseRevisionId] = useState(draft.baseRevisionId);
  const [conflict, setConflict] = useState(false);
  const [recovering, setRecovering] = useState(false);

  const defaultBlock = contentKind === "ARTICLE"
    ? (draft.blocks.find((b) => b.type === "rich-text") ?? draft.blocks[0])
    : draft.blocks[0];

  const [selectedId, setSelectedId] = useState<string | undefined>(defaultBlock?.id);
  const [insertType, setInsertType] = useState<string>();
  const [insertAfterId, setInsertAfterId] = useState<string>();
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [inspectorTab, setInspectorTab] = useState<"content" | "style">("content");
  const [showOutline, setShowOutline] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"seo" | "article" | "advanced">(contentKind === "ARTICLE" ? "article" : "seo");

  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [editMode, setEditMode] = useState(true);
  const [previewRevision, setPreviewRevision] = useState("");
  const [previewGrant, setPreviewGrant] = useState<Grant>();
  const [previewReady, setPreviewReady] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [previewLoading, setPreviewLoading] = useState(false);
  const [fallbackDoc, setFallbackDoc] = useState<PreviewDocument>();
  const [fallbackImages, setFallbackImages] = useState<Record<string, string>>({});
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewPending = useRef<AbortController | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const current = blocks.find((b) => b.id === selectedId);
  const currentIndex = blocks.findIndex((b) => b.id === selectedId);
  const activeType = insertType ?? current?.type;

  const [data, setData] = useState<Record<string, unknown>>(defaultBlock?.data ?? {});
  const [variant, setVariant] = useState(defaultBlock?.variant ?? "");
  const [style, setStyle] = useState<BlockStyle | undefined>(defaultBlock?.style);
  // código nuevo edizon
  const [edits, setEdits] = useState<Record<string, string>>(defaultBlock?.edits ?? {});
  const [liveSlots, setLiveSlots] = useState<{ key: string; label: string; text: string }[]>([]);
  const [choices, setChoices] = useState<Record<string, ImageSelection>>(() =>
    canReadMedia && defaultBlock ? initialChoices(defaultBlock.id, draft.mediaUses) : {},
  );
  const [choiceBaseline, setChoiceBaseline] = useState(choices);

  const [imageTarget, setImageTarget] = useState<{ path: string; change: (mediaId: string) => void; trigger: HTMLButtonElement }>();
  const [removeTarget, setRemoveTarget] = useState<{ blockId: string; trigger: HTMLElement | null }>();
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishPathInput, setPublishPathInput] = useState(pendingPath ?? publishedPath ?? suggestedPath(draft.title, contentKind, locale));
  const [publishState, setPublishState] = useState<"saving" | "saved" | "error">();
  const [publishMessage, setPublishMessage] = useState<string>();
  const [livePublishedUrl, setLivePublishedUrl] = useState<string | null>(
    publishedPath && renderer ? `${renderer}${publishedPath}` : null,
  );

  const [feedback, setFeedback] = useState<{
    state: "saving" | "saved" | "error";
    message?: string;
    needsReview?: boolean;
    comparison?: { block: StudioBlock; mediaUses: MediaUse[] };
  }>();

  const dirty = (current !== undefined || insertType !== undefined) && (
    !equalDraftValue(data, current?.data ?? {}) ||
    variant !== (current?.variant ?? variant) ||
    !equalDraftValue(style ?? null, current?.style ?? null) ||
    !equalDraftValue(edits, current?.edits ?? {}) ||
    !equalDraftValue(choices, choiceBaseline)
  );
  const saving = useRef(false);

  // Sync when server props refresh with a newer lockVersion and local form isn't dirty
  useEffect(() => {
    if (draft.lockVersion <= version) return;
    setVersion(draft.lockVersion);
    setBaseRevisionId(draft.baseRevisionId);
    if (!current || insertType || conflict || dirty) return;
    const fresh = draft.blocks.find((b) => b.id === current.id) ?? draft.blocks[0];
    const imgs = fresh && canReadMedia ? initialChoices(fresh.id, draft.mediaUses) : {};
    setBlocks(draft.blocks);
    setSelectedId(fresh?.id);
    setData(fresh?.data ?? {});
    setVariant(fresh?.variant ?? "");
    setStyle(fresh?.style);
    setEdits(fresh?.edits ?? {});
    setChoices(imgs);
    setChoiceBaseline(imgs);
  }, [draft, version, current, insertType, conflict, dirty, canReadMedia]);

  // Post live patches to the preview iframe on every edit
  useEffect(() => {
    if (!renderer || !previewReady || !current || insertType) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({
      type: "cms:live-patch",
      blockId: current.id,
      heading: str(data.heading),
      eyebrow: str(data.eyebrow),
      intro: str(data.intro) || str(data.content),
      visible: current.visible !== false,
      style: style && Object.keys(style).length ? style : null,
    }, renderer);
  }, [renderer, previewReady, current, insertType, data, style]);

  // Post editMode toggle to iframe
  useEffect(() => {
    if (!renderer || !previewReady) return;
    iframeRef.current?.contentWindow?.postMessage({ type: "cms:toggle-edit-mode", enabled: editMode }, renderer);
  }, [renderer, previewReady, editMode]);

  // Highlight selected block in iframe
  useEffect(() => {
    if (!renderer || !previewReady || !selectedId) return;
    iframeRef.current?.contentWindow?.postMessage({ type: "cms:highlight-block", blockId: selectedId }, renderer);
  }, [renderer, previewReady, selectedId]);

  const loadPreview = useCallback(async (revOverride?: string) => {
    previewPending.current?.abort();
    clearTimeout(refreshTimer.current);
    const controller = new AbortController();
    previewPending.current = controller;
    setPreviewLoading(true);
    setPreviewError(undefined);
    const targetRev = revOverride ?? previewRevision;
    const origin = renderer ?? window.location.origin;

    try {
      const params = new URLSearchParams({
        revisionId: targetRev || id,
        source: targetRev ? "revision" : "draft",
      });
      if (renderer) params.set("origin", renderer);
      const issued = await fetch(`/api/admin/v1/preview?${params}`, { method: "POST", signal: controller.signal });
      if (!issued.ok) {
        const err = await issued.json().catch(() => null);
        throw new Error(typeof err?.message === "string" ? err.message : "No se pudo abrir la vista previa.");
      }
      const grant = await issued.json() as Grant;
      if (controller.signal.aborted) return;

      const remaining = Date.parse(grant.expiresAt) - Date.now();
      if (Number.isFinite(remaining) && remaining > 30_000) {
        refreshTimer.current = setTimeout(() => {
          void loadPreview(targetRev);
        }, remaining - 20_000);
      }

      if (renderer) {
        setPreviewReady(false);
        setPreviewGrant(grant);
        setPreviewLoading(false);
        return;
      }

      const headers = { Authorization: `Bearer ${grant.token}`, "X-Bustos-Preview-Origin": origin };
      const docRes = await fetch("/api/v1/preview/document", { cache: "no-store", headers, signal: controller.signal });
      if (!docRes.ok) throw new Error("No se pudo cargar el documento de vista previa.");
      const editorial = await docRes.json() as PreviewDocument;
      if (controller.signal.aborted) return;
      setFallbackDoc(editorial);
      setPreviewLoading(false);
      const assets = [...new Set(Object.values(editorial.metadata.media ?? {}).map((a) => a.id))];
      await Promise.all(assets.map(async (assetId) => {
        try {
          const res = await fetch(`/api/v1/preview/media/${encodeURIComponent(assetId)}`, { cache: "no-store", headers, signal: controller.signal });
          if (!res.ok) return;
          const blob = await res.blob();
          if (controller.signal.aborted) return;
          setFallbackImages((prev) => ({ ...prev, [assetId]: URL.createObjectURL(blob) }));
        } catch {
          // Optional asset failure does not block document preview
        }
      }));
    } catch (err) {
      if (controller.signal.aborted) return;
      setPreviewLoading(false);
      setPreviewError(err instanceof Error ? err.message : "No se pudo cargar la vista previa.");
    }
  }, [id, previewRevision, renderer]);

  useEffect(() => {
    void loadPreview();
    return () => {
      previewPending.current?.abort();
      clearTimeout(refreshTimer.current);
    };
  }, [loadPreview]);

  // Submit hidden POST form into iframe when a new previewGrant arrives
  useEffect(() => {
    if (!renderer || !previewGrant || !iframeRef.current) return;
    const form = window.document.createElement("form");
    form.method = "POST";
    form.action = `${renderer}/preview/session`;
    form.target = iframeRef.current.name;
    for (const [name, value] of Object.entries({ token: previewGrant.token, snapshot: previewGrant.revisionId })) {
      const input = window.document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    }
    window.document.body.append(form);
    try {
      form.submit();
    } finally {
      form.remove();
      setPreviewGrant(undefined);
    }
  }, [previewGrant, renderer]);

  const selectBlock = useCallback((block: StudioBlock) => {
    if (saving.current) return;
    setInsertType(undefined);
    setInsertAfterId(undefined);
    setSelectedId(block.id);
    setData(block.data);
    setVariant(block.variant);
    setStyle(block.style);
    // código nuevo edizon
    setEdits(block.edits ?? {});
    setLiveSlots([]);
    const imgs = canReadMedia ? initialChoices(block.id, draft.mediaUses) : {};
    setChoices(imgs);
    setChoiceBaseline(imgs);
    setConflict(false);
    setFeedback(undefined);
    setInspectorOpen(true);
  }, [canReadMedia, draft.mediaUses]);

  const changeStructure = useCallback(async (
    blockId: string,
    operation: string,
    payload: Record<string, unknown>,
    successMsg: string,
  ) => {
    if (feedback?.state === "saving") return;
    setFeedback({ state: "saving" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(blockId)}/${operation}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, lockVersion: version }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(result?.blocks)) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo actualizar el bloque.");
      }
      const ordered = result.blocks as StudioBlock[];
      setBlocks(ordered);
      setVersion(result.lockVersion);
      const stillPresent = ordered.find((b) => b.id === selectedId);
      if (!stillPresent && ordered.length) {
        selectBlock(ordered[Math.min(Math.max(0, currentIndex), ordered.length - 1)]);
      } else if (stillPresent) {
        setData(stillPresent.data);
        setVariant(stillPresent.variant);
        setStyle(stillPresent.style);
        setEdits(stillPresent.edits ?? {});
      }
      setFeedback({ state: "saved", message: successMsg });
      void loadPreview();
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo guardar el cambio." });
    }
  }, [feedback?.state, id, version, selectedId, currentIndex, selectBlock, loadPreview, router]);

  const duplicateBlock = useCallback(async (blockId: string) => {
    if (feedback?.state === "saving") return;
    setFeedback({ state: "saving" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(blockId)}/duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lockVersion: version }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.block) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo duplicar la sección.");
      }
      setBlocks(result.blocks);
      setVersion(result.lockVersion);
      selectBlock(result.block as StudioBlock);
      setFeedback({ state: "saved", message: "Sección duplicada." });
      void loadPreview();
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo duplicar la sección." });
    }
  }, [feedback?.state, id, version, selectBlock, loadPreview, router]);

  const addSection = useCallback(async (type: string, afterBlockId?: string) => {
    const def = draft.schema[type];
    if (!def) return;
    setShowAddModal(false);

    if (type === "image") {
      setSelectedId(undefined);
      setInsertType(type);
      setInsertAfterId(afterBlockId);
      setData({});
      setVariant(def.variants[0]);
      setStyle(undefined);
      setChoices({});
      setChoiceBaseline({});
      setInspectorTab("content");
      setInspectorOpen(true);
      setFeedback({ state: "saved", message: "Elige una imagen para insertar esta sección." });
      return;
    }

    const starter = starterDataForType(type, locale);
    const defaultVariant = def.variants[0];
    setFeedback({ state: "saving", message: "Agregando sección…" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/blocks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          variant: defaultVariant,
          data: starter,
          lockVersion: version,
          baseRevisionId,
          ...(afterBlockId ? { insertAfterBlockId: afterBlockId } : {}),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.block) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo agregar la sección.");
      }
      const nextBlocks = Array.isArray(result.blocks) ? (result.blocks as StudioBlock[]) : [...blocks, result.block as StudioBlock];
      setBlocks(nextBlocks);
      setVersion(result.lockVersion);
      setInsertType(undefined);
      setInsertAfterId(undefined);
      setSelectedId(result.block.id);
      setData(result.block.data);
      setVariant(result.block.variant);
      setStyle(result.block.style);
      setChoices({});
      setChoiceBaseline({});
      setInspectorTab("content");
      setInspectorOpen(true);
      setFeedback({ state: "saved", message: "Sección añadida. Ya puedes editarla." });
      void loadPreview();
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo agregar la sección." });
    }
  }, [draft.schema, locale, id, version, baseRevisionId, blocks, loadPreview, router]);

  // Listen for messages coming from the preview iframe
  useEffect(() => {
    if (!renderer) return;
    function onMessage(event: MessageEvent) {
      if (event.origin !== renderer) return;
      const msg = event.data as {
        type?: string;
        blockId?: string;
        action?: string;
        key?: string;
        value?: string;
        items?: { key: string; label: string; text: string }[];
      } | null;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "cms:preview-ready") {
        setPreviewReady(true);
        iframeRef.current?.contentWindow?.postMessage({ type: "cms:toggle-edit-mode", enabled: editMode }, renderer!);
        if (selectedId) {
          iframeRef.current?.contentWindow?.postMessage({ type: "cms:highlight-block", blockId: selectedId }, renderer!);
        }
        return;
      }

      // código nuevo edizon
      if (msg.type === "cms:block-texts" && msg.blockId === selectedId && Array.isArray(msg.items)) {
        setLiveSlots(msg.items);
        return;
      }

      if (msg.type === "cms:inline-slot-edit" && msg.blockId === selectedId && msg.key && typeof msg.value === "string") {
        const key = msg.key;
        const val = msg.value;
        setEdits((previous) => ({ ...previous, [key]: val }));
        return;
      }

      if (msg.type === "cms:select-block" && msg.blockId) {
        const found = blocks.find((b) => b.id === msg.blockId);
        if (found) selectBlock(found);
        return;
      }

      if (msg.type === "cms:block-action" && msg.blockId && msg.action) {
        const targetId = msg.blockId;
        if (msg.action === "insert-after") {
          setInsertAfterId(targetId);
          setShowAddModal(true);
        } else if (msg.action === "up") {
          void changeStructure(targetId, "order", { direction: "up" }, "Sección movida arriba.");
        } else if (msg.action === "down") {
          void changeStructure(targetId, "order", { direction: "down" }, "Sección movida abajo.");
        } else if (msg.action === "duplicate") {
          void duplicateBlock(targetId);
        } else if (msg.action === "remove") {
          setRemoveTarget({ blockId: targetId, trigger: iframeRef.current });
        }
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [renderer, blocks, selectedId, editMode, selectBlock, changeStructure, duplicateBlock]);

  const saveBlock = useCallback(async (event?: FormEvent<HTMLFormElement>, automatic = false) => {
    event?.preventDefault();
    if (!activeType || conflict || saving.current || feedback?.state === "saving") return;
    const def = draft.schema[activeType];
    if (!def) return;
    saving.current = true;
    setFeedback({ state: "saving", message: automatic ? "Guardando automáticamente…" : "Guardando cambios…" });

    try {
      const base = `/api/admin/drafts/${id}/blocks`;
      const payloadStyle = style && Object.keys(style).length ? style : null;
      const response = await fetch(current ? `${base}/${encodeURIComponent(current.id)}` : base, {
        method: current ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: editableBlockData(activeType, data, def.data),
          variant,
          style: payloadStyle,
          // código nuevo edizon
          edits: Object.keys(edits).length ? edits : null,
          lockVersion: version,
          baseRevisionId,
          ...(insertType && { type: insertType }),
          ...(insertAfterId && !current && { insertAfterBlockId: insertAfterId }),
          imageChoices: Object.entries(choices).map(([path, selection]) => ({
            path, id: selection.mediaId, mode: selection.mode, alt: selection.alt,
          })),
        }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 409) {
        setConflict(true);
        setFeedback({ state: "error", message: "Alguien más guardó cambios. Tu edición sigue aquí." });
        return;
      }
      if (!response.ok || !result?.block) {
        throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo guardar el bloque.");
      }
      const savedBlock = result.block as StudioBlock;
      setBlocks((prev) => current
        ? prev.map((b) => (b.id === current.id ? savedBlock : b))
        : Array.isArray(result.blocks) ? (result.blocks as StudioBlock[]) : [...prev, savedBlock]);
      setSelectedId(savedBlock.id);
      setInsertType(undefined);
      setInsertAfterId(undefined);
      setData(savedBlock.data);
      setVariant(savedBlock.variant);
      setStyle(savedBlock.style);
      setEdits(savedBlock.edits ?? {});
      setVersion(result.lockVersion);
      setChoiceBaseline(choices);
      setFeedback({ state: "saved", message: automatic ? "Guardado automático listo." : "Cambios guardados en el borrador." });
      void loadPreview();
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo guardar el bloque." });
    } finally {
      saving.current = false;
    }
  }, [activeType, conflict, feedback?.state, draft.schema, id, style, edits, current, data, variant, version, baseRevisionId, insertType, insertAfterId, choices, loadPreview, router]);

  const autoSave = useEffectEvent(() => { void saveBlock(undefined, true); });
  useEffect(() => {
    if (contentKind !== "ARTICLE" || !current || !dirty || conflict || imageTarget || feedback?.state === "saving") return;
    if (feedback?.state === "error" || feedback?.needsReview) return;
    const timeout = window.setTimeout(autoSave, 1200);
    return () => window.clearTimeout(timeout);
  }, [contentKind, current, data, variant, style, edits, choices, dirty, conflict, imageTarget, feedback?.state, feedback?.needsReview]);

  async function recoverConflict(preserve: boolean) {
    if (recovering) return;
    setRecovering(true);
    try {
      const response = await fetch(`/api/admin/drafts/${id}/editor`, { cache: "no-store" });
      if (!response.ok) throw new Error("No se pudo cargar la versión más reciente.");
      const latest = await response.json() as StudioDraft;
      const freshest = latest.blocks.find((b) => b.id === current?.id);
      let comparison: { block: StudioBlock; mediaUses: MediaUse[] } | undefined;

      if (preserve && freshest && current && activeType) {
        const def = draft.schema[activeType];
        const local = editableBlockData(current.type, data, def.data);
        const fields = new Set([...Object.keys(current.data), ...Object.keys(local), ...Object.keys(freshest.data)]);
        if ([...fields].some((k) => simultaneousChange(current.data[k], local[k], freshest.data[k])) ||
          simultaneousChange(current.variant, variant, freshest.variant)) {
          comparison = { block: freshest, mediaUses: latest.mediaUses };
        }
        const merged = structuredClone(rebaseDraftData(current.data, local, freshest.data));
        const freshChoices = canReadMedia ? initialChoices(freshest.id, latest.mediaUses) : {};
        const rebasedChoices = { ...freshChoices };
        for (const [path, choice] of Object.entries(choices)) {
          if (!equalDraftValue(choiceBaseline[path], choice)) {
            if (!retainImageSelection(merged, path, choice.mediaId)) {
              throw new Error("La ubicación de una imagen cambió. Tus cambios siguen en el formulario.");
            }
            rebasedChoices[path] = choice;
          }
        }
        setData(merged);
        setVariant(changedValue(current.variant, variant, freshest.variant));
        setStyle(freshest.style);
        setChoices(rebasedChoices);
        setChoiceBaseline(freshChoices);
      } else if (!preserve) {
        const target = freshest ?? latest.blocks[0];
        setSelectedId(target?.id);
        setInsertType(undefined);
        setData(target?.data ?? {});
        setVariant(target?.variant ?? "");
        setStyle(target?.style);
        setEdits(target?.edits ?? {});
        const next = target && canReadMedia ? initialChoices(target.id, latest.mediaUses) : {};
        setChoices(next);
        setChoiceBaseline(next);
      }
      setBlocks(latest.blocks);
      setVersion(latest.lockVersion);
      setBaseRevisionId(latest.baseRevisionId);
      setConflict(false);
      setFeedback({
        state: "saved",
        needsReview: preserve,
        comparison,
        message: preserve ? "Revisa y pulsa Guardar bloque para confirmar." : "Versión más reciente cargada.",
      });
    } catch (err) {
      setFeedback({ state: "error", message: err instanceof Error ? err.message : "No se pudo recuperar el borrador." });
    } finally {
      setRecovering(false);
    }
  }

  async function handlePublish() {
    setPublishState("saving");
    setPublishMessage(undefined);
    try {
      const targetPath = publishedPath ?? publishPathInput;
      const response = await fetch(`/api/admin/drafts/${id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: targetPath,
          confirm: true,
          lockVersion: version,
          baseRevisionId,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 409) router.refresh();
        throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo publicar.");
      }
      setPublishOpen(false);
      setPublishState("saved");
      setPublishMessage(`¡Publicado! Revisión ${result.sequence} activa en ${result.path}`);
      if (renderer) setLivePublishedUrl(`${renderer}${result.path}`);
      router.refresh();
    } catch (err) {
      setPublishState("error");
      setPublishMessage(err instanceof Error ? err.message : "No se pudo publicar el borrador.");
    }
  }

  const definition = activeType ? draft.schema[activeType] : undefined;
  const addable = Object.entries(draft.schema).filter(
    ([type, rule]) => rule.position === "body" && blocks.filter((b) => b.type === type).length < rule.maxCount,
  );
  const pageTitle = str(blocks.find((b) => b.type === "hero")?.data.heading) || draft.title || "Borrador sin título";
  const effectivePath = pendingPath ?? publishedPath ?? publishPathInput;
  // código nuevo edizon
  const isHomePage =
    contentKind === "PAGE" &&
    (publishedPath === "/" || publishedPath === "/en" || pendingPath === "/" || pendingPath === "/en");
  const visibleOutlineBlocks = isHomePage
    ? blocks.filter((b) => !HOME_HIDDEN_GHOST_ANCHORS.has(b.anchor ?? ""))
    : blocks;
  const structuredHomeMeta =
    isHomePage && !insertType && current?.anchor ? HOME_STRUCTURED_ANCHORS[current.anchor] : undefined;
  const activeSectionTitle =
    (isHomePage && !insertType && current?.anchor ? HOME_ANCHOR_LABELS[current.anchor] : undefined) ??
    definition?.label;

  return (
    // código nuevo edizon
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-clip bg-cms-background">
      {/* Top Studio Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-cms-border bg-cms-surface px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href={backHref} className="cms-btn-secondary min-h-9 px-2.5 text-xs">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{contentKind === "ARTICLE" ? "Artículos" : "Páginas"}</span>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-bold text-cms-text">{pageTitle}</h1>
              <span className="hidden rounded bg-cms-surface-alt px-1.5 py-0.5 text-[10px] font-bold uppercase text-cms-muted ring-1 ring-cms-border sm:inline">
                {locale}
              </span>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-cms-muted">
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${dirty ? "bg-amber-500" : "bg-emerald-500"}`} />
              <span>{dirty ? "Cambios sin guardar en el bloque" : "Borrador al día"}</span>
            </p>
          </div>
        </div>

        {/* Center Viewport & Edit Mode Controls */}
        <div className="hidden items-center gap-2 md:flex">
          <div className="flex items-center rounded-lg bg-cms-surface-alt p-0.5 ring-1 ring-cms-border" role="group" aria-label="Tamaño de pantalla">
            {([
              { key: "desktop", label: "Escritorio", Icon: Monitor },
              { key: "tablet", label: "Tablet", Icon: Tablet },
              { key: "mobile", label: "Móvil", Icon: Smartphone },
            ] as const).map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                title={label}
                aria-pressed={viewport === key}
                onClick={() => setViewport(key)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition ${
                  viewport === key ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={editMode}
            onClick={() => setEditMode((prev) => !prev)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
              editMode
                ? "border-cms-gold bg-amber-50 text-amber-950"
                : "border-cms-border bg-cms-surface text-cms-muted hover:text-cms-text"
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{editMode ? "Edición con lápiz activa" : "Vista previa limpia"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowOutline((prev) => !prev)}
            title="Mostrar u ocultar panel de secciones"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
              showOutline ? "border-cms-action/30 bg-cms-action/5 text-cms-action" : "border-cms-border bg-cms-surface text-cms-muted"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Secciones</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {livePublishedUrl && (
            <a
              href={livePublishedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cms-btn-secondary hidden min-h-9 px-2.5 text-xs sm:inline-flex"
            >
              <span>Ver público</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setShowSettingsDrawer(true)}
            className="cms-btn-secondary min-h-9 px-2.5 text-xs"
          >
            <Settings2 className="h-4 w-4" />
            <span className="hidden sm:inline">Ajustes</span>
          </button>
          {canWrite && (
            <button
              type="button"
              disabled={!dirty || feedback?.state === "saving" || conflict}
              onClick={() => void saveBlock()}
              className={`min-h-9 inline-flex items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                dirty
                  ? "border-cms-action bg-amber-50 text-cms-action hover:bg-amber-100"
                  : "border-cms-border bg-cms-surface text-cms-muted opacity-70"
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              <span>Guardar</span>
            </button>
          )}
          {canPublish && (
            <button
              type="button"
              disabled={publishState === "saving"}
              onClick={() => {
                setPublishState(undefined);
                setPublishMessage(undefined);
                setPublishOpen(true);
              }}
              className="cms-btn-primary min-h-9 px-3.5 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Publicar</span>
            </button>
          )}
        </div>
      </header>

      {/* Publish Notification Strip */}
      {publishMessage && !publishOpen && (
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs font-medium ${
          publishState === "error"
            ? "border-red-200 bg-red-50 text-cms-error"
            : "border-emerald-200 bg-emerald-50 text-emerald-900"
        }`}>
          <span>{publishMessage}</span>
          <div className="flex items-center gap-3">
            {livePublishedUrl && publishState === "saved" && (
              <a href={livePublishedUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold underline">
                Abrir página publicada <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button type="button" onClick={() => setPublishMessage(undefined)} className="underline">Cerrar</button>
          </div>
        </div>
      )}

      {/* Main 3-Pane Studio Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sections Rail */}
        {showOutline && (
          <aside className="flex w-64 shrink-0 flex-col border-r border-cms-border bg-cms-surface max-md:hidden">
            <div className="flex items-center justify-between border-b border-cms-border px-3.5 py-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-cms-muted">
                Secciones ({visibleOutlineBlocks.length})
              </span>
              <button
                type="button"
                onClick={() => void loadPreview()}
                title="Recargar vista previa"
                className="grid h-7 w-7 place-items-center rounded-md text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${previewLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
            <ul className="flex-1 space-y-1 overflow-y-auto p-2.5">
              {visibleOutlineBlocks.map((block, index) => {
                const isSelected = block.id === selectedId && !insertType;
                const label =
                  (isHomePage && block.anchor ? HOME_ANCHOR_LABELS[block.anchor] : undefined) ??
                  draft.schema[block.type]?.label ??
                  block.type;
                const previewHeading = str(block.data.heading) || str(block.data.title) || str(block.data.caption);
                const realIndex = blocks.findIndex((b) => b.id === block.id);
                return (
                  <li key={block.id}>
                    <div
                      className={`group flex items-center gap-1 rounded-lg border p-2 transition ${
                        isSelected
                          ? "border-cms-action bg-cms-action/5 ring-1 ring-cms-action/20"
                          : "border-transparent hover:border-cms-border hover:bg-cms-surface-alt"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectBlock(block)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className={`truncate text-xs font-semibold ${isSelected ? "text-cms-action" : "text-cms-text"}`}>
                            {label}
                          </span>
                          {block.visible === false && (
                            <span className="rounded bg-neutral-200 px-1 text-[10px] font-medium text-neutral-700">Oculta</span>
                          )}
                        </div>
                        {previewHeading && (
                          <p className="truncate text-[11px] text-cms-muted">{previewHeading}</p>
                        )}
                      </button>
                      {realIndex > 0 && canWrite && (
                        <div className="flex shrink-0 items-center opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                          <button
                            type="button"
                            title="Subir"
                            disabled={index === 1}
                            onClick={() => void changeStructure(block.id, "order", { direction: "up" }, "Sección subida.")}
                            className="grid h-6 w-6 place-items-center rounded text-cms-muted hover:bg-cms-surface hover:text-cms-text disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Bajar"
                            disabled={index >= visibleOutlineBlocks.length - 1}
                            onClick={() => void changeStructure(block.id, "order", { direction: "down" }, "Sección bajada.")}
                            className="grid h-6 w-6 place-items-center rounded text-cms-muted hover:bg-cms-surface hover:text-cms-text disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {canWrite && addable.length > 0 && (
              <div className="border-t border-cms-border p-3">
                <button
                  type="button"
                  onClick={() => {
                    setInsertAfterId(undefined);
                    setShowAddModal(true);
                  }}
                  className="cms-btn-primary w-full text-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>Agregar sección</span>
                </button>
              </div>
            )}
          </aside>
        )}

        {/* Center Live Preview Canvas */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[#EAE5DC]">
          {/* Mobile quick bar + revision selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cms-border bg-cms-surface-alt px-3 py-1.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-medium text-cms-muted">Vista previa:</span>
              {revisions.length > 0 ? (
                <select
                  aria-label="Versión en vista previa"
                  value={previewRevision}
                  onChange={(e) => {
                    setPreviewRevision(e.target.value);
                    void loadPreview(e.target.value);
                  }}
                  className="rounded border border-cms-border bg-cms-surface px-2 py-1 text-xs font-medium text-cms-text"
                >
                  <option value="">Borrador actual (en edición)</option>
                  {revisions.map((rev) => (
                    <option key={rev.id} value={rev.id}>
                      Revisión {rev.sequence}{rev.published ? " · Publicada" : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-semibold text-cms-text">Borrador actual</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-cms-muted sm:inline">
                Haz clic en cualquier sección o en el botón <strong className="text-cms-action">Editar</strong> para modificarla
              </span>
              {!inspectorOpen && (
                <button
                  type="button"
                  onClick={() => setInspectorOpen(true)}
                  className="cms-btn-secondary min-h-7 px-2.5 text-xs"
                >
                  <Pencil className="h-3 w-3" />
                  <span>Abrir panel de edición</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectorOpen((prev) => !prev)}
                className="cms-btn-secondary min-h-7 px-2 text-xs md:hidden"
              >
                <Pencil className="h-3 w-3" />
                <span>{inspectorOpen ? "Ver página" : "Editar bloque"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-1 items-start justify-center overflow-auto p-2 sm:p-5">
            {previewError ? (
              <div className="cms-card m-auto max-w-md p-6 text-center">
                <p className="text-sm font-semibold text-cms-error">{previewError}</p>
                <button type="button" onClick={() => void loadPreview()} className="cms-btn-secondary mt-4">
                  <RefreshCw className="h-4 w-4" />
                  <span>Reintentar vista previa</span>
                </button>
              </div>
            ) : renderer ? (
              <div
                className={`h-full overflow-hidden bg-white transition-all duration-200 ${
                  viewport === "desktop"
                    ? "w-full rounded-lg border border-cms-border shadow-md"
                    : viewport === "tablet"
                      ? "w-[768px] max-w-full rounded-xl border border-cms-border-strong shadow-xl"
                      : "w-[390px] max-w-full rounded-2xl border-4 border-neutral-800 shadow-2xl"
                }`}
              >
                {/* código nuevo edizon */}
                <iframe
                  ref={iframeRef}
                  name={`vista-previa-${id}`}
                  title="Vista previa interactiva de la página"
                  className="h-full w-full border-0"
                  sandbox="allow-same-origin allow-scripts"
                  referrerPolicy="strict-origin"
                />
              </div>
            ) : fallbackDoc ? (
              <div className={`w-full rounded-lg border border-cms-border bg-white p-4 shadow-md ${viewport === "mobile" ? "max-w-[390px]" : "max-w-4xl"}`}>
                <EditorialDocument
                  document={fallbackDoc}
                  images={fallbackImages}
                  selectedId={selectedId}
                  onSelectBlock={(blockId) => {
                    const found = blocks.find((b) => b.id === blockId);
                    if (found) selectBlock(found);
                  }}
                />
              </div>
            ) : (
              <div className="m-auto flex items-center gap-2 rounded-lg bg-cms-surface px-4 py-3 text-sm text-cms-muted shadow">
                <RefreshCw className="h-4 w-4 animate-spin text-cms-action" />
                <span>Cargando vista previa real del sitio…</span>
              </div>
            )}
          </div>
        </main>

        {/* Right Block Inspector */}
        {inspectorOpen && activeType && definition && (
          <aside className="flex w-full shrink-0 flex-col border-l border-cms-border bg-cms-surface md:w-[390px]">
            <div className="flex items-center justify-between border-b border-cms-border px-4 py-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cms-action">
                  {insertType ? "Nueva sección" : "Editando sección"}
                </p>
                <h2 className="truncate text-sm font-bold text-cms-text">{activeSectionTitle}</h2>
              </div>
              <div className="flex items-center gap-1">
                {current && currentIndex > 0 && canWrite && (
                  <>
                    <button
                      type="button"
                      title={current.visible === false ? "Mostrar sección" : "Ocultar sección"}
                      onClick={() => void changeStructure(current.id, "visibility", { visible: current.visible === false }, current.visible === false ? "Sección visible." : "Sección oculta.")}
                      className="grid h-8 w-8 place-items-center rounded-md text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
                    >
                      {current.visible === false ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    {addable.some(([t]) => t === current.type) && (
                      <button
                        type="button"
                        title="Duplicar sección"
                        onClick={() => void duplicateBlock(current.id)}
                        className="grid h-8 w-8 place-items-center rounded-md text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Quitar sección"
                      onClick={(e) => setRemoveTarget({ blockId: current.id, trigger: e.currentTarget })}
                      className="grid h-8 w-8 place-items-center rounded-md text-cms-error hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  title="Cerrar panel"
                  aria-label="Cerrar panel de edición"
                  onClick={() => setInspectorOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-md text-cms-muted hover:bg-cms-surface-alt"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Inspector Tabs */}
            <div className="flex border-b border-cms-border bg-cms-surface-alt px-3 pt-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === "content"}
                onClick={() => setInspectorTab("content")}
                className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
                  inspectorTab === "content"
                    ? "border-cms-action text-cms-action"
                    : "border-transparent text-cms-muted hover:text-cms-text"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Contenido</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === "style"}
                onClick={() => setInspectorTab("style")}
                className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
                  inspectorTab === "style"
                    ? "border-cms-action text-cms-action"
                    : "border-transparent text-cms-muted hover:text-cms-text"
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Color y Diseño</span>
              </button>
            </div>

            <form method="post" onSubmit={(e) => void saveBlock(e)} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {inspectorTab === "content" ? (
                  <>
                    {structuredHomeMeta ? (
                      // código nuevo edizon
                      <div className="space-y-4">
                        <p className="rounded-lg border border-cms-border bg-cms-surface-alt px-3 py-2 text-xs text-cms-muted">
                          Esta sección conserva su diseño visual original en la portada. Edita aquí sus textos y botones principales:
                        </p>
                        <label className="grid gap-1.5 text-xs font-semibold text-cms-text">
                          Título de la sección
                          <input
                            type="text"
                            maxLength={180}
                            value={str(data.heading)}
                            placeholder={structuredHomeMeta.defaultTitle}
                            onChange={(e) => setData((previous) => ({ ...previous, heading: e.target.value }))}
                            className="cms-input"
                          />
                        </label>
                        <label className="grid gap-1.5 text-xs font-semibold text-cms-text">
                          Descripción / Subtítulo
                          <textarea
                            rows={3}
                            maxLength={2000}
                            value={str(data.content)}
                            placeholder={structuredHomeMeta.defaultIntro}
                            onChange={(e) => setData((previous) => ({ ...previous, content: e.target.value }))}
                            className="cms-input min-h-[84px] py-2"
                          />
                        </label>
                      </div>
                    ) : (
                      <>
                        {activeType === "rich-text" && (
                          <ArticleRichText
                            key={`rich-${current?.id ?? insertType}`}
                            document={data.document}
                            plain={str(data.content)}
                            pickImage={canReadMedia ? (path, change, trigger) => setImageTarget({ path, change, trigger }) : undefined}
                            onChange={(document, content) => {
                              setData((previous) => ({ ...previous, document, content }));
                              const paths = documentImages(document);
                              setChoices((previous) => Object.fromEntries(
                                Object.entries(previous).filter(([p]) => !p.startsWith("document.media.") || paths.has(p)),
                              ));
                            }}
                          />
                        )}
                        {activeType === "articles" && variant !== "archive" && (
                          <ArticleReferences
                            locale={locale}
                            ids={Array.isArray(data.ids) ? (data.ids as string[]) : []}
                            change={(ids) => setData((previous) => ({ ...previous, ids }))}
                          />
                        )}
                      </>
                    )}
                    <ObjectFields
                      key={`${current?.id ?? insertType}-${structuredHomeMeta ? "home" : "std"}`}
                      schema={structuredHomeMeta
                        ? {
                            ...definition.data,
                            properties: Object.fromEntries(
                              Object.entries(definition.data.properties ?? {}).filter(([key]) => key === "links"),
                            ),
                          }
                        : activeType === "rich-text" || activeType === "articles"
                          ? {
                              ...definition.data,
                              properties: Object.fromEntries(Object.entries(definition.data.properties ?? {})
                                .filter(([key]) => activeType === "rich-text" ? key !== "document" && key !== "content" : key !== "ids")),
                            }
                          : definition.data}
                      value={data}
                      change={(value) => setData(value as Record<string, unknown>)}
                      controls={{
                        canReadMedia,
                        featuredImage: contentKind === "ARTICLE" && activeType === "hero",
                        defaultImagePreview:
                          renderer &&
                          activeType === "hero" &&
                          contentKind === "PAGE" &&
                          (publishedPath === "/" || publishedPath === "/en" || pendingPath === "/" || pendingPath === "/en")
                            ? `${renderer}/images/henry-portrait-1402.webp`
                            : undefined,
                        openImage: (path, change, trigger) => setImageTarget({ path, change, trigger }),
                        clearImage: (path) => setChoices((previous) => Object.fromEntries(Object.entries(previous).filter(([k]) => k !== path))),
                        removeItem: (path, index) => setChoices((previous) => Object.fromEntries(
                          Object.entries(previous).flatMap(([key, choice]) => {
                            if (!key.startsWith(path + ".")) return [[key, choice]];
                            const rest = key.slice(path.length + 1);
                            const [first, ...parts] = rest.split(".");
                            const pos = Number(first);
                            if (pos === index) return [];
                            return [[pos > index ? [path, pos - 1, ...parts].join(".") : key, choice]];
                          }),
                        )),
                      }}
                    />
                    {!insertType && current && liveSlots.length > 0 && (
                      // código nuevo edizon
                      <div className="space-y-3 rounded-xl border border-cms-border bg-cms-surface-alt p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-cms-text">Textos de esta sección</p>
                            <p className="text-[11px] text-cms-muted">
                              Edita cualquier texto abajo o haz doble clic directo sobre el texto en la vista previa.
                            </p>
                          </div>
                          {Object.keys(edits).length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setEdits({});
                                void loadPreview();
                              }}
                              className="shrink-0 text-xs font-semibold text-cms-action hover:underline"
                            >
                              Restablecer
                            </button>
                          )}
                        </div>
                        <div className="space-y-2.5">
                          {liveSlots.map((slot) => {
                            const currentVal = edits[slot.key] ?? slot.text;
                            const isLong = currentVal.length > 85 || slot.label === "Párrafo / Descripción";
                            return (
                              <label key={`${current.id}-${slot.key}`} className="grid gap-1 text-xs font-medium text-cms-text">
                                <span className="flex items-center justify-between text-[11px] text-cms-muted">
                                  <span>{slot.label}</span>
                                </span>
                                {isLong ? (
                                  <textarea
                                    rows={2}
                                    maxLength={2000}
                                    value={currentVal}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setEdits((prev) => ({ ...prev, [slot.key]: val }));
                                      if (renderer) {
                                        iframeRef.current?.contentWindow?.postMessage(
                                          { type: "cms:patch-slot", blockId: current.id, key: slot.key, value: val },
                                          renderer,
                                        );
                                      }
                                    }}
                                    className="cms-input min-h-[68px] py-1.5 text-xs"
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    maxLength={2000}
                                    value={currentVal}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setEdits((prev) => ({ ...prev, [slot.key]: val }));
                                      if (renderer) {
                                        iframeRef.current?.contentWindow?.postMessage(
                                          { type: "cms:patch-slot", blockId: current.id, key: slot.key, value: val },
                                          renderer,
                                        );
                                      }
                                    }}
                                    className="cms-input min-h-9 py-1.5 text-xs"
                                  />
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-5">
                    <label className="grid gap-1.5 text-xs font-semibold text-cms-text">
                      Estilo de presentación
                      <select
                        value={variant}
                        onChange={(e) => setVariant(e.target.value)}
                        className="cms-input"
                      >
                        {definition.variants.map((option) => (
                          <option key={option} value={option}>
                            {VARIANT_LABELS[option] ?? option}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-cms-text">Paletas rápidas de marca</p>
                      <div className="grid grid-cols-2 gap-2">
                        {COLOR_PRESETS.map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => setStyle(preset.style ? { ...style, ...preset.style } : undefined)}
                            className="flex items-center gap-2 rounded-lg border border-cms-border bg-cms-surface px-2.5 py-2 text-left text-xs font-medium text-cms-text transition hover:border-cms-action"
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-cms-border-strong"
                              style={{ backgroundColor: preset.swatch }}
                            />
                            <span className="truncate">{preset.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 rounded-xl border border-cms-border bg-cms-surface-alt p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-cms-text">Colores personalizados</p>
                        {style && (
                          <button
                            type="button"
                            onClick={() => setStyle(undefined)}
                            className="text-xs font-medium text-cms-action hover:underline"
                          >
                            Restablecer
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {([
                          { key: "background", label: "Fondo", fallback: "#ffffff" },
                          { key: "textColor", label: "Texto", fallback: "#202630" },
                          { key: "accentColor", label: "Botones", fallback: "#c99354" },
                        ] as const).map(({ key, label, fallback }) => (
                          <label key={key} className="grid gap-1 text-[11px] font-medium text-cms-muted">
                            {label}
                            <div className="flex items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface px-2 py-1">
                              <input
                                type="color"
                                value={style?.[key] ?? fallback}
                                onChange={(e) => setStyle((prev) => ({ ...prev, [key]: e.target.value }))}
                                className="h-6 w-6 shrink-0 cursor-pointer border-0 bg-transparent p-0"
                              />
                              <span className="truncate font-mono text-[10px] uppercase text-cms-text">
                                {style?.[key] ?? "Auto"}
                              </span>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-cms-text">Alineación del texto</p>
                      <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-cms-surface-alt p-1 ring-1 ring-cms-border">
                        {([
                          { key: "left", label: "Izquierda" },
                          { key: "center", label: "Centro" },
                          { key: "right", label: "Derecha" },
                        ] as const).map(({ key, label }) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setStyle((prev) => ({ ...prev, align: key }))}
                            className={`rounded-md py-1.5 text-xs font-medium transition ${
                              style?.align === key ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-cms-text">Espaciado vertical</p>
                      <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-cms-surface-alt p-1 ring-1 ring-cms-border">
                        {([
                          { key: "compact", label: "Compacto" },
                          { key: "normal", label: "Normal" },
                          { key: "spacious", label: "Amplio" },
                        ] as const).map(({ key, label }) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setStyle((prev) => ({ ...prev, spacing: key }))}
                            className={`rounded-md py-1.5 text-xs font-medium transition ${
                              style?.spacing === key ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {conflict && (
                  <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs">
                    <p className="font-semibold text-cms-error">Alguien más editó este borrador mientras trabajabas.</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="cms-btn-secondary text-xs" disabled={recovering} onClick={() => void recoverConflict(true)}>
                        Reaplicar mis cambios
                      </button>
                      <button type="button" className="text-xs font-semibold text-cms-action underline" disabled={recovering} onClick={() => void recoverConflict(false)}>
                        Cargar versión reciente
                      </button>
                    </div>
                  </div>
                )}

                <Feedback state={feedback?.state} message={feedback?.message} />
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-cms-border bg-cms-surface-alt px-4 py-3">
                {insertType ? (
                  <button
                    type="button"
                    className="cms-btn-secondary text-xs"
                    onClick={() => {
                      const fallback = blocks[0];
                      if (fallback) selectBlock(fallback);
                    }}
                  >
                    Cancelar
                  </button>
                ) : (
                  <span className="text-[11px] text-cms-muted">
                    {dirty ? "Cambios pendientes" : "Sin cambios pendientes"}
                  </span>
                )}
                {canWrite && (
                  <button
                    type="submit"
                    disabled={conflict || feedback?.state === "saving"}
                    className="cms-btn-primary text-xs"
                  >
                    <Check className="h-4 w-4" />
                    <span>{insertType ? "Insertar sección" : "Guardar bloque"}</span>
                  </button>
                )}
              </div>
            </form>
          </aside>
        )}
      </div>

      {/* Add Section Catalog Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-cms-text">Agregar nueva sección</h2>
                <p className="text-xs text-cms-muted">Elige qué tipo de bloque quieres sumar a la página.</p>
              </div>
              <button type="button" onClick={() => setShowAddModal(false)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-cms-surface-alt">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
              {addable.map(([type, rule]) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => void addSection(type, insertAfterId)}
                  className="flex flex-col items-start gap-1 rounded-xl border border-cms-border bg-cms-surface p-4 text-left transition hover:border-cms-action hover:bg-cms-surface-alt"
                >
                  <span className="text-sm font-bold text-cms-text">{rule.label}</span>
                  <span className="text-xs text-cms-muted">{BLOCK_DESCRIPTIONS[type] ?? "Bloque editorial configurable."}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Image Picker Modal */}
      {imageTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <h3 className="text-base font-bold text-cms-text">Elegir o subir imagen</h3>
              <button type="button" onClick={() => setImageTarget(undefined)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-cms-surface-alt">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <ImagePicker
                onSave={async (selection) => {
                  setChoices((previous) => ({ ...previous, [imageTarget.path]: selection }));
                  imageTarget.change(selection.mediaId);
                  setImageTarget(undefined);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {publishOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-cms-border bg-cms-surface p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-cms-text">Publicar «{pageTitle}»</h2>
            <p className="mt-1 text-xs text-cms-muted">
              La versión guardada pasará a estar visible en el sitio público.
              {dirty ? " Atención: tienes cambios sin guardar en el bloque actual; guárdalos primero si deseas publicarlos." : ""}
            </p>
            <div className="mt-4">
              <Field
                id="studio-publish-path"
                label="Ruta pública"
                value={publishedPath ?? publishPathInput}
                readOnly={!!publishedPath}
                onChange={(e) => setPublishPathInput(e.target.value)}
                hint={publishedPath ? "Esta página ya tiene ruta asignada." : "Puedes ajustar la URL antes de publicar."}
              />
            </div>
            {publishState === "error" && <div className="mt-3"><Feedback state="error" message={publishMessage} /></div>}
            <div className="mt-6 flex justify-end gap-2.5">
              <button type="button" className="cms-btn-secondary" onClick={() => setPublishOpen(false)}>Cancelar</button>
              <button type="button" className="cms-btn-primary" disabled={publishState === "saving"} onClick={() => void handlePublish()}>
                <Send className="h-4 w-4" />
                <span>{publishState === "saving" ? "Publicando…" : "Confirmar publicación"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings & SEO Slide-Over Drawer */}
      {showSettingsDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-dvh w-full max-w-xl flex-col bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-cms-text">Ajustes del contenido</h2>
                <p className="text-xs text-cms-muted">URL, SEO, autoría, programación e historial.</p>
              </div>
              <button type="button" onClick={() => setShowSettingsDrawer(false)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-cms-surface-alt">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex border-b border-cms-border bg-cms-surface-alt px-4">
              {contentKind === "ARTICLE" && (
                <button
                  type="button"
                  onClick={() => setSettingsTab("article")}
                  className={`border-b-2 px-3 py-2.5 text-xs font-semibold ${settingsTab === "article" ? "border-cms-action text-cms-action" : "border-transparent text-cms-muted"}`}
                >
                  Datos del artículo
                </button>
              )}
              {seo && (
                <button
                  type="button"
                  onClick={() => setSettingsTab("seo")}
                  className={`border-b-2 px-3 py-2.5 text-xs font-semibold ${settingsTab === "seo" ? "border-cms-action text-cms-action" : "border-transparent text-cms-muted"}`}
                >
                  URL y SEO
                </button>
              )}
              <button
                type="button"
                onClick={() => setSettingsTab("advanced")}
                className={`border-b-2 px-3 py-2.5 text-xs font-semibold ${settingsTab === "advanced" ? "border-cms-action text-cms-action" : "border-transparent text-cms-muted"}`}
              >
                Historial y opciones
              </button>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {settingsTab === "article" && contentKind === "ARTICLE" && (
                <div className="space-y-6">
                  {author && <ArticleSlug id={id} locale={locale} lockVersion={version} path={publishedPath ?? undefined} published={isPublished} />}
                  {author && <ArticleAuthor article={id} data={author} />}
                  {taxonomy && <ArticleTaxonomy article={id} locale={locale} terms={taxonomy.terms} selection={taxonomy.selection} />}
                  {schedule && <ArticleSchedule id={id} title={pageTitle} data={schedule} />}
                </div>
              )}
              {settingsTab === "seo" && (
                <div className="space-y-6">
                  {seo && (contentKind === "PAGE" || isPublished) && (
                    <DraftRoute id={id} published={publishedPath ?? undefined} pending={pendingPath ?? undefined} lockVersion={version} />
                  )}
                  {seo && <BasicSeo id={id} canReadMedia={canReadMedia} path={effectivePath} data={seo} />}
                </div>
              )}
              {settingsTab === "advanced" && (
                <div className="space-y-6">
                  <div className="cms-card p-4">
                    <h3 className="text-sm font-bold text-cms-text">Historial de versiones</h3>
                    <p className="mt-1 text-xs text-cms-muted">Compara revisiones anteriores y restaura cualquier versión previa.</p>
                    <Link href={`/borradores/${encodeURIComponent(id)}/historial`} className="cms-btn-secondary mt-3 text-xs">
                      <History className="h-4 w-4" />
                      <span>Abrir historial de revisiones</span>
                    </Link>
                  </div>
                  {author && canReadMedia && (
                    <div className="cms-card p-4">
                      <h3 className="text-sm font-bold text-cms-text">Duplicar artículo</h3>
                      <DuplicateArticle id={id} lockVersion={version} />
                    </div>
                  )}
                  {canArchive && (
                    <div className="cms-card border-red-200 p-4">
                      <h3 className="text-sm font-bold text-cms-error">Archivar contenido</h3>
                      <p className="mt-1 text-xs text-cms-muted">Envía este elemento a la papelera sin borrar su historial.</p>
                      <ArchiveContent id={id} article={contentKind === "ARTICLE"} lockVersion={version} published={isPublished} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Remove Block Confirmation */}
      {removeTarget && (
        <Confirmation
          title="¿Quitar esta sección del borrador?"
          description="Se retirará del borrador actual. Las revisiones publicadas anteriormente no se alteran hasta que publiques."
          confirmLabel="Quitar sección"
          returnFocus={removeTarget.trigger}
          onCancel={() => setRemoveTarget(undefined)}
          onConfirm={() => {
            const targetId = removeTarget.blockId;
            setRemoveTarget(undefined);
            void changeStructure(targetId, "remove", { confirm: true }, "Sección eliminada del borrador.");
          }}
        />
      )}
    </div>
  );
}
