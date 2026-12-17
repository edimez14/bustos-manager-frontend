/*
Por qué te di este código: implementa el constructor modular por secciones de páginas con dos modos complementarios: un Mapa de Secciones limpio para organizar toda la página y un Estudio Canva aislado para editar una sola sección sin sobrecarga.
Qué lógica usé: gestiona el estado local del bloque activo (contenido, elementos posicionables, estilos globales, tipografía por texto e imágenes) y lo sincroniza en vivo con la vista previa mediante postMessage, guardando cada sección de forma atómica en el backend.
Por qué este enfoque: evita editar toda la página en un formulario gigante, reduce errores, permite arrastrar elementos y cambiar colores o fuentes viendo el resultado real y mantiene disponibles SEO, ruta e historial en un cajón lateral.
Qué hace paso a paso: muestra el mapa ordenado de secciones al entrar (o abre la sección indicada por ?seccion=), permite agregar/mover/duplicar/ocultar/eliminar secciones, entra al estudio aislado de una sección y guarda o publica sin salir de la pantalla.
*/
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Focus,
  Layers,
  Monitor,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Redo2,
  RefreshCw,
  Save,
  Send,
  Settings2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { ImagePicker, type ImageSelection } from "../../components/media/image-picker";
import { ArchiveContent } from "../content/archive-content";
import { EditorialDocument, type PreviewDocument } from "../preview/editorial-document";
import { DraftRoute } from "../publication/draft-route";
import { BasicSeo, type BasicSeoData } from "../seo/basic-seo";
import { cleanFields, ObjectFields, type FieldSchema } from "./field-controls";
import { equalDraftValue } from "./rebase-draft";
import { SectionAddCatalogModal } from "./section-add-catalog-modal";
import {
  friendlySectionTitle,
  HOME_HIDDEN_GHOST_ANCHORS,
  starterDataForBlockType,
  VARIANT_LABELS,
  type BlockElement,
  type BlockStyle,
  type CarouselConfig,
  type ContactFormConfig,
  type FontFamilyKey,
  type HeroCarouselItem,
  type MediaUse,
  type StudioBlock,
  type StudioDraft,
  type TextSlotStyle,
} from "./section-builder-types";
import {
  SectionDesignTypographyInspector,
  type DetectedTextSlot,
} from "./section-design-typography-inspector";
import { SectionElementsCanvaInspector } from "./section-elements-canva-inspector";
import {
  CardsGridSectionEditor,
  CarouselSectionEditor,
  ContactFormSectionEditor,
  HeroSectionEditor,
} from "./section-specialized-editors";
// código nuevo edizon
import { VisualIconPicker } from "./visual-icon-picker";

type DetectedIconSlot = { key: string; label: string };

type Grant = { token: string; revisionId: string; expiresAt: string };

type StudioShellProps = {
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
  canArchive?: boolean;
  initialSectionId?: string;
};

// Qué hace: extrae los usos de imagen guardados en el servidor para un bloque específico.
// Para qué: mantener intactas las selecciones de imagen actuales al editar textos, elementos o diseño.
// Pasos: filtra mediaUses cuyo location empieza por "block:<id>:" y los mapea a ImageSelection.
// Cómo cambiarla: ajusta el prefijo si cambia la convención de ubicación en el backend.
function initialChoices(blockId: string, uses: MediaUse[]): Record<string, ImageSelection> {
  const prefix = `block:${blockId}:`;
  return Object.fromEntries(
    uses
      .filter(({ location }) => location.startsWith(prefix))
      .map((use) => [
        use.location.slice(prefix.length),
        {
          mediaId: use.media.id,
          mode: use.decorative ? "decorative" : use.altOverride ? "text" : "inherit",
          alt: use.altOverride ?? undefined,
        } as ImageSelection,
      ]),
  );
}

// Qué hace: limpia los datos del bloque según el esquema AJV del backend antes de guardar.
// Para qué: evitar errores de validación por propiedades vacías o sobrantes al enviar PATCH o POST.
// Pasos: ejecuta cleanFields y conserva el documento Tiptap en bloques rich-text.
// Cómo cambiarla: agrega reglas especiales si otro tipo de bloque guarda objetos enriquecidos.
function editableBlockData(type: string, data: Record<string, unknown>, schema: FieldSchema): Record<string, unknown> {
  return {
    ...(cleanFields(data, schema) as Record<string, unknown>),
    ...(type === "rich-text" && data.document ? { document: data.document } : {}),
  };
}

// Qué hace: genera una ruta pública sugerida cuando la página aún no tiene URL asignada.
// Para qué: facilitar la publicación rápida sin obligar a redactar la ruta desde cero.
// Pasos: normaliza el título a slug y antepone el prefijo de sección e idioma.
// Cómo cambiarla: ajusta los prefijos según la estructura de rutas del sitio público.
function suggestedPath(title: string, kind: string, locale: string) {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-+|-+$/g, "") || "pagina";
  const prefix = locale === "en" ? "/en" : "";
  const section = kind === "PRACTICE_AREA" ? "/areas-de-practica"
    : kind === "PROFILE" ? "/abogados"
    : kind === "FAQ" ? "/preguntas-frecuentes" : "";
  return `${prefix}${section}/${slug}`;
}

// Qué hace: renderiza el Mapa de Secciones de la página y el Estudio Canva aislado por sección.
// Para qué: permitir editar cada parte de cualquier página sin sobrecargar la vista ni alterar las secciones no tocadas.
// Pasos: administra el modo activo ("map" o "section"), conecta la vista previa vía postMessage y guarda/publica en el API.
// Cómo cambiarla: agrega nuevas pestañas al inspector derecho o herramientas en la barra superior del estudio.
export function PageSectionMapAndStudioShell({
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
  canArchive,
  initialSectionId,
}: StudioShellProps) {
  const router = useRouter();
  const isHome = contentKind === "PAGE" && (publishedPath === "/" || publishedPath === "/en");

  const [blocks, setBlocks] = useState<StudioBlock[]>(draft.blocks);
  const [version, setVersion] = useState(draft.lockVersion);
  const [baseRevisionId, setBaseRevisionId] = useState(draft.baseRevisionId);
  const [livePublishedPath, setLivePublishedPath] = useState(publishedPath);
  const [livePendingPath, setLivePendingPath] = useState(pendingPath);
  const [publishedNow, setPublishedNow] = useState(isPublished);

  const initialBlock = initialSectionId ? draft.blocks.find((b) => b.id === initialSectionId) : undefined;
  const [studioMode, setStudioMode] = useState<"map" | "section">(initialBlock ? "section" : "map");
  const [isolatedView, setIsolatedView] = useState(true);
  const [railOpen, setRailOpen] = useState(true);

  const [selectedId, setSelectedId] = useState<string>(initialBlock?.id ?? draft.blocks[0]?.id ?? "");
  const current = blocks.find((b) => b.id === selectedId) ?? blocks[0];

  const [data, setData] = useState<Record<string, unknown>>(current?.data ?? {});
  const [variant, setVariant] = useState<string>(current?.variant ?? "");
  const [style, setStyle] = useState<BlockStyle | undefined>(current?.style);
  const [edits, setEdits] = useState<Record<string, string>>(current?.edits ?? {});
  const [elements, setElements] = useState<BlockElement[]>(current?.elements ?? []);
  const [textStyles, setTextStyles] = useState<Record<string, TextSlotStyle>>(current?.textStyles ?? {});
  // código nuevo edizon
  const [iconOverrides, setIconOverrides] = useState<Record<string, string>>(current?.iconOverrides ?? {});
  const [liveIcons, setLiveIcons] = useState<DetectedIconSlot[]>([]);
  const [liveMediaUrls, setLiveMediaUrls] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<string, ImageSelection>>(() =>
    current && canReadMedia ? initialChoices(current.id, draft.mediaUses) : {},
  );
  const [choiceBaseline, setChoiceBaseline] = useState<Record<string, ImageSelection>>(choices);

  const [inspectorTab, setInspectorTab] = useState<"content" | "elements" | "design" | "options">("content");
  const [mobilePane, setMobilePane] = useState<"preview" | "inspector" | "sections">("preview");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [editMode, setEditMode] = useState(true);

  const [feedback, setFeedback] = useState<{ state: "saving" | "saved" | "error"; message?: string }>();
  const [liveSlots, setLiveSlots] = useState<DetectedTextSlot[]>([]);
  // código nuevo edizon
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<{ data: Record<string, unknown>; variant: string; style?: BlockStyle; elements: BlockElement[] }[]>([]);
  const [redoStack, setRedoStack] = useState<{ data: Record<string, unknown>; variant: string; style?: BlockStyle; elements: BlockElement[] }[]>([]);
  const lastUndoAtRef = useRef(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [insertAfterId, setInsertAfterId] = useState<string>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [publishConfirm, setPublishConfirm] = useState<HTMLButtonElement>();
  const [removeTarget, setRemoveTarget] = useState<{ blockId: string; trigger: HTMLElement | null }>();
  const [mediaModal, setMediaModal] = useState<{ onPicked: (selection: ImageSelection) => void } | null>(null);

  const [previewGrant, setPreviewGrant] = useState<Grant>();
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [fallbackDoc, setFallbackDoc] = useState<PreviewDocument>();
  const [fallbackImages, setFallbackImages] = useState<Record<string, string>>({});

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const saving = useRef(false);
  const previewPending = useRef<AbortController | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const visibleCatalogBlocks = blocks.filter(
    (b) => !(isHome && b.anchor && HOME_HIDDEN_GHOST_ANCHORS.has(b.anchor)),
  );

  const dirty = current
    ? !equalDraftValue(data, current.data)
      || variant !== current.variant
      || !equalDraftValue(style ?? null, current.style ?? null)
      || !equalDraftValue(edits, current.edits ?? {})
      || !equalDraftValue(elements, current.elements ?? [])
      || !equalDraftValue(textStyles, current.textStyles ?? {})
      || !equalDraftValue(iconOverrides, current.iconOverrides ?? {})
      || !equalDraftValue(choices, choiceBaseline)
    : false;

  const loadSectionIntoState = useCallback((block: StudioBlock) => {
    setSelectedId(block.id);
    setData(block.data);
    setVariant(block.variant);
    setStyle(block.style);
    setEdits(block.edits ?? {});
    setElements(block.elements ?? []);
    setTextStyles(block.textStyles ?? {});
    setIconOverrides(block.iconOverrides ?? {});
    setSelectedElementId(null);
    setUndoStack([]);
    setRedoStack([]);
    setLiveSlots([]);
    setLiveIcons([]);
    const imgs = canReadMedia ? initialChoices(block.id, draft.mediaUses) : {};
    setChoices(imgs);
    setChoiceBaseline(imgs);
    setFeedback(undefined);
  }, [canReadMedia, draft.mediaUses]);

  // código nuevo edizon
  // Qué hace: guarda una instantánea del estado actual antes de un cambio visual para permitir Deshacer/Rehacer estilo Canva.
  // Para qué: dar seguridad al probar carruseles, colores o movimientos sabiendo que Ctrl+Z o Deshacer revierten el cambio.
  // Pasos: agrupa cambios rápidos dentro de 450 ms y apila el estado previo en undoStack limpiando redoStack.
  // Cómo cambiarla: ajusta el límite de 25 pasos o el intervalo de agrupación según memoria disponible.
  const pushUndoSnapshot = useCallback(() => {
    const now = Date.now();
    if (now - lastUndoAtRef.current < 450) return;
    lastUndoAtRef.current = now;
    setUndoStack((prev) => [
      ...prev.slice(-24),
      {
        data: structuredClone(data),
        variant,
        style: style ? structuredClone(style) : undefined,
        elements: structuredClone(elements),
      },
    ]);
    setRedoStack([]);
  }, [data, variant, style, elements]);

  const handleUndo = useCallback(() => {
    if (!undoStack.length) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [
      ...prev.slice(-24),
      {
        data: structuredClone(data),
        variant,
        style: style ? structuredClone(style) : undefined,
        elements: structuredClone(elements),
      },
    ]);
    setUndoStack((prev) => prev.slice(0, -1));
    setData(prevSnapshot.data);
    setVariant(prevSnapshot.variant);
    setStyle(prevSnapshot.style);
    setElements(prevSnapshot.elements);
  }, [undoStack, data, variant, style, elements]);

  const handleRedo = useCallback(() => {
    if (!redoStack.length) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [
      ...prev.slice(-24),
      {
        data: structuredClone(data),
        variant,
        style: style ? structuredClone(style) : undefined,
        elements: structuredClone(elements),
      },
    ]);
    setRedoStack((prev) => prev.slice(0, -1));
    setData(nextSnapshot.data);
    setVariant(nextSnapshot.variant);
    setStyle(nextSnapshot.style);
    setElements(nextSnapshot.elements);
  }, [redoStack, data, variant, style, elements]);

  useEffect(() => {
    if (studioMode !== "section") return;
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [studioMode, handleUndo, handleRedo]);

  const loadPreview = useCallback(async () => {
    if (studioMode !== "section") return;
    previewPending.current?.abort();
    clearTimeout(refreshTimer.current);
    const controller = new AbortController();
    previewPending.current = controller;
    setPreviewLoading(true);
    setPreviewError(undefined);
    const origin = renderer ?? window.location.origin;

    try {
      const params = new URLSearchParams({ revisionId: id, source: "draft" });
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
        refreshTimer.current = setTimeout(() => { void loadPreview(); }, remaining - 20_000);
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
          const res = await fetch(`/api/admin/media/${encodeURIComponent(assetId)}/file`, { cache: "no-store" });
          if (!res.ok) return;
          const blob = await res.blob();
          if (controller.signal.aborted) return;
          setFallbackImages((prev) => ({ ...prev, [assetId]: URL.createObjectURL(blob) }));
        } catch {
          // Opcional
        }
      }));
    } catch (err) {
      if (controller.signal.aborted) return;
      setPreviewLoading(false);
      setPreviewError(err instanceof Error ? err.message : "No se pudo cargar la vista previa.");
    }
  }, [id, renderer, studioMode]);

  useEffect(() => {
    if (studioMode === "section") void loadPreview();
    return () => {
      previewPending.current?.abort();
      clearTimeout(refreshTimer.current);
    };
  }, [loadPreview, studioMode]);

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

  // Sincroniza foco aislado y modo edición en la vista previa
  useEffect(() => {
    if (!renderer || !previewReady || !current) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: "cms:toggle-edit-mode", enabled: editMode }, renderer);
    if (isolatedView) {
      win.postMessage({ type: "cms:focus-section", blockId: current.id }, renderer);
    } else {
      win.postMessage({ type: "cms:focus-section", blockId: null }, renderer);
      win.postMessage({ type: "cms:highlight-block", blockId: current.id }, renderer);
    }
  }, [renderer, previewReady, current, isolatedView, editMode]);

  // Envía parches visuales en vivo al iframe
  useEffect(() => {
    if (!renderer || !previewReady || !current) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({
      type: "cms:live-patch",
      blockId: current.id,
      heading: typeof data.heading === "string" ? data.heading : undefined,
      eyebrow: typeof data.eyebrow === "string" ? data.eyebrow : undefined,
      intro: typeof data.intro === "string" ? data.intro : (typeof data.content === "string" ? data.content : undefined),
      visible: current.visible !== false,
      style: style && Object.keys(style).length ? style : null,
    }, renderer);

    // código nuevo edizon
    if (current.type === "hero") {
      win.postMessage({
        type: "cms:live-hero-carousel",
        blockId: current.id,
        carouselEnabled: typeof data.carouselEnabled === "boolean" ? data.carouselEnabled : true,
        styleMode: typeof data.carouselStyle === "string" ? data.carouselStyle : "ticker",
        items: Array.isArray(data.carouselItems) ? (data.carouselItems as HeroCarouselItem[]) : undefined,
        speedMs: typeof data.carouselSpeedMs === "number" ? data.carouselSpeedMs : undefined,
        color: typeof data.carouselColor === "string" ? data.carouselColor : undefined,
        bgColor: typeof data.carouselBg === "string" ? data.carouselBg : undefined,
        fontSize: typeof data.carouselFontSize === "number" ? data.carouselFontSize : undefined,
        fontFamily: typeof data.carouselFontFamily === "string" ? (data.carouselFontFamily as FontFamilyKey) : undefined,
        autoplay: typeof data.carouselAutoplay === "boolean" ? data.carouselAutoplay : undefined,
        draggable: typeof data.carouselDraggable === "boolean" ? data.carouselDraggable : undefined,
        pauseOnHover: typeof data.carouselPauseOnHover === "boolean" ? data.carouselPauseOnHover : undefined,
        loop: typeof data.carouselLoop === "boolean" ? data.carouselLoop : undefined,
        showArrows: typeof data.carouselShowArrows === "boolean" ? data.carouselShowArrows : undefined,
        showDots: typeof data.carouselShowDots === "boolean" ? data.carouselShowDots : undefined,
        showPause: typeof data.carouselShowPause === "boolean" ? data.carouselShowPause : undefined,
        transition: typeof data.carouselTransition === "string" ? data.carouselTransition : undefined,
        slidesPerView: typeof data.carouselSlidesPerView === "number" ? data.carouselSlidesPerView : undefined,
      }, renderer);
    }

    if (current.type === "carousel") {
      win.postMessage({
        type: "cms:live-carousel",
        blockId: current.id,
        variant,
        heading: typeof data.heading === "string" ? data.heading : undefined,
        eyebrow: typeof data.eyebrow === "string" ? data.eyebrow : undefined,
        intro: typeof data.intro === "string" ? data.intro : undefined,
        config: data as CarouselConfig,
      }, renderer);
    }

    if (selectedElementId) {
      const activeEl = elements.find((item) => item.id === selectedElementId);
      if (activeEl) {
        win.postMessage({ type: "cms:live-element-style", blockId: current.id, element: activeEl }, renderer);
      }
    }
    // código nuevo edizon
    win.postMessage({
      type: "cms:live-elements",
      blockId: current.id,
      elements,
      liveMedia: liveMediaUrls,
    }, renderer);
  }, [renderer, previewReady, current, data, style, variant, elements, liveMediaUrls, selectedElementId]);

  // Escucha eventos desde el iframe (selección, edición doble clic, arrastrar elementos)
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
        elementId?: string;
        xPct?: number;
        yPct?: number;
        widthPct?: number;
        heightPx?: number;
        items?: DetectedTextSlot[];
      } | null;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "cms:preview-ready") {
        setPreviewReady(true);
        return;
      }

      if (msg.type === "cms:block-texts" && msg.blockId === current?.id && Array.isArray(msg.items)) {
        setLiveSlots(msg.items);
        return;
      }

      // código nuevo edizon
      if (msg.type === "cms:block-icons" && msg.blockId === current?.id && Array.isArray(msg.items)) {
        setLiveIcons(msg.items as unknown as DetectedIconSlot[]);
        return;
      }

      if (msg.type === "cms:inline-slot-edit" && msg.blockId === current?.id && msg.key && typeof msg.value === "string") {
        const key = msg.key;
        const val = msg.value;
        setEdits((prev) => ({ ...prev, [key]: val }));
        return;
      }

      if (msg.type === "cms:select-element" && msg.blockId === current?.id && msg.elementId) {
        setSelectedElementId(msg.elementId);
        setInspectorTab("elements");
        setMobilePane("inspector");
        return;
      }

      if (msg.type === "cms:element-action" && msg.blockId === current?.id && msg.elementId && msg.action) {
        const idx = elements.findIndex((item) => item.id === msg.elementId);
        if (idx < 0) return;
        pushUndoSnapshot();
        if (msg.action === "z-up") {
          setElements((prev) =>
            prev.map((item) => (item.id === msg.elementId ? { ...item, zIndex: Math.min(30, (item.zIndex ?? 12) + 2) } : item)),
          );
        } else if (msg.action === "z-down") {
          setElements((prev) =>
            prev.map((item) => (item.id === msg.elementId ? { ...item, zIndex: Math.max(1, (item.zIndex ?? 12) - 2) } : item)),
          );
        } else if (msg.action === "duplicate") {
          const src = elements[idx];
          const copy: BlockElement = {
            ...structuredClone(src),
            id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            ...(src.placement === "free" ? { xPct: Math.min(90, (src.xPct ?? 10) + 4), yPct: Math.min(90, (src.yPct ?? 12) + 4) } : {}),
          };
          setElements((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
          setSelectedElementId(copy.id);
          setInspectorTab("elements");
        } else if (msg.action === "remove") {
          setElements((prev) => prev.filter((item) => item.id !== msg.elementId));
          setSelectedElementId(null);
        }
        return;
      }

      if (msg.type === "cms:element-updated" && msg.blockId === current?.id && msg.elementId) {
        setElements((prev) =>
          prev.map((el) =>
            el.id === msg.elementId
              ? {
                  ...el,
                  ...(typeof msg.xPct === "number" ? { xPct: msg.xPct } : {}),
                  ...(typeof msg.yPct === "number" ? { yPct: msg.yPct } : {}),
                  ...(typeof msg.widthPct === "number" ? { widthPct: msg.widthPct } : {}),
                  ...(typeof msg.heightPx === "number" ? { heightPx: msg.heightPx } : {}),
                }
              : el,
          ),
        );
        return;
      }

      if (msg.type === "cms:select-block" && msg.blockId) {
        const found = blocks.find((b) => b.id === msg.blockId);
        if (found && found.id !== current?.id) {
          loadSectionIntoState(found);
        }
        return;
      }

      if (msg.type === "cms:block-action" && msg.blockId && msg.action) {
        if (msg.action === "insert-after") {
          setInsertAfterId(msg.blockId);
          setShowAddModal(true);
        } else if (msg.action === "up") {
          void changeStructure(msg.blockId, "order", { direction: "up" }, "Sección movida arriba.");
        } else if (msg.action === "down") {
          void changeStructure(msg.blockId, "order", { direction: "down" }, "Sección movida abajo.");
        } else if (msg.action === "duplicate") {
          void duplicateBlock(msg.blockId);
        } else if (msg.action === "remove") {
          setRemoveTarget({ blockId: msg.blockId, trigger: iframeRef.current });
        }
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });

  const saveCurrentSection = useCallback(async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!current || saving.current || feedback?.state === "saving") return;
    const def = draft.schema[current.type];
    if (!def) return;
    saving.current = true;
    setFeedback({ state: "saving", message: "Guardando sección…" });

    try {
      const payloadStyle = style && Object.keys(style).length ? style : null;
      const response = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(current.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: editableBlockData(current.type, data, def.data),
          variant,
          style: payloadStyle,
          edits: Object.keys(edits).length ? edits : null,
          elements: elements.length ? elements : null,
          textStyles: Object.keys(textStyles).length ? textStyles : null,
          iconOverrides: Object.keys(iconOverrides).length ? iconOverrides : null,
          lockVersion: version,
          baseRevisionId,
          imageChoices: Object.entries(choices).map(([path, selection]) => ({
            path,
            id: selection.mediaId,
            mode: selection.mode,
            alt: selection.alt,
          })),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.block) {
        throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo guardar esta sección.");
      }
      const savedBlock = result.block as StudioBlock;
      setBlocks((prev) => prev.map((b) => (b.id === savedBlock.id ? savedBlock : b)));
      setVersion(result.lockVersion);
      setData(savedBlock.data);
      setVariant(savedBlock.variant);
      setStyle(savedBlock.style);
      setEdits(savedBlock.edits ?? {});
      setElements(savedBlock.elements ?? []);
      setTextStyles(savedBlock.textStyles ?? {});
      setIconOverrides(savedBlock.iconOverrides ?? {});
      setChoiceBaseline(choices);
      setFeedback({ state: "saved", message: "Sección guardada correctamente." });
      void loadPreview();
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo guardar." });
    } finally {
      saving.current = false;
    }
  }, [current, feedback?.state, draft.schema, style, id, data, variant, edits, elements, textStyles, version, baseRevisionId, choices, loadPreview, router]);

  async function addNewSection(type: string, initialVariant: string) {
    if (saving.current) return;
    saving.current = true;
    setShowAddModal(false);
    setFeedback({ state: "saving", message: "Creando sección…" });

    try {
      const starterData = starterDataForBlockType(type);
      const response = await fetch(`/api/admin/drafts/${id}/blocks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          variant: initialVariant,
          data: starterData,
          lockVersion: version,
          baseRevisionId,
          ...(insertAfterId ? { insertAfterBlockId: insertAfterId } : {}),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.block) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo agregar la sección.");
      }
      const created = result.block as StudioBlock;
      const ordered = Array.isArray(result.blocks) ? (result.blocks as StudioBlock[]) : [...blocks, created];
      setBlocks(ordered);
      setVersion(result.lockVersion);
      setInsertAfterId(undefined);
      loadSectionIntoState(created);
      setStudioMode("section");
      setInspectorTab("content");
      setFeedback({ state: "saved", message: "Nueva sección creada y lista para editar." });
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo crear la sección." });
    } finally {
      saving.current = false;
    }
  }

  async function changeStructure(
    blockId: string,
    operation: string,
    payload: Record<string, unknown>,
    successMsg: string,
  ) {
    if (saving.current) return;
    saving.current = true;
    setFeedback({ state: "saving" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(blockId)}/${operation}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, lockVersion: version }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(result?.blocks)) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo actualizar la sección.");
      }
      const ordered = result.blocks as StudioBlock[];
      setBlocks(ordered);
      setVersion(result.lockVersion);
      if (operation === "remove" && blockId === selectedId && ordered.length) {
        loadSectionIntoState(ordered[0]);
        setStudioMode("map");
      }
      setFeedback({ state: "saved", message: successMsg });
      void loadPreview();
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo guardar el cambio." });
    } finally {
      saving.current = false;
    }
  }

  async function duplicateBlock(blockId: string) {
    if (saving.current) return;
    saving.current = true;
    setFeedback({ state: "saving" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(blockId)}/duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lockVersion: version }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(result?.blocks)) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo duplicar.");
      }
      setBlocks(result.blocks as StudioBlock[]);
      setVersion(result.lockVersion);
      if (result.block) loadSectionIntoState(result.block as StudioBlock);
      setFeedback({ state: "saved", message: "Sección duplicada." });
      void loadPreview();
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo duplicar." });
    } finally {
      saving.current = false;
    }
  }

  async function handlePublish() {
    setPublishConfirm(undefined);
    const targetPath = livePendingPath ?? livePublishedPath ?? suggestedPath(draft.title, contentKind, locale);
    setFeedback({ state: "saving", message: "Publicando cambios…" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirm: true,
          lockVersion: version,
          baseRevisionId,
          path: targetPath,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo publicar.");
      }
      setVersion(result.lockVersion);
      if (result.revisionId) setBaseRevisionId(result.revisionId);
      setLivePublishedPath(result.path ?? targetPath);
      setLivePendingPath(null);
      setPublishedNow(true);
      setFeedback({ state: "saved", message: "¡Página publicada! Los cambios ya están visibles." });
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo publicar." });
    }
  }

  function openMediaModal(currentImageId: string | undefined, onPicked: (selection: ImageSelection) => void) {
    void currentImageId;
    setMediaModal({ onPicked });
  }

  function registerImageChoice(path: string, selection: ImageSelection) {
    setChoices((prev) => ({ ...prev, [path]: selection }));
    // código nuevo edizon
    if (canReadMedia && selection.mediaId && !liveMediaUrls[selection.mediaId]) {
      void fetch(`/api/admin/media/${encodeURIComponent(selection.mediaId)}/file`)
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (!blob) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              setLiveMediaUrls((prev) => ({ ...prev, [selection.mediaId]: reader.result as string }));
            }
          };
          reader.readAsDataURL(blob);
        })
        .catch(() => undefined);
    }
  }

  function clearImageChoice(path: string) {
    setChoices((prev) => {
      const next = { ...prev };
      delete next[path];
      return next;
    });
  }

  const activeSchema = current ? draft.schema[current.type] : undefined;
  const currentTitle = current ? friendlySectionTitle(current, activeSchema?.label, isHome) : "";
  const previewFrameWidth = viewport === "desktop" ? "100%" : viewport === "tablet" ? "820px" : "390px";
  const publicUrl = livePublishedPath && renderer ? `${renderer}${livePublishedPath}` : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col bg-cms-background text-cms-text">
      {/* Barra superior común */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-cms-border bg-cms-surface px-4 py-2.5 shadow-xs">
        <div className="flex min-w-0 items-center gap-2.5">
          {studioMode === "section" ? (
            <button
              type="button"
              onClick={() => setStudioMode("map")}
              className="cms-btn-secondary min-h-touch shrink-0 text-xs"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Mapa de secciones</span>
            </button>
          ) : (
            <Link href={backHref} className="cms-btn-secondary min-h-touch shrink-0 text-xs">
              <ArrowLeft className="h-4 w-4" />
              <span>Páginas</span>
            </Link>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-bold text-cms-text sm:text-base">
                {studioMode === "section" ? currentTitle : draft.title}
              </h1>
              <span className="rounded bg-cms-surface-alt px-1.5 py-0.5 text-[11px] font-bold uppercase text-cms-action ring-1 ring-cms-border">
                {locale}
              </span>
              {publishedNow && livePublishedPath && (
                <span className="hidden rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 sm:inline">
                  {livePublishedPath}
                </span>
              )}
            </div>
            {studioMode === "section" && (
              <p className="truncate text-xs text-cms-muted">Editando sección en: {draft.title}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {studioMode === "section" && (
            <>
              <div className="flex rounded-lg border border-cms-border bg-cms-surface-alt p-0.5">
                <button
                  type="button"
                  onClick={() => setIsolatedView(true)}
                  className={`min-h-touch rounded-md px-2.5 text-xs font-semibold ${
                    isolatedView ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"
                  }`}
                >
                  <Focus className="mr-1 inline h-3.5 w-3.5" />
                  Solo sección
                </button>
                <button
                  type="button"
                  onClick={() => setIsolatedView(false)}
                  className={`min-h-touch rounded-md px-2.5 text-xs font-semibold ${
                    !isolatedView ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"
                  }`}
                >
                  Página completa
                </button>
              </div>

              <div className="hidden items-center gap-0.5 rounded-lg border border-cms-border bg-cms-surface-alt p-0.5 md:flex">
                <button
                  type="button"
                  aria-label="Vista escritorio"
                  onClick={() => setViewport("desktop")}
                  className={`grid h-10 w-10 place-items-center rounded-md ${viewport === "desktop" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"}`}
                >
                  <Monitor className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Vista tablet"
                  onClick={() => setViewport("tablet")}
                  className={`grid h-10 w-10 place-items-center rounded-md ${viewport === "tablet" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"}`}
                >
                  <Tablet className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Vista celular"
                  onClick={() => setViewport("mobile")}
                  className={`grid h-10 w-10 place-items-center rounded-md ${viewport === "mobile" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"}`}
                >
                  <Smartphone className="h-4 w-4" />
                </button>
              </div>

              {canWrite && (
                <>
                  <div className="hidden items-center gap-0.5 rounded-lg border border-cms-border bg-cms-surface-alt p-0.5 sm:flex">
                    <button
                      type="button"
                      title="Deshacer (Ctrl+Z)"
                      aria-label="Deshacer"
                      disabled={!undoStack.length}
                      onClick={handleUndo}
                      className="grid h-10 w-10 place-items-center rounded-md text-cms-text hover:bg-white disabled:opacity-35"
                    >
                      <Undo2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Rehacer (Ctrl+Shift+Z)"
                      aria-label="Rehacer"
                      disabled={!redoStack.length}
                      onClick={handleRedo}
                      className="grid h-10 w-10 place-items-center rounded-md text-cms-text hover:bg-white disabled:opacity-35"
                    >
                      <Redo2 className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!dirty || feedback?.state === "saving"}
                    onClick={() => void saveCurrentSection()}
                    className="cms-btn-primary min-h-touch text-xs disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>{feedback?.state === "saving" ? "Guardando…" : "Guardar sección"}</span>
                  </button>
                </>
              )}
            </>
          )}

          {studioMode === "map" && (
            <button
              type="button"
              onClick={() => {
                setIsolatedView(false);
                setStudioMode("section");
              }}
              className="cms-btn-secondary min-h-touch text-xs"
            >
              <Eye className="h-4 w-4" />
              <span>Vista previa completa</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="cms-btn-secondary min-h-touch text-xs"
          >
            <Settings2 className="h-4 w-4" />
            <span>SEO y ruta</span>
          </button>

          {publicUrl && (
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cms-btn-secondary min-h-touch hidden text-xs sm:inline-flex"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Ver sitio</span>
            </a>
          )}

          {canPublish && (
            <button
              type="button"
              disabled={dirty || feedback?.state === "saving"}
              onClick={(e) => setPublishConfirm(e.currentTarget)}
              className="cms-btn-secondary min-h-touch border-cms-action bg-cms-action text-xs text-white hover:bg-cms-action/90 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>Publicar</span>
            </button>
          )}
        </div>
      </header>

      {feedback && (
        <div className="border-b border-cms-border bg-cms-surface px-4 py-2">
          <Feedback state={feedback.state} message={feedback.message} />
        </div>
      )}

      {/* MODO 1: MAPA DE SECCIONES (SIN SOBRECARGA) */}
      {studioMode === "map" ? (
        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="grid w-full grid-cols-1 gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cms-border bg-cms-surface p-5 shadow-xs">
              <div>
                <h2 className="text-lg font-bold text-cms-text">Secciones de esta página ({visibleCatalogBlocks.length})</h2>
                <p className="mt-0.5 text-sm text-cms-muted">
                  Elige una sección para editarla de forma aislada estilo Canva, o agrega nuevas secciones donde prefieras.
                </p>
              </div>
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    setInsertAfterId(blocks.at(-1)?.id);
                    setShowAddModal(true);
                  }}
                  className="cms-btn-primary min-h-touch text-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>Agregar sección</span>
                </button>
              )}
            </div>

            <ol className="grid gap-3">
              {visibleCatalogBlocks.map((block, idx) => {
                const rule = draft.schema[block.type];
                const isFirst = rule?.position === "first";
                const title = friendlySectionTitle(block, rule?.label, isHome);
                const extraCount = block.elements?.length ?? 0;
                const editsCount = block.edits ? Object.keys(block.edits).length : 0;
                const hasCustomStyle = Boolean(block.style && Object.keys(block.style).length);

                return (
                  <li key={block.id} className="grid gap-2">
                    <div
                      className={`cms-card flex flex-wrap items-center justify-between gap-4 p-4 transition hover:border-cms-action/60 ${
                        block.visible === false ? "opacity-65" : ""
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cms-surface-alt text-xs font-extrabold text-cms-action ring-1 ring-cms-border">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-base font-bold text-cms-text">{title}</h3>
                            <span className="rounded bg-cms-surface-alt px-2 py-0.5 text-[11px] font-semibold text-cms-muted ring-1 ring-cms-border">
                              {rule?.label ?? block.type} · {VARIANT_LABELS[block.variant] ?? block.variant}
                            </span>
                            {block.visible === false && (
                              <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                                Oculta
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-cms-muted">
                            {extraCount > 0 && (
                              <span className="font-semibold text-cms-action">+{extraCount} elementos añadidos</span>
                            )}
                            {editsCount > 0 && <span>· {editsCount} textos editados</span>}
                            {hasCustomStyle && <span>· Diseño personalizado</span>}
                            {extraCount === 0 && editsCount === 0 && !hasCustomStyle && (
                              <span>Diseño original listo para editar</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            loadSectionIntoState(block);
                            setIsolatedView(true);
                            setStudioMode("section");
                          }}
                          className="cms-btn-primary min-h-touch text-xs"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Editar esta sección</span>
                        </button>

                        {canWrite && !isFirst && (
                          <>
                            <button
                              type="button"
                              aria-label={`Subir ${title}`}
                              disabled={idx <= 1}
                              onClick={() => void changeStructure(block.id, "order", { direction: "up" }, "Sección movida arriba.")}
                              className="cms-btn-secondary min-h-touch px-2.5 disabled:opacity-35"
                            >
                              <ArrowUp className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Bajar ${title}`}
                              disabled={idx === visibleCatalogBlocks.length - 1}
                              onClick={() => void changeStructure(block.id, "order", { direction: "down" }, "Sección movida abajo.")}
                              className="cms-btn-secondary min-h-touch px-2.5 disabled:opacity-35"
                            >
                              <ArrowDown className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Duplicar ${title}`}
                              onClick={() => void duplicateBlock(block.id)}
                              className="cms-btn-secondary min-h-touch px-2.5"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={block.visible === false ? `Mostrar ${title}` : `Ocultar ${title}`}
                              onClick={() =>
                                void changeStructure(
                                  block.id,
                                  "visibility",
                                  { visible: block.visible === false },
                                  block.visible === false ? "Sección visible." : "Sección ocultada.",
                                )
                              }
                              className="cms-btn-secondary min-h-touch px-2.5"
                            >
                              {block.visible === false ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                            </button>
                            <button
                              type="button"
                              aria-label={`Eliminar ${title}`}
                              onClick={(e) => setRemoveTarget({ blockId: block.id, trigger: e.currentTarget })}
                              className="cms-btn-secondary min-h-touch px-2.5 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {canWrite && (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            setInsertAfterId(block.id);
                            setShowAddModal(true);
                          }}
                          className="inline-flex min-h-touch items-center gap-1.5 rounded-full border border-dashed border-cms-border-strong bg-cms-surface px-4 py-1 text-xs font-semibold text-cms-muted transition hover:border-cms-action hover:text-cms-action"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Agregar sección aquí</span>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </main>
      ) : (
        /* MODO 2: ESTUDIO DE SECCIÓN ESTILO CANVA */
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Selector móvil de panel */}
          <div className="flex border-b border-cms-border bg-cms-surface lg:hidden">
            {(
              [
                ["sections", "Secciones"],
                ["preview", "Vista previa"],
                ["inspector", "Editar sección"],
              ] as const
            ).map(([pane, label]) => (
              <button
                key={pane}
                type="button"
                onClick={() => setMobilePane(pane)}
                className={`min-h-touch flex-1 text-xs font-bold ${
                  mobilePane === pane ? "border-b-2 border-cms-action text-cms-action" : "text-cms-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* Riel izquierdo colapsable de secciones */}
            <aside
              className={`${
                mobilePane === "sections" ? "flex w-full" : "hidden"
              } shrink-0 flex-col border-r border-cms-border bg-cms-surface lg:flex ${
                railOpen ? "lg:w-56" : "lg:w-14"
              }`}
            >
              <div className="flex items-center justify-between border-b border-cms-border px-2.5 py-2">
                {railOpen && (
                  <span className="text-xs font-bold uppercase tracking-wider text-cms-muted">Secciones</span>
                )}
                <button
                  type="button"
                  aria-label={railOpen ? "Contraer lista de secciones" : "Expandir lista de secciones"}
                  onClick={() => setRailOpen((v) => !v)}
                  className="grid h-10 w-10 place-items-center rounded-lg text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
                >
                  {railOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex-1 space-y-1 overflow-y-auto p-2">
                {visibleCatalogBlocks.map((block, idx) => {
                  const active = block.id === current?.id;
                  const label = friendlySectionTitle(block, draft.schema[block.type]?.label, isHome);
                  return (
                    <button
                      key={block.id}
                      type="button"
                      disabled={dirty && !active}
                      title={dirty && !active ? "Guarda esta sección antes de cambiar" : label}
                      onClick={() => {
                        loadSectionIntoState(block);
                        setMobilePane("preview");
                      }}
                      className={`flex min-h-touch w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${
                        active
                          ? "bg-cms-action text-white shadow-xs"
                          : "text-cms-text hover:bg-cms-surface-alt disabled:opacity-45"
                      }`}
                    >
                      <span className="shrink-0 font-mono text-[11px] opacity-80">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {railOpen && <span className="truncate">{label}</span>}
                    </button>
                  );
                })}
              </div>

              {railOpen && canWrite && (
                <div className="border-t border-cms-border p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInsertAfterId(current?.id);
                      setShowAddModal(true);
                    }}
                    className="cms-btn-secondary min-h-touch w-full text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Agregar sección</span>
                  </button>
                </div>
              )}
            </aside>

            {/* Lienzo central de vista previa */}
            <main
              className={`${
                mobilePane === "preview" ? "flex" : "hidden"
              } min-w-0 flex-1 flex-col bg-[#e9e3d9] lg:flex`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cms-border bg-cms-surface-alt px-3 py-1.5 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditMode((v) => !v)}
                    className={`min-h-touch rounded-md px-2.5 font-semibold ${
                      editMode ? "bg-amber-100 text-amber-950" : "bg-white text-cms-muted"
                    }`}
                  >
                    {editMode ? "Edición directa activa (doble clic / arrastrar)" : "Modo lectura"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void loadPreview()}
                  className="inline-flex min-h-touch items-center gap-1 rounded-md px-2.5 font-semibold text-cms-muted hover:bg-white hover:text-cms-text"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${previewLoading ? "animate-spin" : ""}`} />
                  <span>Recargar</span>
                </button>
              </div>

              <div className="flex min-h-0 flex-1 justify-center overflow-auto p-3 sm:p-5">
                {previewError ? (
                  <div className="m-auto max-w-md rounded-xl bg-cms-surface p-5 shadow">
                    <Feedback state="error" message={previewError} onRetry={() => void loadPreview()} />
                  </div>
                ) : renderer ? (
                  <div
                    className="h-full overflow-hidden rounded-xl border border-cms-border bg-white shadow-lg transition-all"
                    style={{ width: previewFrameWidth, maxWidth: "100%" }}
                  >
                    <iframe
                      ref={iframeRef}
                      name="bustos-section-studio-frame"
                      title="Vista previa de sección"
                      className="h-full w-full border-0 bg-white"
                    />
                  </div>
                ) : fallbackDoc ? (
                  <div className="h-full w-full overflow-y-auto rounded-xl border border-cms-border bg-white p-6">
                    <EditorialDocument document={fallbackDoc} images={fallbackImages} />
                  </div>
                ) : (
                  <div className="m-auto text-sm text-cms-muted">Cargando vista previa…</div>
                )}
              </div>
            </main>

            {/* Panel inspector derecho con 4 pestañas */}
            <aside
              className={`${
                mobilePane === "inspector" ? "flex w-full" : "hidden"
              } shrink-0 flex-col border-l border-cms-border bg-cms-surface lg:flex lg:w-[390px] xl:w-[420px]`}
            >
              <div className="grid grid-cols-4 border-b border-cms-border bg-cms-surface-alt p-1 text-[11px] font-bold">
                {(
                  [
                    ["content", "Contenido", Layers],
                    ["elements", "Elementos", Sparkles],
                    ["design", "Diseño", Palette],
                    ["options", "Opciones", SlidersHorizontal],
                  ] as const
                ).map(([tabKey, label, Icon]) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setInspectorTab(tabKey)}
                    className={`flex min-h-touch flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 transition ${
                      inspectorTab === tabKey
                        ? "bg-cms-surface text-cms-action shadow-xs"
                        : "text-cms-muted hover:text-cms-text"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <form onSubmit={saveCurrentSection} className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 space-y-4 overflow-y-auto p-4">
                  {current && inspectorTab === "content" && (
                    <>
                      {current.type === "hero" ? (
                        <HeroSectionEditor
                          data={data}
                          locale={locale}
                          canReadMedia={canReadMedia}
                          defaultImagePreview={isHome && renderer ? `${renderer}/images/henry-portrait-750.webp` : undefined}
                          openImagePicker={openMediaModal}
                          onChange={(next) => {
                            pushUndoSnapshot();
                            setData(next);
                          }}
                          onHeroImageChoice={(sel) => registerImageChoice("imageId", sel)}
                          onClearHeroImage={() => clearImageChoice("imageId")}
                          onHeroCarouselItemImageChoice={(itemIdx, sel) => registerImageChoice(`carouselItems.${itemIdx}.imageId`, sel)}
                        />
                      ) : current.type === "carousel" ? (
                        <CarouselSectionEditor
                          data={data}
                          variant={variant}
                          canReadMedia={canReadMedia}
                          openImagePicker={openMediaModal}
                          onChange={(next) => {
                            pushUndoSnapshot();
                            setData(next);
                          }}
                          onChangeVariant={(nextVar) => {
                            pushUndoSnapshot();
                            setVariant(nextVar);
                          }}
                          onSlideImageChoice={(sIdx, sel) => registerImageChoice(`slides.${sIdx}.imageId`, sel)}
                        />
                      ) : current.type === "cards-grid" ? (
                        <CardsGridSectionEditor
                          data={data}
                          canReadMedia={canReadMedia}
                          openImagePicker={openMediaModal}
                          onChange={(next) => {
                            pushUndoSnapshot();
                            setData(next);
                          }}
                          onCardImageChoice={(iIdx, sel) => registerImageChoice(`items.${iIdx}.imageId`, sel)}
                        />
                      ) : current.type === "contact-form" ? (
                        <ContactFormSectionEditor
                          value={data as ContactFormConfig}
                          onChange={(next) => {
                            pushUndoSnapshot();
                            setData(next as Record<string, unknown>);
                          }}
                        />
                      ) : activeSchema ? (
                        <ObjectFields
                          schema={activeSchema.data}
                          value={data}
                          change={(next) => {
                            pushUndoSnapshot();
                            setData(next as Record<string, unknown>);
                          }}
                          controls={{
                            featuredImage: current.type === "hero",
                            canReadMedia,
                            openImage: (path, change) =>
                              openMediaModal(undefined, (sel) => {
                                registerImageChoice(path, sel);
                                change(sel.mediaId);
                              }),
                            clearImage: clearImageChoice,
                            removeItem: () => undefined,
                          }}
                        />
                      ) : null}

                      {liveSlots.length > 0 && current.type !== "carousel" && current.type !== "cards-grid" && (
                        <details className="rounded-xl border border-cms-border p-3" open={liveSlots.length <= 8}>
                          <summary className="min-h-touch cursor-pointer py-1 text-xs font-bold text-cms-text">
                            Todos los textos visibles de esta sección ({liveSlots.length})
                          </summary>
                          <div className="mt-2.5 grid gap-2.5">
                            {liveSlots.map((slot) => (
                              <label key={slot.key} className="grid gap-1 text-xs">
                                <span className="font-semibold text-cms-muted">{slot.label}</span>
                                <input
                                  type="text"
                                  value={edits[slot.key] ?? slot.text}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setEdits((prev) => ({ ...prev, [slot.key]: val }));
                                    if (renderer && previewReady) {
                                      iframeRef.current?.contentWindow?.postMessage(
                                        { type: "cms:patch-slot", blockId: current.id, key: slot.key, value: val },
                                        renderer,
                                      );
                                    }
                                  }}
                                  className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5 text-xs"
                                />
                              </label>
                            ))}
                          </div>
                        </details>
                      )}
                      {/* código nuevo edizon */}
                      {liveIcons.length > 0 && (
                        <details className="rounded-xl border border-cms-border p-3" open={liveIcons.length <= 6}>
                          <summary className="min-h-touch cursor-pointer py-1 text-xs font-bold text-cms-text">
                            Iconos de esta sección ({liveIcons.length})
                          </summary>
                          <div className="mt-2.5 grid gap-2.5">
                            {liveIcons.map((iconSlot) => (
                              <div key={iconSlot.key} className="grid gap-1 rounded-lg border border-cms-border bg-cms-surface-alt p-2">
                                <VisualIconPicker
                                  label={iconSlot.label}
                                  value={iconOverrides[iconSlot.key] ?? ""}
                                  onChange={(nextIcon) => {
                                    setIconOverrides((prev) => {
                                      const copy = { ...prev };
                                      if (nextIcon) copy[iconSlot.key] = nextIcon;
                                      else delete copy[iconSlot.key];
                                      return copy;
                                    });
                                    if (renderer && previewReady) {
                                      iframeRef.current?.contentWindow?.postMessage(
                                        { type: "cms:patch-icon", blockId: current.id, key: iconSlot.key, icon: nextIcon },
                                        renderer,
                                      );
                                    }
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </>
                  )}

                  {current && inspectorTab === "elements" && (
                    <SectionElementsCanvaInspector
                      elements={elements}
                      selectedElementId={selectedElementId ?? undefined}
                      canReadMedia={canReadMedia}
                      openImagePicker={openMediaModal}
                      onSelectElement={(elId) => {
                        setSelectedElementId(elId);
                        if (renderer && previewReady) {
                          iframeRef.current?.contentWindow?.postMessage(
                            { type: "cms:select-element", elementId: elId },
                            renderer,
                          );
                        }
                      }}
                      onChange={(next) => {
                        pushUndoSnapshot();
                        setElements(next);
                      }}
                      onImageChoice={(imgPath, sel) => registerImageChoice(imgPath, sel)}
                    />
                  )}

                  {current && inspectorTab === "design" && (
                    <SectionDesignTypographyInspector
                      style={style ?? {}}
                      textStyles={textStyles}
                      detectedSlots={liveSlots}
                      canReadMedia={canReadMedia}
                      openImagePicker={openMediaModal}
                      onChangeStyle={(next) => {
                        pushUndoSnapshot();
                        setStyle(next ?? undefined);
                      }}
                      onChangeSlotStyle={(key, next) => {
                        setTextStyles((prev) => {
                          const copy = { ...prev };
                          if (next && Object.keys(next).length) copy[key] = next;
                          else delete copy[key];
                          return copy;
                        });
                        if (renderer && previewReady) {
                          iframeRef.current?.contentWindow?.postMessage(
                            { type: "cms:patch-slot-style", blockId: current.id, key, style: next },
                            renderer,
                          );
                        }
                      }}
                      onBackgroundImageChoice={(sel) => registerImageChoice("style.backgroundImageId", sel)}
                    />
                  )}

                  {current && inspectorTab === "options" && activeSchema && (
                    <div className="grid gap-4 text-xs">
                      <label className="grid gap-1 font-semibold">
                        <span>Estilo / Variante de sección</span>
                        <select
                          value={variant}
                          onChange={(e) => setVariant(e.target.value)}
                          className="min-h-touch rounded-lg border border-cms-border bg-white px-2.5 py-1.5"
                        >
                          {activeSchema.variants.map((v) => (
                            <option key={v} value={v}>{VARIANT_LABELS[v] ?? v}</option>
                          ))}
                        </select>
                      </label>

                      {activeSchema.position !== "first" && canWrite && (
                        <div className="grid gap-2 rounded-xl border border-cms-border p-3">
                          <span className="font-bold text-cms-text">Acciones de esta sección</span>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => void changeStructure(current.id, "order", { direction: "up" }, "Movida arriba.")}
                              className="cms-btn-secondary min-h-touch text-xs"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                              <span>Subir</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void changeStructure(current.id, "order", { direction: "down" }, "Movida abajo.")}
                              className="cms-btn-secondary min-h-touch text-xs"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                              <span>Bajar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void duplicateBlock(current.id)}
                              className="cms-btn-secondary min-h-touch text-xs"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Duplicar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void changeStructure(
                                  current.id,
                                  "visibility",
                                  { visible: current.visible === false },
                                  current.visible === false ? "Sección visible." : "Sección oculta.",
                                )
                              }
                              className="cms-btn-secondary min-h-touch text-xs"
                            >
                              {current.visible === false ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                              <span>{current.visible === false ? "Mostrar" : "Ocultar"}</span>
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => setRemoveTarget({ blockId: current.id, trigger: e.currentTarget })}
                            className="cms-btn-secondary min-h-touch text-xs text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Eliminar sección</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {canWrite && (
                  <div className="flex items-center justify-between gap-2 border-t border-cms-border bg-cms-surface-alt px-4 py-3">
                    <span className="text-xs font-medium text-cms-muted">
                      {dirty ? "Tienes cambios sin guardar" : "Todo guardado"}
                    </span>
                    <button
                      type="submit"
                      disabled={!dirty || feedback?.state === "saving"}
                      className="cms-btn-primary min-h-touch text-xs disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" />
                      <span>Guardar sección</span>
                    </button>
                  </div>
                )}
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* Modal agregar sección */}
      <SectionAddCatalogModal
        open={showAddModal}
        schema={draft.schema}
        blocks={blocks}
        busy={saving.current}
        onClose={() => {
          setShowAddModal(false);
          setInsertAfterId(undefined);
        }}
        onSelect={(type, initialVariant) => void addNewSection(type, initialVariant)}
      />

      {/* Modal selector/subida de imagen */}
      {mediaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-3">
              <h2 className="text-base font-bold text-cms-text">Elegir o subir imagen</h2>
              <button
                type="button"
                aria-label="Cerrar selector de imagen"
                onClick={() => setMediaModal(null)}
                className="grid h-10 w-10 place-items-center rounded-lg text-cms-muted hover:bg-cms-surface-alt"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <ImagePicker
                onSave={async (selection) => {
                  mediaModal.onPicked(selection);
                  setMediaModal(null);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Cajón lateral de SEO, Ruta, Historial y Archivar */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" role="dialog" aria-modal="true">
          <div className="flex h-full w-full max-w-lg flex-col bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <h2 className="text-base font-bold text-cms-text">Ajustes de página, ruta y SEO</h2>
              <button
                type="button"
                aria-label="Cerrar ajustes"
                onClick={() => setSettingsOpen(false)}
                className="grid h-10 w-10 place-items-center rounded-lg text-cms-muted hover:bg-cms-surface-alt"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <DraftRoute
                id={id}
                published={livePublishedPath ?? undefined}
                pending={livePendingPath ?? undefined}
                lockVersion={version}
              />
              {seo && (
                <BasicSeo
                  id={id}
                  path={livePublishedPath ?? livePendingPath ?? undefined}
                  data={seo}
                  canReadMedia={canReadMedia}
                />
              )}
              {revisions.length > 0 && (
                <section className="space-y-2 rounded-xl border border-cms-border p-4 text-xs">
                  <h3 className="font-bold text-cms-text">Historial reciente ({revisions.length})</h3>
                  <ul className="space-y-1 text-cms-muted">
                    {revisions.slice(0, 6).map((rev) => (
                      <li key={rev.id} className="flex items-center justify-between">
                        <span>Revisión #{rev.sequence}</span>
                        {rev.published && <span className="font-semibold text-emerald-700">Publicada</span>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {canArchive && (
                <ArchiveContent
                  id={id}
                  lockVersion={version}
                  published={publishedNow}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {removeTarget && (
        <Confirmation
          title="¿Eliminar esta sección?"
          description="La sección se quitará de esta página. Guarda o publica cuando termines."
          confirmLabel="Eliminar sección"
          returnFocus={removeTarget.trigger}
          onCancel={() => setRemoveTarget(undefined)}
          onConfirm={() => {
            const targetId = removeTarget.blockId;
            setRemoveTarget(undefined);
            void changeStructure(targetId, "remove", { confirm: true }, "Sección eliminada.");
          }}
        />
      )}

      {publishConfirm && (
        <Confirmation
          title="¿Publicar esta página?"
          description="Los cambios guardados pasarán a ser visibles en el sitio público."
          confirmLabel="Confirmar publicación"
          returnFocus={publishConfirm}
          onCancel={() => setPublishConfirm(undefined)}
          onConfirm={() => void handlePublish()}
        />
      )}
    </div>
  );
}
