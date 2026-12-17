/*
Por qué te di este código: implementa el Estudio Visual Unificado estilo Canva con paleta Bustos aplicable por igual a páginas, portada del blog y artículos completos.
Qué lógica usé: coloca el lienzo interactivo real en el centro, una barra superior limpia de acción rápida, una barra contextual dinámica arriba del lienzo, exactamente tres pestañas visuales a la izquierda (Plantillas, Elementos y Archivos), un motor Undo/Redo de 100 pasos y una barra inferior de secciones con Notas, Zoom y Ayuda.
Por qué este enfoque: elimina formularios pesados y separa la edición diaria directa (mover, girar, redimensionar, cambiar texto, colores, bordes, capas, animaciones, plantillas propias) de los metadatos de publicación (guardados en un cajón deslizable discreto).
Qué hace paso a paso: sincroniza cada cambio visual en vivo mediante postMessage con el iframe de vista previa, soporta clic derecho contextual en el lienzo, guarda cada sección de forma atómica y permite publicar o administrar partes globales sin salir de la pantalla.
*/
"use client";
import { ContentLanguage } from "../editor/content-language";
import { changedSpanishText } from "./spanish-text";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  History,
  Layers,
  Monitor,
  Pencil,
  Redo2,
  RefreshCw,
  Save,
  Send,
  Settings2,
  Smartphone,
  Tablet,
  Undo2,
  X,
} from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { ImagePicker, type ImageSelection } from "../../components/media/image-picker";
import { ArchiveContent } from "../content/archive-content";
import { ArticleAuthor, type AuthorChoices } from "../posts/article-author";
import { ArticleSchedule, type ScheduleData } from "../posts/article-schedule";
import { ArticleSlug } from "../posts/article-slug";
import { ArticleTaxonomy, type Term, type TermSelection } from "../posts/article-taxonomy";
import { DuplicateArticle } from "../posts/duplicate-article";
import { EditorialDocument, type PreviewDocument } from "../preview/editorial-document";
import { DraftRoute } from "../publication/draft-route";
import { BasicSeo, type BasicSeoData } from "../seo/basic-seo";
import { CanvaBottomFilmstripBar } from "./canva-bottom-filmstrip-bar";
import { CanvaContextualTopToolbar } from "./canva-contextual-top-toolbar";
import {
  useCanvaEditorHistory,
  useGlobalCanvaShortcuts,
  type SectionSnapshot,
} from "./canva-editor-history-undo-redo-hook";
import { CanvaElementAndSectionContentModal } from "./canva-element-and-section-content-modal";
import { CanvaLeftThreeTabDrawer, type LeftDrawerTab } from "./canva-left-three-tab-drawer";
import { cleanFields, type FieldSchema } from "./field-controls";
import { equalDraftValue } from "./rebase-draft";
import { SectionAddCatalogModal } from "./section-add-catalog-modal";
import {
  friendlySectionTitle,

  starterDataForBlockType,
  type BlockElement,
  type BlockStyle,
  type BuiltinCanvaTemplate,
  type CarouselConfig,
  type FontFamilyKey,
  type HeroCarouselItem,
  type MediaUse,
  type NativeBoxOverride,
  type NativeImageOverride,
  type StudioBlock,
  type StudioDraft,
  type TextSlotStyle,
} from "./section-builder-types";

type Grant = { token: string; revisionId: string; expiresAt: string };

type CanvaStudioProps = {
  id: string;
  draft: StudioDraft;
  contentKind: string;
  locale: string;
  peerId?:string;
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
  canArchive?: boolean;
  initialSectionId?: string;
};

// Qué hace: extrae las imágenes registradas para un bloque desde la lista mediaUses del borrador.
// Para qué: conservar los textos alternativos y selecciones vigentes al guardar o actualizar la sección.
// Pasos: filtra por prefijo block:<id>: y construye el mapa relativo path -> ImageSelection.
// Cómo cambiarla: actualiza el prefijo si cambia la convención en MediaUse.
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

// Qué hace: filtra los campos editables permitidos por el esquema AJV del bloque antes de enviar al servidor.
// Para qué: impedir rechazos de validación al guardar datos modificados en cualquier tipo de sección.
// Pasos: ejecuta cleanFields y preserva document de rich-text cuando exista.
// Cómo cambiarla: agrega aquí otros subobjetos complejos que no deban limpiarse por FieldSchema.
function editableBlockData(type: string, data: Record<string, unknown>, schema: FieldSchema): Record<string, unknown> {
  return {
    ...(cleanFields(data, schema) as Record<string, unknown>),
    ...(type === "rich-text" && data.document ? { document: data.document } : {}),
  };
}

// Qué hace: genera una ruta sugerida cuando una página o artículo aún no tiene URL asignada.
// Para qué: permitir publicar con un clic sugiriendo una dirección amigable válida.
// Pasos: normaliza el título a slug y antepone el prefijo según idioma y tipo de contenido.
// Cómo cambiarla: modifica los prefijos de sección si cambian las rutas públicas.
function suggestedPath(title: string, kind: string, locale: string) {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-+|-+$/g, "") || "pagina";
  const prefix = locale === "en" ? "/en" : "";
  const section = kind === "ARTICLE" ? "/recursos"
    : kind === "PRACTICE_AREA" ? "/areas-de-practica"
    : kind === "PROFILE" ? "/abogados"
    : kind === "FAQ" ? "/preguntas-frecuentes" : "";
  return `${prefix}${section}/${slug}`;
}

// Qué hace: renderiza el estudio visual unificado tipo Canva para páginas, portadas de blog y artículos.
// Para qué: editar todo visualmente sin salir del lienzo, con barras limpias, Undo/Redo profundo y manejo directo por secciones.
// Pasos: coordina estado de la sección activa, vista previa iframe, historial, 3 pestañas izquierdas, barra contextual y barra inferior.
// Cómo cambiarla: extiende los eventos de postMessage o los controles del cajón de detalles según nuevas necesidades editoriales.
export function CanvaUnifiedVisualStudioWorkspace({
  id,
  draft,
  contentKind,
  locale,
  peerId, backHref,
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
  initialSectionId,
}: CanvaStudioProps) {
  const router = useRouter();
  const isHome = contentKind === "PAGE" && (publishedPath === "/" || publishedPath === "/en");
  const isArticle = contentKind === "ARTICLE";

  const [docTitle, setDocTitle] = useState(draft.title);
  const [editingTitle, setEditingTitle] = useState(false);
  const [docNotes, setDocNotes] = useState(draft.notes ?? "");

  const [blocks, setBlocks] = useState<StudioBlock[]>(draft.blocks);
  const [version, setVersion] = useState(draft.lockVersion);
  const [baseRevisionId, setBaseRevisionId] = useState(draft.baseRevisionId);
  const [livePublishedPath, setLivePublishedPath] = useState(publishedPath);
  const [livePendingPath, setLivePendingPath] = useState(pendingPath);
  const [publishedNow, setPublishedNow] = useState(isPublished);

  // código nuevo edizon
  useEffect(() => {
    setVersion(draft.lockVersion);
    setBaseRevisionId(draft.baseRevisionId);
    setLivePublishedPath(publishedPath);
    setLivePendingPath(pendingPath);
    setPublishedNow(isPublished);
  }, [draft.lockVersion, draft.baseRevisionId, publishedPath, pendingPath, isPublished]);

  // código nuevo edizon
  const syncDraftMutation = useCallback((update: {
    lockVersion?: number;
    pendingPath?: string | null;
    publishedPath?: string;
    published?: boolean;
    baseRevisionId?: string | null;
  }) => {
    if (typeof update.lockVersion === "number") setVersion(update.lockVersion);
    if (update.pendingPath !== undefined) setLivePendingPath(update.pendingPath);
    if (update.publishedPath !== undefined) setLivePublishedPath(update.publishedPath);
    if (typeof update.published === "boolean") setPublishedNow(update.published);
    if (update.baseRevisionId !== undefined) setBaseRevisionId(update.baseRevisionId);
  }, []);

  const initialBlock = (initialSectionId ? draft.blocks.find((b) => b.id === initialSectionId) : undefined) ?? draft.blocks[0];
  const [selectedId, setSelectedId] = useState<string>(initialBlock?.id ?? "");
  const current = blocks.find((b) => b.id === selectedId) ?? blocks[0];

  const [data, setData] = useState<Record<string, unknown>>(current?.data ?? {});
  const [variant, setVariant] = useState<string>(current?.variant ?? "");
  const [sectionName, setSectionName] = useState<string>(current?.sectionName ?? "");
  const [sectionNotes, setSectionNotes] = useState<string>(current?.notes ?? "");
  const [style, setStyle] = useState<BlockStyle | undefined>(current?.style);
  const [edits, setEdits] = useState<Record<string, string>>(current?.edits ?? {});
  const [pendingBackgroundSave, setPendingBackgroundSave] = useState<string | null>(null);
  const [elements, setElements] = useState<BlockElement[]>(current?.elements ?? []);
  const [textStyles, setTextStyles] = useState<Record<string, TextSlotStyle>>(current?.textStyles ?? {});
  const [iconOverrides, setIconOverrides] = useState<Record<string, string>>(current?.iconOverrides ?? {});
  const [imageOverrides, setImageOverrides] = useState<Record<string, NativeImageOverride>>(current?.imageOverrides ?? {});
  const [boxOverrides, setBoxOverrides] = useState<Record<string, NativeBoxOverride>>(current?.boxOverrides ?? {});
  const [choices, setChoices] = useState<Record<string, ImageSelection>>(() =>
    current && canReadMedia ? initialChoices(current.id, draft.mediaUses) : {},
  );
  const [choiceBaseline, setChoiceBaseline] = useState<Record<string, ImageSelection>>(choices);

  const [leftTab, setLeftTab] = useState<LeftDrawerTab>("elements");
  const [replaceImageTarget, setReplaceImageTarget] = useState<"element" | "section-bg" | "native-img" | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{ key: string; label: string; text: string; isButtonOrLink?: boolean; href?: string; childIconKey?: string } | null>(null);
  // código nuevo edizon
  const [selectedNativeImage, setSelectedNativeImage] = useState<{ key: string; label: string; src?: string } | null>(null);
  const [selectedIconSlot, setSelectedIconSlot] = useState<{ key: string; label: string } | null>(null);
  const [iconPickerSignal, setIconPickerSignal] = useState(0);
  const [selectedBox, setSelectedBox] = useState<{ key: string; label: string } | null>(null);
  const [selectedCarousel, setSelectedCarousel] = useState<"hero" | "section" | null>(null);
  const [clipboardElement, setClipboardElement] = useState<BlockElement | null>(null);

  // Siempre aislado a una única sección al abrir, como diapositiva de Canva.
  const [isolatedView, setIsolatedView] = useState(true);
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [zoomPct, setZoomPct] = useState(100);
  const [editMode, setEditMode] = useState(true);
  const [advanced,setAdvanced]=useState(false);
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    if(params.get("vista")==="1")setEditMode(false);
    if(params.has("restaurada"))setFeedback({state:"saved",message:"Revisión "+params.get("restaurada")+" restaurada como borrador. Pulsa Publicar para actualizar el sitio."});
  },[]);
  useEffect(()=>{
    function changeLanguage(event:MessageEvent){
      if(event.origin!==renderer || event.source!==iframeRef.current?.contentWindow || event.data?.type!=="cms:language")return;
      if(!peerId){setFeedback({state:"error",message:"Esta página todavía no tiene traducción."});return;}
      void changeLocale();
    }
    window.addEventListener("message",changeLanguage);
    return ()=>window.removeEventListener("message",changeLanguage);
  });

  const [liveSlots, setLiveSlots] = useState<{ key: string; label: string; text: string }[]>([]);
  const [liveIcons, setLiveIcons] = useState<{ key: string; label: string }[]>([]);
  const [liveMediaUrls, setLiveMediaUrls] = useState<Record<string, string>>({});

  const [feedback, setFeedback] = useState<{ state: "saving" | "saved" | "error"; message?: string }>();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [contentModalOpen, setContentModalOpen] = useState(false);
  const [modalFocusMode, setModalFocusMode] = useState<"default" | "hero-carousel">("default");
  const [showAddModal, setShowAddModal] = useState(false);
  const [insertAfterId, setInsertAfterId] = useState<string>();
  const [publishConfirm, setPublishConfirm] = useState<HTMLButtonElement>();
  const [removeTarget, setRemoveTarget] = useState<{ blockId: string; trigger: HTMLElement | null }>();
  const [mediaModal, setMediaModal] = useState<{ onPicked: (selection: ImageSelection) => void } | null>(null);
  // código nuevo edizon
  const [isPublishing, setIsPublishing] = useState(false);
  const [leaveConfirmTrigger, setLeaveConfirmTrigger] = useState<HTMLElement | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);
  const [reauthEmail, setReauthEmail] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const [reauthError, setReauthError] = useState<string | null>(null);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [localBackupBanner, setLocalBackupBanner] = useState<{ savedAt: number; snapshot: SectionSnapshot; sectionNotes?: string } | null>(null);
  const [canvasInnerWidth, setCanvasInnerWidth] = useState<number>(1200);

  const [previewGrant, setPreviewGrant] = useState<Grant>();
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [canvasVisible, setCanvasVisible] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [fallbackDoc, setFallbackDoc] = useState<PreviewDocument>();
  const [fallbackImages, setFallbackImages] = useState<Record<string, string>>({});

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const canvasMainRef = useRef<HTMLElement>(null);
  const detailsBtnRef = useRef<HTMLButtonElement>(null);
  const saving = useRef(false);
  const publishing = useRef(false);
  const previewPending = useRef<AbortController | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const prevIconKeysRef = useRef<string[]>([]);

  // HTML imports split a single authored section into several fragments. Only
  // offer sections with a real canvas target, plus any newly inserted blocks.
  const path = publishedPath?.replace(/^\/en(?=\/|$)/, "") || "/";
  const importedAnchors: Record<string, number[]> = {
    "/":[4,5,6,8], "/firma":[2,3,5], "/contacto":[], "/areas-de-practica":[],
    "/recursos":[2,4,5], "/privacidad":[2], "/preguntas-frecuentes":[2,5,6],
  };
  const practice = path.startsWith("/areas-de-practica/");
  const nativeSlots = practice ? [2,3] : importedAnchors[path];
  // Only the original unanchored import duplicates a native section.
  const duplicate = draft.blocks.find(row => !row.anchor && (
    (path === "/" && row.type === "videos" && ["Videos y entrevistas", "Videos and interviews"].includes(String(row.data.heading))) ||
    (path === "/contacto" && row.type === "contact-form" && ["Cuéntenos su caso", "Contact us"].includes(String(row.data.heading)))
  ));
  const visibleCatalogBlocks = blocks.filter(b => {
    if (!nativeSlots || !publishedPath || !draft.blocks.some(row => row.anchor?.startsWith("seccion-importada-"))) return true;
    if (b.anchor?.startsWith("seccion-importada-")) return nativeSlots.includes(Number(b.anchor.split("-").pop()));
    if (["nota-directorio","recursos-continuacion","press-title-continuacion"].includes(b.anchor ?? "")) return false;
    return b.id !== duplicate?.id && !(practice && b.anchor === "consulta");
  });
  const schemaLabels = Object.fromEntries(Object.entries(draft.schema).map(([k, v]) => [k, v.label]));

  const selectedElement = selectedElementId ? elements.find((e) => e.id === selectedElementId) : undefined;
  const selectedElementIndex = selectedElementId ? elements.findIndex((e) => e.id === selectedElementId) : -1;

  const dirty = current
    ? !equalDraftValue(data, current.data)
      || variant !== current.variant
      || (sectionName || "") !== (current.sectionName || "")
      || (sectionNotes || "") !== (current.notes || "")
      || !equalDraftValue(style ?? null, current.style ?? null)
      || !equalDraftValue(edits, current.edits ?? {})
      || !equalDraftValue(elements, current.elements ?? [])
      || !equalDraftValue(textStyles, current.textStyles ?? {})
      || !equalDraftValue(iconOverrides, current.iconOverrides ?? {})
      || !equalDraftValue(imageOverrides, current.imageOverrides ?? {})
      || !equalDraftValue(boxOverrides, current.boxOverrides ?? {})
      || !equalDraftValue(choices, choiceBaseline)
    : false;

  const spanishText = locale === "en" && current && dirty
    ? changedSpanishText(edits, current.edits) ?? changedSpanishText(data, current.data)
      ?? changedSpanishText(elements, current.elements)
    : undefined;

  const getCurrentSnapshot = useCallback((): SectionSnapshot | null => {
    if (!current) return null;
    return {
      blockId: current.id,
      sectionName: sectionName || undefined,
      notes: sectionNotes || undefined,
      locked: current.locked,
      variant,
      data,
      style,
      edits,
      elements,
      textStyles,
      iconOverrides,
      imageOverrides,
      boxOverrides,
    };
  }, [current, sectionName, sectionNotes, variant, data, style, edits, elements, textStyles, iconOverrides, imageOverrides, boxOverrides]);

  const restoreSnapshot = useCallback((snap: SectionSnapshot) => {
    setVariant(snap.variant);
    setSectionName(snap.sectionName ?? "");
    setSectionNotes(snap.notes ?? "");
    setData(snap.data);
    setStyle(snap.style);
    setEdits(snap.edits);
    setElements(snap.elements);
    setTextStyles(snap.textStyles);
    setIconOverrides(snap.iconOverrides);
    setImageOverrides(snap.imageOverrides);
    setBoxOverrides(snap.boxOverrides ?? {});
  }, []);

  // código nuevo edizon: limpia cualquier objeto seleccionado para mostrar de inmediato los controles del fondo de sección
  const clearSelectionToSection = useCallback(() => {
    setSelectedElementId(null);
    setSelectedSlot(null);
    setSelectedNativeImage(null);
    setSelectedIconSlot(null);
    setSelectedBox(null);
    setSelectedCarousel(null);
    if (renderer) {
      iframeRef.current?.contentWindow?.postMessage({ type: "cms:select-element", elementId: null }, renderer);
    }
  }, [renderer]);

  const history = useCanvaEditorHistory({
    onRestore: restoreSnapshot,
    onEscape: clearSelectionToSection,
    onCopy: () => {
      if (selectedElement) setClipboardElement(structuredClone(selectedElement));
    },
    onPaste: () => {
      if (!clipboardElement || !current) return;
      const snap = getCurrentSnapshot();
      if (snap) history.pushSnapshot(snap);
      const pasted: BlockElement = {
        ...structuredClone(clipboardElement),
        id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ...(clipboardElement.placement === "free"
          ? { xPct: Math.min(88, (clipboardElement.xPct ?? 10) + 4), yPct: Math.min(88, (clipboardElement.yPct ?? 12) + 4) }
          : {}),
      };
      setElements((prev) => [...prev, pasted]);
      setSelectedElementId(pasted.id);
    },
    onDuplicate: () => {
      if (!selectedElement) return;
      const snap = getCurrentSnapshot();
      if (snap) history.pushSnapshot(snap);
      const idx = elements.findIndex((x) => x.id === selectedElement.id);
      const copy: BlockElement = {
        ...structuredClone(selectedElement),
        id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ...(selectedElement.placement === "free"
          ? { xPct: Math.min(88, (selectedElement.xPct ?? 10) + 4), yPct: Math.min(88, (selectedElement.yPct ?? 12) + 4) }
          : {}),
      };
      setElements((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
      setSelectedElementId(copy.id);
    },
    onDeleteSelected: () => {
      if (!selectedElementId) return;
      const snap = getCurrentSnapshot();
      if (snap) history.pushSnapshot(snap);
      setElements((prev) => prev.filter((x) => x.id !== selectedElementId));
      setSelectedElementId(null);
    },
    onOpenLink: () => {
      if (selectedElement) setContentModalOpen(true);
    },
  });

  useGlobalCanvaShortcuts(history.bindKeyboardShortcuts, getCurrentSnapshot);

  const pushHistory = useCallback((mergeWindowMs = 0) => {
    const snap = getCurrentSnapshot();
    if (snap) history.pushSnapshot(snap, mergeWindowMs);
  }, [getCurrentSnapshot, history]);

  const loadSectionIntoState = useCallback((block: StudioBlock) => {
    setSelectedId(block.id);
    setData(block.data);
    setVariant(block.variant);
    setSectionName(block.sectionName ?? "");
    setSectionNotes(block.notes ?? "");
    setStyle(block.style);
    setEdits(block.edits ?? {});
    setElements(block.elements ?? []);
    setTextStyles(block.textStyles ?? {});
    setIconOverrides(block.iconOverrides ?? {});
    setImageOverrides(block.imageOverrides ?? {});
    setBoxOverrides(block.boxOverrides ?? {});
    setSelectedElementId(null);
    setSelectedSlot(null);
    setSelectedNativeImage(null);
    setSelectedIconSlot(null);
    setSelectedBox(null);
    setSelectedCarousel(null);
    setReplaceImageTarget(null);
    history.resetHistory();
    setLiveSlots([]);
    setLiveIcons([]);
    const imgs = canReadMedia ? initialChoices(block.id, draft.mediaUses) : {};
    setChoices(imgs);
    setChoiceBaseline(imgs);
    setFeedback(undefined);
  }, [canReadMedia, draft.mediaUses, history]);

  const fetchImageAsLiveUrl = useCallback((mediaId: string) => {
    if (!canReadMedia || !mediaId || liveMediaUrls[mediaId]) return;
    void fetch(`/api/admin/media/${encodeURIComponent(mediaId)}/file`)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!blob) return;
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setLiveMediaUrls((prev) => ({ ...prev, [mediaId]: reader.result as string }));
          }
        };
        reader.readAsDataURL(blob);
      })
      .catch(() => undefined);
  }, [canReadMedia, liveMediaUrls]);

  const registerImageChoice = useCallback((path: string, selection: ImageSelection) => {
    setChoices((prev) => ({ ...prev, [path]: selection }));
    fetchImageAsLiveUrl(selection.mediaId);
  }, [fetchImageAsLiveUrl]);

  const clearImageChoice = useCallback((path: string) => {
    setChoices((prev) => {
      const next = { ...prev };
      delete next[path];
      return next;
    });
  }, []);

  const loadPreview = useCallback(async () => {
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
        // código nuevo edizon
        if (issued.status === 401) setReauthOpen(true);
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
        setCanvasVisible(false);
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
    } catch (err) {
      if (controller.signal.aborted) return;
      setPreviewLoading(false);
      setPreviewError(err instanceof Error ? err.message : "No se pudo cargar la vista previa.");
    }
  }, [id, renderer]);

  useEffect(() => {
    void loadPreview();
    return () => {
      previewPending.current?.abort();
      clearTimeout(refreshTimer.current);
    };
  }, [loadPreview]);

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

  // Guardar reemplaza el objeto del bloque, pero solo un cambio de sección debe mover el foco.
  const focusedBlockId = current?.id;
  useEffect(() => {
    if (!focusedBlockId) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("seccion") === focusedBlockId) return;
    url.searchParams.set("seccion", focusedBlockId);
    window.history.replaceState(null, "", url);
  }, [focusedBlockId]);

  useEffect(() => {
    if (!renderer || !previewReady || !focusedBlockId) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    // código nuevo edizon: en vista previa muestra la página completa sin aislamiento ni herramientas
    win.postMessage({ type: "cms:toggle-edit-mode", enabled: editMode }, renderer);
    if (editMode && isolatedView) {
      win.postMessage({ type: "cms:focus-section", blockId: focusedBlockId }, renderer);
    } else if (!editMode) {
      win.postMessage({ type: "cms:focus-section", blockId: null }, renderer);
    } else {
      win.postMessage({ type: "cms:focus-section", blockId: null }, renderer);
      win.postMessage({ type: "cms:highlight-block", blockId: focusedBlockId }, renderer);
    }
  }, [renderer, previewReady, focusedBlockId, isolatedView, editMode]);

  // Sincronización continua en vivo con el lienzo del iframe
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

    win.postMessage({
      type: "cms:live-elements",
      blockId: current.id,
      elements,
      liveMedia: liveMediaUrls,
    }, renderer);

    // código nuevo edizon: sincronización completa (incluye restaurar texto original o quitar llaves borradas tras Ctrl+Z / Ctrl+Y y recalcular al cambiar dispositivo)
    const sendSyncOverrides = () => {
      win.postMessage({
        type: "cms:sync-overrides",
        blockId: current.id,
        edits,
        textStyles,
        imageOverrides,
        boxOverrides,
        liveMedia: liveMediaUrls,
      }, renderer);
    };
    sendSyncOverrides();
    const resyncTimer = window.setTimeout(sendSyncOverrides, 120);

    const iconKeysNow = Object.keys(iconOverrides);
    for (const icKey of new Set([...prevIconKeysRef.current, ...iconKeysNow])) {
      win.postMessage({ type: "cms:patch-icon", blockId: current.id, key: icKey, icon: iconOverrides[icKey] ?? "" }, renderer);
    }
    prevIconKeysRef.current = iconKeysNow;
    return () => window.clearTimeout(resyncTimer);
  }, [renderer, previewReady, current, data, style, variant, edits, elements, textStyles, iconOverrides, imageOverrides, boxOverrides, liveMediaUrls, selectedElementId, viewport]);

  // código nuevo edizon
  const writeLocalBackup = useCallback(() => {
    if (!current || !canWrite || typeof window === "undefined") return;
    const snap = getCurrentSnapshot();
    if (!snap) return;
    try {
      window.localStorage.setItem(
        `cms-draft-backup:${id}:${current.id}`,
        JSON.stringify({ savedAt: Date.now(), snapshot: snap, sectionNotes }),
      );
    } catch {
      // Ignora cuota llena de almacenamiento local
    }
  }, [canWrite, current, getCurrentSnapshot, id, sectionNotes]);

  const clearLocalBackup = useCallback((blockId?: string) => {
    const targetId = blockId ?? current?.id;
    if (!targetId || typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(`cms-draft-backup:${id}:${targetId}`);
    } catch {
      // Ignora restricciones de almacenamiento local
    }
  }, [current?.id, id]);

  useEffect(() => {
    if (!dirty || !canWrite) return;
    const timer = window.setTimeout(() => writeLocalBackup(), 400);
    return () => window.clearTimeout(timer);
  }, [dirty, canWrite, writeLocalBackup]);

  useEffect(() => {
    if (!current || !canWrite || typeof window === "undefined") {
      setLocalBackupBanner(null);
      return;
    }
    try {
      const raw = window.localStorage.getItem(`cms-draft-backup:${id}:${current.id}`);
      if (!raw) {
        setLocalBackupBanner(null);
        return;
      }
      const parsed = JSON.parse(raw) as { savedAt?: number; snapshot?: SectionSnapshot; sectionNotes?: string };
      if (!parsed?.snapshot || parsed.snapshot.blockId !== current.id) {
        setLocalBackupBanner(null);
        return;
      }
      const unchanged = equalDraftValue(parsed.snapshot.data, current.data)
        && parsed.snapshot.variant === current.variant
        && (parsed.snapshot.sectionName || "") === (current.sectionName || "")
        && (parsed.snapshot.notes || "") === (current.notes || "")
        && equalDraftValue(parsed.snapshot.style ?? null, current.style ?? null)
        && equalDraftValue(parsed.snapshot.edits, current.edits ?? {})
        && equalDraftValue(parsed.snapshot.elements, current.elements ?? [])
        && equalDraftValue(parsed.snapshot.textStyles, current.textStyles ?? {})
        && equalDraftValue(parsed.snapshot.iconOverrides, current.iconOverrides ?? {})
        && equalDraftValue(parsed.snapshot.imageOverrides, current.imageOverrides ?? {})
        && equalDraftValue(parsed.snapshot.boxOverrides ?? {}, current.boxOverrides ?? {});
      if (unchanged) {
        clearLocalBackup(current.id);
        setLocalBackupBanner(null);
        return;
      }
      setLocalBackupBanner({
        savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : Date.now(),
        snapshot: parsed.snapshot,
        sectionNotes: parsed.sectionNotes,
      });
    } catch {
      setLocalBackupBanner(null);
    }
  }, [canWrite, clearLocalBackup, current, id]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      writeLocalBackup();
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty, writeLocalBackup]);

  useEffect(() => {
    const el = canvasMainRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (typeof w === "number" && w > 0) setCanvasInnerWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!detailsOpen && !mediaModal && !conflictOpen && !reauthOpen) return;
    function onModalEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (reauthOpen) { setReauthOpen(false); return; }
      if (conflictOpen) { setConflictOpen(false); return; }
      if (mediaModal) { setMediaModal(null); return; }
      if (detailsOpen) {
        setDetailsOpen(false);
        detailsBtnRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onModalEscape);
    return () => window.removeEventListener("keydown", onModalEscape);
  }, [conflictOpen, detailsOpen, mediaModal, reauthOpen]);

  const updateMeta = useCallback(async (patch: { title?: string; notes?: string }): Promise<number | null> => {
    try {
      const response = await fetch(`/api/admin/drafts/${id}/meta`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lockVersion: version, ...patch }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 401) {
        writeLocalBackup();
        setReauthOpen(true);
        throw new Error("Tu sesión expiró. Vuelve a iniciar sesión para guardar.");
      }
      if (response.status === 409) {
        writeLocalBackup();
        setConflictOpen(true);
        throw new Error("El borrador cambió en otra pestaña o sesión.");
      }
      if (!response.ok) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudieron guardar los detalles.");
      }
      setVersion(result.lockVersion);
      if (typeof result.title === "string") setDocTitle(result.title);
      if (typeof result.notes === "string") setDocNotes(result.notes);
      setFeedback({ state: "saved", message: "Detalles actualizados." });
      return typeof result.lockVersion === "number" ? result.lockVersion : null;
    } catch (err) {
      setFeedback({ state: "error", message: err instanceof Error ? err.message : "Error al guardar detalles." });
      return null;
    }
  }, [id, version, writeLocalBackup]);

  // código nuevo edizon: guarda cambios actuales y devuelve si se completó para permitir cambiar de sección sin perder ediciones
  async function changeLocale(){
    if(dirty && !(await saveCurrentSection())) return;
    await new Promise(resolve=>setTimeout(resolve,50));
    window.location.assign("/borradores/"+peerId+(editMode?"":"?vista=1"));
  }

  const supportsVersions = contentKind === "PAGE" || isArticle;
  const saveCurrentSection = useCallback(async (
    mode: "manual" | "keepTarget" | "backgroundText" = "manual",
    overrideLockVersion?: number,
  ): Promise<boolean> => {
    if (spanishText) return false;
    if (!current || saving.current || feedback?.state === "saving") return false;
    const def = draft.schema[current.type];
    if (!def) return false;
    saving.current = true;
    setFeedback({ state: "saving", message: "Guardando cambios…" });

    try {
      async function saveVersion(lockVersion: number) {
        const response = await fetch(`/api/admin/drafts/${id}/revisions`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lockVersion }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.sequence) {
          throw new Error(result?.message || "Vuelve a intentar guardar la versión.");
        }
        setFeedback({ state: "saved", message: result.repeated
          ? `La versión ${result.sequence} ya contiene estos cambios.`
          : `Versión ${result.sequence} guardada en el historial como borrador.` });
      }
      if (mode === "manual" && supportsVersions && !dirty) {
        await saveVersion(version);
        return true;
      }
      const payloadStyle = style && Object.keys(style).length ? style : null;
      const response = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(current.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: editableBlockData(current.type, data, def.data),
          variant,
          sectionName: sectionName.trim() || null,
          notes: sectionNotes.trim() || null,
          style: payloadStyle,
          edits: Object.keys(edits).length ? edits : null,
          elements: elements.length ? elements : null,
          textStyles: Object.keys(textStyles).length ? textStyles : null,
          iconOverrides: Object.keys(iconOverrides).length ? iconOverrides : null,
          imageOverrides: Object.keys(imageOverrides).length ? imageOverrides : null,
          boxOverrides: Object.keys(boxOverrides).length ? boxOverrides : null,
          lockVersion: overrideLockVersion ?? version,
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
      if (response.status === 401) {
        writeLocalBackup();
        setReauthOpen(true);
        throw new Error("Tu sesión expiró. Inicia sesión en la ventana emergente para guardar sin perder cambios.");
      }
      if (response.status === 409) {
        writeLocalBackup();
        setConflictOpen(true);
        throw new Error("Otro cambio más reciente modificó esta página. Usa las opciones de rescate.");
      }
      if (!response.ok || !result?.block) {
        throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo guardar esta sección.");
      }
      const savedBlock = result.block as StudioBlock;
      setBlocks((prev) => prev.map((b) => (b.id === savedBlock.id ? savedBlock : b)));
      setVersion(result.lockVersion);
      clearLocalBackup(savedBlock.id);
      setLocalBackupBanner(null);
      if (mode === "manual") {
        setData(savedBlock.data);
        setVariant(savedBlock.variant);
        setSectionName(savedBlock.sectionName ?? "");
        setSectionNotes(savedBlock.notes ?? "");
        setStyle(savedBlock.style);
        setEdits(savedBlock.edits ?? {});
        setElements(savedBlock.elements ?? []);
        setTextStyles(savedBlock.textStyles ?? {});
        setIconOverrides(savedBlock.iconOverrides ?? {});
        setImageOverrides(savedBlock.imageOverrides ?? {});
        setBoxOverrides(savedBlock.boxOverrides ?? {});
        setChoiceBaseline(choices);
      }
      if (mode === "manual" && supportsVersions) {
        await saveVersion(result.lockVersion);
      } else if (mode === "backgroundText") {
        setFeedback(undefined);
      } else {
        setFeedback({ state: "saved", message: "Sección guardada correctamente." });
        void loadPreview();
        router.refresh();
      }
      return true;
    } catch (cause) {
      writeLocalBackup();
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo guardar." });
      return false;
    } finally {
      saving.current = false;
    }
  }, [dirty, supportsVersions, spanishText, current, feedback?.state, draft.schema, style, id, data, variant, sectionName, sectionNotes, edits, elements, textStyles, iconOverrides, imageOverrides, boxOverrides, version, baseRevisionId, choices, clearLocalBackup, writeLocalBackup, loadPreview, router]);

  useEffect(() => {
    if (!pendingBackgroundSave || feedback?.state === "saving") return;
    setPendingBackgroundSave(null);
    if (canWrite && dirty && current?.id === pendingBackgroundSave) {
      void saveCurrentSection("backgroundText");
    }
  }, [pendingBackgroundSave, feedback?.state, canWrite, dirty, current?.id, saveCurrentSection]);

  async function addNewSection(
    type: string,
    initialVariant: string,
    customPayload?: { style?: BlockStyle; data?: Record<string, unknown>; elements?: BlockElement[]; sectionName?: string },
  ) {
    if (saving.current) return;
    saving.current = true;
    setShowAddModal(false);
    setFeedback({ state: "saving", message: "Creando sección…" });
    try {
      const starterData = customPayload?.data ?? starterDataForBlockType(type);
      const response = await fetch(`/api/admin/drafts/${id}/blocks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          variant: initialVariant,
          data: starterData,
          ...(customPayload?.style ? { style: customPayload.style } : {}),
          ...(customPayload?.elements ? { elements: customPayload.elements } : {}),
          ...(customPayload?.sectionName ? { sectionName: customPayload.sectionName } : {}),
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
      setFeedback({ state: "saved", message: "Nueva sección creada y lista para editar." });
      void loadPreview();
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo crear la sección." });
    } finally {
      saving.current = false;
    }
  }

  async function changeStructure(blockId: string, operation: string, payload: Record<string, unknown>, successMsg: string) {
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

  // código nuevo edizon
  async function handlePublish() {
    if (publishing.current) return;
    publishing.current = true;
    setIsPublishing(true);
    setPublishConfirm(undefined);
    const targetPath = livePendingPath ?? livePublishedPath ?? suggestedPath(docTitle, contentKind, locale);
    setFeedback({ state: "saving", message: "Publicando cambios…" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, lockVersion: version, baseRevisionId, path: targetPath }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 401) {
        writeLocalBackup();
        setReauthOpen(true);
        throw new Error("Tu sesión expiró. Inicia sesión de nuevo para publicar.");
      }
      if (response.status === 409) {
        writeLocalBackup();
        setConflictOpen(true);
        throw new Error("Otro cambio reciente modificó este borrador.");
      }
      if (!response.ok) throw new Error(typeof result?.message === "string" ? result.message : "No se pudo publicar.");
      setVersion(result.lockVersion);
      if (result.revisionId) setBaseRevisionId(result.revisionId);
      setLivePublishedPath(result.path ?? targetPath);
      setLivePendingPath(null);
      setPublishedNow(true);
      setFeedback({ state: "saved", message: "¡Publicado! Los cambios ya están en vivo." });
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo publicar." });
    } finally {
      publishing.current = false;
      setIsPublishing(false);
    }
  }

  const updateElementById = useCallback((elementId: string, patch: Partial<BlockElement>, mergeMs = 200) => {
    pushHistory(mergeMs);
    setElements((prev) => prev.map((item) => (item.id === elementId ? { ...item, ...patch } : item)));
  }, [pushHistory]);

  const removeElementById = useCallback((elementId: string) => {
    pushHistory();
    setElements((prev) => prev.filter((item) => item.id !== elementId));
    setSelectedElementId((prev) => (prev === elementId ? null : prev));
  }, [pushHistory]);

  const layerActionForElement = useCallback((elementId: string, action: "z-up" | "z-down" | "z-front" | "z-back") => {
    pushHistory();
    setElements((prev) => prev.map((item) => {
      if (item.id !== elementId) return item;
      const z = item.zIndex ?? 12;
      if (action === "z-front") return { ...item, zIndex: 30 };
      if (action === "z-back") return { ...item, zIndex: 0 };
      if (action === "z-up") return { ...item, zIndex: Math.min(30, z + 2) };
      return { ...item, zIndex: Math.max(0, z - 2) };
    }));
  }, [pushHistory]);

  // código nuevo edizon
  const handleDetachBackground = useCallback(() => {
    if (!current) return;
    if (selectedNativeImage) {
      const key = selectedNativeImage.key;
      const overrideId = imageOverrides[key]?.imageId;
      const rawSrc = selectedNativeImage.src ?? "";
      const apiMatch = rawSrc.match(/\/api\/(?:admin\/)?media\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/file/i);
      const mediaUuid = overrideId || apiMatch?.[1];
      let resolvedUrl = "";
      if (!mediaUuid && rawSrc) {
        try {
          const parsed = new URL(rawSrc, renderer || window.location.origin);
          if (parsed.pathname === "/_next/image" && parsed.searchParams.get("url")) {
            resolvedUrl = parsed.searchParams.get("url") || "";
          } else if (parsed.origin === (renderer || window.location.origin)) {
            resolvedUrl = `${parsed.pathname}${parsed.search}`;
          } else if (/^https?:$/i.test(parsed.protocol)) {
            resolvedUrl = parsed.href;
          }
        } catch {
          resolvedUrl = rawSrc.startsWith("/") ? rawSrc : "";
        }
      }
      if (!mediaUuid && !resolvedUrl) {
        setFeedback({ state: "error", message: "Esta imagen no tiene una ruta válida para separarse." });
        return;
      }
      pushHistory();
      const newEl: BlockElement = {
        id: `el-${Date.now().toString(36)}`,
        type: "image",
        placement: "free",
        xPct: 52,
        yPct: 12,
        widthPct: 36,
        heightPx: 260,
        zIndex: 8,
        ...(mediaUuid ? { imageId: mediaUuid } : { imageUrl: resolvedUrl }),
        alt: selectedNativeImage.label,
        imageFit: "cover",
        borderRadius: 14,
      };
      const nextIdx = elements.length;
      setElements((prev) => [...prev, newEl]);
      if (mediaUuid) {
        registerImageChoice(`elements.${nextIdx}.imageId`, { mediaId: mediaUuid, mode: "inherit" });
      }
      setImageOverrides((prev) => ({
        ...prev,
        [key]: { ...(prev[key] ?? {}), hidden: true },
      }));
      setSelectedElementId(newEl.id);
      setSelectedNativeImage(null);
      setFeedback({ state: "saved", message: "Imagen separada como libre: ya puedes moverla y cambiarle el tamaño." });
      return;
    }

    const bgId = style?.backgroundImageId || (typeof data.imageId === "string" ? data.imageId : undefined);
    if (!bgId) return;
    pushHistory();
    const newEl: BlockElement = {
      id: `el-${Date.now().toString(36)}`,
      type: "image",
      placement: "free",
      xPct: 52,
      yPct: 12,
      widthPct: 40,
      heightPx: 280,
      zIndex: 6,
      imageId: bgId,
      imageFit: "cover",
      borderRadius: 14,
    };
    const nextIdx = elements.length;
    setElements((prev) => [...prev, newEl]);
    registerImageChoice(`elements.${nextIdx}.imageId`, { mediaId: bgId, mode: "inherit" });
    if (style?.backgroundImageId) {
      setStyle((prev) => {
        if (!prev) return prev;
        const { backgroundImageId: _rm, ...rest } = prev;
        return rest;
      });
      clearImageChoice("style.backgroundImageId");
    } else if (typeof data.imageId === "string") {
      setData((prev) => {
        const { imageId: _rm, ...rest } = prev;
        return rest;
      });
      clearImageChoice("imageId");
    }
    setSelectedElementId(newEl.id);
    setSelectedNativeImage(null);
    setFeedback({ state: "saved", message: "Imagen separada del fondo: ya puedes moverla y cambiarle el tamaño." });
  }, [current, selectedNativeImage, imageOverrides, renderer, style, data, elements.length, pushHistory, registerImageChoice, clearImageChoice]);

  const handleSetElementAsBackground = useCallback((el: BlockElement) => {
    if (!el.imageId) return;
    pushHistory();
    setStyle((prev) => ({ ...(prev ?? {}), backgroundImageId: el.imageId }));
    registerImageChoice("style.backgroundImageId", { mediaId: el.imageId, mode: "decorative" });
    setElements((prev) => prev.filter((item) => item.id !== el.id));
    setSelectedElementId(null);
  }, [pushHistory, registerImageChoice]);

  // Escuchar eventos postMessage desde el lienzo del iframe
  useEffect(() => {
    if (!renderer) return;
    function onMessage(event: MessageEvent) {
      if (event.origin !== renderer) return;
      const msg = event.data as Record<string, unknown> | null;
      if (!msg || typeof msg !== "object") return;
      const type = msg.type as string;

      if (type === "cms:preview-ready") { setPreviewReady(true); return; }
      if (type === "cms:section-focused" && event.source === iframeRef.current?.contentWindow) {
        if (msg.blockId === current?.id || msg.blockId === null) setCanvasVisible(true);
        return;
      }
      if (type === "cms:block-texts" && msg.blockId === current?.id && Array.isArray(msg.items)) {
        setLiveSlots(msg.items as { key: string; label: string; text: string }[]);
        return;
      }
      if (type === "cms:block-icons" && msg.blockId === current?.id && Array.isArray(msg.items)) {
        setLiveIcons(msg.items as { key: string; label: string }[]);
        return;
      }
      if (type === "cms:commit-background-text" && current && msg.blockId === current.id &&
          event.source === iframeRef.current?.contentWindow && typeof msg.key === "string" && typeof msg.value === "string") {
        const { key, value } = msg;
        setEdits((prev) => ({ ...prev, [key]: value }));
        setPendingBackgroundSave(current.id);
        return;
      }
      if (type === "cms:inline-slot-edit" && msg.blockId === current?.id && typeof msg.key === "string" && typeof msg.value === "string") {
        pushHistory(450);
        setEdits((prev) => ({ ...prev, [msg.key as string]: msg.value as string }));
        return;
      }
      if (type === "cms:element-text-edit" && msg.blockId === current?.id && typeof msg.elementId === "string" && typeof msg.text === "string") {
        updateElementById(msg.elementId, { text: msg.text }, 450);
        return;
      }
      if (type === "cms:select-element" && msg.blockId === current?.id && typeof msg.elementId === "string") {
        setSelectedElementId(msg.elementId);
        setSelectedSlot(null);
        setSelectedNativeImage(null);
        setSelectedIconSlot(null);
        setSelectedBox(null);
        setSelectedCarousel(null);
        return;
      }
      if (type === "cms:select-slot" && msg.blockId === current?.id) {
        setSelectedElementId(null);
        setSelectedNativeImage(null);
        setSelectedIconSlot(null);
        setSelectedBox(null);
        setSelectedCarousel(null);
        setSelectedSlot(msg.slotKey ? {
          key: String(msg.slotKey),
          label: String(msg.label || "Texto"),
          text: String(msg.text || ""),
          isButtonOrLink: Boolean(msg.isButtonOrLink),
          href: typeof msg.href === "string" ? msg.href : undefined,
          childIconKey: typeof msg.childIconKey === "string" ? msg.childIconKey : undefined,
        } : null);
        return;
      }
      if (type === "cms:select-icon" && msg.blockId === current?.id && typeof msg.iconKey === "string") {
        setSelectedElementId(null);
        setSelectedSlot(null);
        setSelectedNativeImage(null);
        setSelectedBox(null);
        setSelectedCarousel(null);
        setSelectedIconSlot({ key: msg.iconKey, label: String(msg.label || "Icono") });
        return;
      }
      if (type === "cms:open-icon-picker" && msg.blockId === current?.id && typeof msg.iconKey === "string") {
        setSelectedElementId(null);
        setSelectedSlot(null);
        setSelectedNativeImage(null);
        setSelectedBox(null);
        setSelectedCarousel(null);
        setSelectedIconSlot({ key: msg.iconKey, label: String(msg.label || "Icono") });
        setIconPickerSignal((n) => n + 1);
        return;
      }
      if (type === "cms:select-native-image" && msg.blockId === current?.id && typeof msg.imgKey === "string") {
        setSelectedElementId(null);
        setSelectedSlot(null);
        setSelectedIconSlot(null);
        setSelectedBox(null);
        setSelectedCarousel(null);
        // código nuevo edizon
        setSelectedNativeImage({
          key: msg.imgKey,
          label: String(msg.label || "Imagen"),
          src: typeof msg.src === "string" ? msg.src : undefined,
        });
        return;
      }
      if (type === "cms:select-box" && msg.blockId === current?.id && typeof msg.boxKey === "string") {
        setSelectedElementId(null);
        setSelectedSlot(null);
        setSelectedIconSlot(null);
        setSelectedNativeImage(null);
        setSelectedCarousel(null);
        setSelectedBox({ key: msg.boxKey, label: String(msg.label || "Panel") });
        return;
      }
      if (type === "cms:select-carousel" && msg.blockId === current?.id) {
        setSelectedElementId(null);
        setSelectedSlot(null);
        setSelectedIconSlot(null);
        setSelectedNativeImage(null);
        setSelectedBox(null);
        setSelectedCarousel(msg.target === "hero" ? "hero" : "section");
        return;
      }
      if (type === "cms:open-carousel-editor" && msg.blockId === current?.id) {
        setSelectedElementId(null);
        setSelectedSlot(null);
        setSelectedIconSlot(null);
        setSelectedNativeImage(null);
        setSelectedBox(null);
        setSelectedCarousel(msg.target === "hero" ? "hero" : "section");
        setModalFocusMode(msg.target === "hero" ? "hero-carousel" : "default");
        setContentModalOpen(true);
        return;
      }
      if (type === "cms:request-replace-native-image" && msg.blockId === current?.id && typeof msg.imgKey === "string") {
        setSelectedElementId(null);
        setSelectedSlot(null);
        setSelectedIconSlot(null);
        setSelectedBox(null);
        setSelectedCarousel(null);
        setSelectedNativeImage({ key: msg.imgKey, label: "Imagen" });
        setReplaceImageTarget("native-img");
        setAdvanced(true);setLeftTab("uploads");
        return;
      }
      if (type === "cms:slot-updated" && msg.blockId === current?.id && typeof msg.slotKey === "string") {
        pushHistory(200);
        const sKey = msg.slotKey;
        setTextStyles((prev) => ({
          ...prev,
          [sKey]: {
            ...(prev[sKey] ?? {}),
            ...(typeof msg.tx === "number" ? { tx: msg.tx } : {}),
            ...(typeof msg.ty === "number" ? { ty: msg.ty } : {}),
            ...(typeof msg.widthPx === "number" ? { widthPx: msg.widthPx } : {}),
            ...(typeof msg.heightPx === "number" ? { heightPx: msg.heightPx } : {}),
            ...(typeof msg.rotation === "number" ? { rotation: msg.rotation } : {}),
            ...(typeof msg.zIndex === "number" ? { zIndex: msg.zIndex } : {}),
          },
        }));
        return;
      }
      if (type === "cms:native-image-updated" && msg.blockId === current?.id && typeof msg.imgKey === "string") {
        pushHistory(200);
        const mKey = msg.imgKey;
        setImageOverrides((prev) => ({
          ...prev,
          [mKey]: {
            ...(prev[mKey] ?? {}),
            ...(typeof msg.tx === "number" ? { tx: msg.tx } : {}),
            ...(typeof msg.ty === "number" ? { ty: msg.ty } : {}),
            ...(typeof msg.widthPx === "number" ? { widthPx: msg.widthPx } : {}),
            ...(typeof msg.heightPx === "number" ? { heightPx: msg.heightPx } : {}),
            ...(typeof msg.rotation === "number" ? { rotation: msg.rotation } : {}),
            ...(typeof msg.zIndex === "number" ? { zIndex: msg.zIndex } : {}),
          },
        }));
        return;
      }
      if (type === "cms:box-updated" && msg.blockId === current?.id && typeof msg.boxKey === "string") {
        pushHistory(200);
        const bKey = msg.boxKey;
        setBoxOverrides((prev) => ({
          ...prev,
          [bKey]: {
            ...(prev[bKey] ?? {}),
            ...(typeof msg.tx === "number" ? { tx: msg.tx } : {}),
            ...(typeof msg.ty === "number" ? { ty: msg.ty } : {}),
            ...(typeof msg.widthPx === "number" ? { widthPx: msg.widthPx } : {}),
            ...(typeof msg.heightPx === "number" ? { heightPx: msg.heightPx } : {}),
            ...(typeof msg.rotation === "number" ? { rotation: msg.rotation } : {}),
            ...(typeof msg.zIndex === "number" ? { zIndex: msg.zIndex } : {}),
          },
        }));
        return;
      }
      if (type === "cms:section-resize-height" && msg.blockId === current?.id && typeof msg.minHeightPx === "number") {
        pushHistory(300);
        setStyle((prev) => ({ ...(prev ?? {}), minHeightPx: msg.minHeightPx as number }));
        return;
      }
      if (type === "cms:element-updated" && msg.blockId === current?.id && typeof msg.elementId === "string") {
        updateElementById(msg.elementId, {
          ...(typeof msg.xPct === "number" ? { xPct: msg.xPct } : {}),
          ...(typeof msg.yPct === "number" ? { yPct: msg.yPct } : {}),
          ...(typeof msg.widthPct === "number" ? { widthPct: msg.widthPct } : {}),
          ...(typeof msg.heightPx === "number" ? { heightPx: msg.heightPx } : {}),
          ...(typeof msg.rotation === "number" ? { rotation: msg.rotation } : {}),
        });
        return;
      }
      if (type === "cms:element-action" && msg.blockId === current?.id && typeof msg.elementId === "string" && typeof msg.action === "string") {
        const elId = msg.elementId;
        if (msg.action === "z-up" || msg.action === "z-down" || msg.action === "z-front" || msg.action === "z-back") {
          layerActionForElement(elId, msg.action);
        } else if (msg.action === "toggle-lock") {
          const target = elements.find((x) => x.id === elId);
          if (target) updateElementById(elId, { locked: !target.locked });
        } else if (msg.action === "duplicate") {
          const idx = elements.findIndex((x) => x.id === elId);
          if (idx >= 0) {
            pushHistory();
            const src = elements[idx];
            const copy: BlockElement = { ...structuredClone(src), id: `el-${Date.now().toString(36)}` };
            setElements((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
            setSelectedElementId(copy.id);
          }
        } else if (msg.action === "remove") {
          removeElementById(elId);
        }
        return;
      }
      if (type === "cms:context-action" && typeof msg.blockId === "string" && typeof msg.action === "string") {
        const action = msg.action;
        const elId = typeof msg.elementId === "string" ? msg.elementId : undefined;
        if (action === "copy" && elId) {
          const found = elements.find((x) => x.id === elId);
          if (found) setClipboardElement(structuredClone(found));
        } else if (action === "paste" && clipboardElement) {
          pushHistory();
          const pasted: BlockElement = {
            ...structuredClone(clipboardElement),
            id: `el-${Date.now().toString(36)}`,
            ...(clipboardElement.placement === "free" ? { xPct: Math.min(88, (clipboardElement.xPct ?? 12) + 4), yPct: Math.min(88, (clipboardElement.yPct ?? 12) + 4) } : {}),
          };
          setElements((prev) => [...prev, pasted]);
          setSelectedElementId(pasted.id);
        } else if (action === "duplicate" && elId) {
          const idx = elements.findIndex((x) => x.id === elId);
          if (idx >= 0) {
            pushHistory();
            const src = elements[idx];
            const copy: BlockElement = { ...structuredClone(src), id: `el-${Date.now().toString(36)}` };
            setElements((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
            setSelectedElementId(copy.id);
          }
        } else if (action === "toggle-lock" && elId) {
          const t = elements.find((x) => x.id === elId);
          if (t) updateElementById(elId, { locked: !t.locked });
        } else if (action === "link" && elId) {
          setSelectedElementId(elId);
          setContentModalOpen(true);
        } else if ((action === "z-front" || action === "z-back" || action === "z-up" || action === "z-down") && elId) {
          layerActionForElement(elId, action);
        } else if (action.startsWith("align-") && elId) {
          const dir = action.slice(6);
          const posPatch: Partial<BlockElement> =
            dir === "left" ? { xPct: 4 }
            : dir === "center" ? { xPct: 30 }
            : dir === "right" ? { xPct: 62 }
            : dir === "top" ? { yPct: 6 }
            : dir === "middle" ? { yPct: 40 }
            : { yPct: 72 };
          updateElementById(elId, posPatch);
        } else if (action === "set-as-background" && elId) {
          const el = elements.find((x) => x.id === elId);
          if (el) handleSetElementAsBackground(el);
        } else if (action === "detach-background") {
          handleDetachBackground();
        } else if (action === "remove" && elId) {
          removeElementById(elId);
        } else if (action === "clear-slot-style" && typeof msg.slotKey === "string") {
          pushHistory();
          const sKey = msg.slotKey;
          setTextStyles((prev) => {
            const next = { ...prev };
            delete next[sKey];
            return next;
          });
          if (renderer && current) iframeRef.current?.contentWindow?.postMessage({ type: "cms:patch-slot-style", blockId: current.id, key: sKey, style: null }, renderer);
        } else if (action === "slot-z-up" && typeof msg.slotKey === "string") {
          pushHistory();
          const sKey = msg.slotKey;
          setTextStyles((prev) => ({ ...prev, [sKey]: { ...(prev[sKey] ?? {}), zIndex: Math.min(30, (prev[sKey]?.zIndex ?? 5) + 4) } }));
        } else if (action === "slot-z-down" && typeof msg.slotKey === "string") {
          pushHistory();
          const sKey = msg.slotKey;
          setTextStyles((prev) => ({ ...prev, [sKey]: { ...(prev[sKey] ?? {}), zIndex: Math.max(0, (prev[sKey]?.zIndex ?? 5) - 4) } }));
        } else if (action === "slot-reset-pos" && typeof msg.slotKey === "string") {
          pushHistory();
          const sKey = msg.slotKey;
          setTextStyles((prev) => ({ ...prev, [sKey]: { ...(prev[sKey] ?? {}), tx: 0, ty: 0, rotation: 0 } }));
        } else if (action === "slot-hide" && typeof msg.slotKey === "string") {
          pushHistory();
          const sKey = msg.slotKey;
          setTextStyles((prev) => ({ ...prev, [sKey]: { ...(prev[sKey] ?? {}), hidden: true } }));
          setSelectedSlot(null);
        } else if (action === "img-replace" && typeof msg.imgKey === "string") {
          setSelectedNativeImage({ key: msg.imgKey, label: "Imagen" });
          setReplaceImageTarget("native-img");
          setAdvanced(true);setLeftTab("uploads");
        } else if (action === "img-z-up" && typeof msg.imgKey === "string") {
          pushHistory();
          const mKey = msg.imgKey;
          setImageOverrides((prev) => ({ ...prev, [mKey]: { ...(prev[mKey] ?? {}), zIndex: Math.min(30, (prev[mKey]?.zIndex ?? 5) + 4) } }));
        } else if (action === "img-z-down" && typeof msg.imgKey === "string") {
          pushHistory();
          const mKey = msg.imgKey;
          setImageOverrides((prev) => ({ ...prev, [mKey]: { ...(prev[mKey] ?? {}), zIndex: 0 } }));
        } else if (action === "img-hide" && typeof msg.imgKey === "string") {
          pushHistory();
          const mKey = msg.imgKey;
          setImageOverrides((prev) => ({ ...prev, [mKey]: { ...(prev[mKey] ?? {}), hidden: true } }));
          setSelectedNativeImage(null);
        } else if (action === "img-reset" && typeof msg.imgKey === "string") {
          pushHistory();
          const mKey = msg.imgKey;
          setImageOverrides((prev) => {
            const next = { ...prev };
            delete next[mKey];
            return next;
          });
          clearImageChoice(`imageOverrides.${mKey}.imageId`);
          if (renderer && current) iframeRef.current?.contentWindow?.postMessage({ type: "cms:live-image-override", blockId: current.id, key: mKey, override: null }, renderer);
        } else if (action === "carousel-edit") {
          setModalFocusMode(current?.type === "hero" ? "hero-carousel" : "default");
          setContentModalOpen(true);
        } else if (action === "box-transparent" && typeof msg.boxKey === "string") {
          pushHistory();
          const bKey = msg.boxKey;
          setBoxOverrides((prev) => ({ ...prev, [bKey]: { ...(prev[bKey] ?? {}), transparentBg: true, bgColor: undefined, bgGradientFrom: undefined, bgGradientTo: undefined } }));
        } else if (action === "box-front" && typeof msg.boxKey === "string") {
          pushHistory();
          const bKey = msg.boxKey;
          setBoxOverrides((prev) => ({ ...prev, [bKey]: { ...(prev[bKey] ?? {}), zIndex: 25 } }));
        } else if (action === "box-back" && typeof msg.boxKey === "string") {
          pushHistory();
          const bKey = msg.boxKey;
          setBoxOverrides((prev) => ({ ...prev, [bKey]: { ...(prev[bKey] ?? {}), zIndex: 0 } }));
        } else if (action === "box-z-up" && typeof msg.boxKey === "string") {
          pushHistory();
          const bKey = msg.boxKey;
          setBoxOverrides((prev) => ({ ...prev, [bKey]: { ...(prev[bKey] ?? {}), zIndex: Math.min(40, (prev[bKey]?.zIndex ?? 2) + 2) } }));
        } else if (action === "box-z-down" && typeof msg.boxKey === "string") {
          pushHistory();
          const bKey = msg.boxKey;
          setBoxOverrides((prev) => ({ ...prev, [bKey]: { ...(prev[bKey] ?? {}), zIndex: Math.max(0, (prev[bKey]?.zIndex ?? 2) - 2) } }));
        } else if (action === "box-hide" && typeof msg.boxKey === "string") {
          pushHistory();
          const bKey = msg.boxKey;
          if (bKey === "carousel" && current?.type === "hero") {
            setData((prev) => ({ ...prev, carouselEnabled: false }));
          } else {
            setBoxOverrides((prev) => ({ ...prev, [bKey]: { ...(prev[bKey] ?? {}), hidden: true } }));
          }
          setSelectedBox(null);
          setSelectedIconSlot(null);
          setSelectedCarousel(null);
        } else if (action === "icon-change" && typeof msg.iconKey === "string") {
          setSelectedElementId(null);
          setSelectedSlot(null);
          setSelectedNativeImage(null);
          setSelectedBox(null);
          setSelectedCarousel(null);
          setSelectedIconSlot({ key: msg.iconKey, label: "Icono" });
          setIconPickerSignal((n) => n + 1);
        } else if (action === "icon-reset" && typeof msg.iconKey === "string") {
          pushHistory();
          const iKey = msg.iconKey;
          setIconOverrides((prev) => {
            const next = { ...prev };
            delete next[iKey];
            return next;
          });
          setBoxOverrides((prev) => {
            const next = { ...prev };
            delete next[iKey];
            return next;
          });
        } else if (action === "box-reset" && typeof msg.boxKey === "string") {
          pushHistory();
          const bKey = msg.boxKey;
          setBoxOverrides((prev) => {
            const next = { ...prev };
            delete next[bKey];
            return next;
          });
          if (renderer && current) iframeRef.current?.contentWindow?.postMessage({ type: "cms:live-box-override", blockId: current.id, key: bKey, override: null }, renderer);
        } else if (action === "section-select") {
          clearSelectionToSection();
        } else if (action === "section-duplicate") {
          void duplicateBlock(msg.blockId);
        } else if (action === "section-insert-after") {
          setInsertAfterId(msg.blockId);
          setShowAddModal(true);
        }
        return;
      }
      // código nuevo edizon: recibe Ctrl+Z/Y, Esc y atajos disparados cuando el foco está dentro del iframe del lienzo
      if (type === "cms:shortcut" && typeof msg.shortcut === "string") {
        const sc = msg.shortcut;
        if (sc === "undo") history.undo(getCurrentSnapshot());
        else if (sc === "redo") history.redo(getCurrentSnapshot());
        else if (sc === "escape") clearSelectionToSection();
        else if (sc === "copy" && selectedElement) setClipboardElement(structuredClone(selectedElement));
        else if (sc === "paste" && clipboardElement && current) {
          pushHistory();
          const pasted: BlockElement = {
            ...structuredClone(clipboardElement),
            id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            ...(clipboardElement.placement === "free" ? { xPct: Math.min(88, (clipboardElement.xPct ?? 10) + 4), yPct: Math.min(88, (clipboardElement.yPct ?? 12) + 4) } : {}),
          };
          setElements((prev) => [...prev, pasted]);
          setSelectedElementId(pasted.id);
        } else if (sc === "duplicate" && selectedElement) {
          pushHistory();
          const idx = elements.findIndex((x) => x.id === selectedElement.id);
          const copy: BlockElement = {
            ...structuredClone(selectedElement),
            id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            ...(selectedElement.placement === "free" ? { xPct: Math.min(88, (selectedElement.xPct ?? 10) + 4), yPct: Math.min(88, (selectedElement.yPct ?? 12) + 4) } : {}),
          };
          setElements((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
          setSelectedElementId(copy.id);
        } else if (sc === "delete") {
          if (selectedElementId) removeElementById(selectedElementId);
          else if (selectedSlot) {
            pushHistory();
            const k = selectedSlot.key;
            setTextStyles((prev) => ({ ...prev, [k]: { ...(prev[k] ?? {}), hidden: true } }));
            setSelectedSlot(null);
          } else if (selectedNativeImage) {
            pushHistory();
            const k = selectedNativeImage.key;
            setImageOverrides((prev) => ({ ...prev, [k]: { ...(prev[k] ?? {}), hidden: true } }));
            setSelectedNativeImage(null);
          } else if (selectedBox) {
            pushHistory();
            const k = selectedBox.key;
            setBoxOverrides((prev) => ({ ...prev, [k]: { ...(prev[k] ?? {}), hidden: true } }));
            setSelectedBox(null);
          }
        }
        return;
      }
      if (type === "cms:select-block" && typeof msg.blockId === "string") {
        const found = blocks.find((b) => b.id === msg.blockId);
        if (found && found.id !== current?.id) loadSectionIntoState(found);
        return;
      }
      if (type === "cms:block-action" && typeof msg.blockId === "string" && typeof msg.action === "string") {
        if (msg.action === "insert-after") { setInsertAfterId(msg.blockId); setShowAddModal(true); }
        else if (msg.action === "up") void changeStructure(msg.blockId, "order", { direction: "up" }, "Sección movida arriba.");
        else if (msg.action === "down") void changeStructure(msg.blockId, "order", { direction: "down" }, "Sección movida abajo.");
        else if (msg.action === "toggle-visibility") {
          const target = blocks.find((b) => b.id === msg.blockId);
          if (target) void changeStructure(msg.blockId, "visibility", { visible: target.visible === false }, target.visible === false ? "Sección visible." : "Sección ocultada.");
        }
        else if (msg.action === "duplicate") void duplicateBlock(msg.blockId);
        else if (msg.action === "remove") setRemoveTarget({ blockId: msg.blockId, trigger: iframeRef.current });
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });

  const activeSchema = current ? draft.schema[current.type] : undefined;
  // código nuevo edizon
  const frameWidth = viewport === "desktop" ? "100%" : viewport === "tablet" ? "768px" : "390px";
  const targetViewportPx = viewport === "tablet" ? 768 : viewport === "mobile" ? 390 : 0;
  const availableCanvasPx = Math.max(280, canvasInnerWidth - 32);
  const viewportAutoFit = targetViewportPx > 0 && availableCanvasPx < targetViewportPx ? availableCanvasPx / targetViewportPx : 1;
  const effectiveScale = (zoomPct / 100) * viewportAutoFit;
  const publicUrl = livePublishedPath && renderer ? `${renderer}${livePublishedPath}` : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-cms-background text-cms-text">
      {/* BARRA SUPERIOR PRINCIPAL LIMPIA */}
      <header className="studio-compact flex flex-wrap items-center justify-between gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 shadow-xs">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={backHref}
            onClick={(e) => {
              if (!dirty) return;
              e.preventDefault();
              setLeaveConfirmTrigger(e.currentTarget);
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 text-xs font-semibold text-cms-text hover:border-cms-action"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isArticle ? "Artículos" : "Páginas"}</span>
          </Link>

          {canWrite && (
            <div className="flex items-center gap-0.5 rounded-lg border border-cms-border bg-cms-surface-alt p-0.5">
              <button
                type="button"
                title="Deshacer (Ctrl+Z)"
                disabled={!history.canUndo}
                onClick={() => history.undo(getCurrentSnapshot())}
                className="grid h-8 w-8 place-items-center rounded-md text-cms-text hover:bg-cms-surface disabled:opacity-35"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Rehacer (Ctrl+Y)"
                disabled={!history.canRedo}
                onClick={() => history.redo(getCurrentSnapshot())}
                className="grid h-8 w-8 place-items-center rounded-md text-cms-text hover:bg-cms-surface disabled:opacity-35"
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Nombre editable inline + estado guardado */}
          <div className="flex min-w-0 items-center gap-2">
            {editingTitle ? (
              <input
                type="text"
                autoFocus
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                onBlur={() => {
                  setEditingTitle(false);
                  if (docTitle.trim() && docTitle.trim() !== draft.title) void updateMeta({ title: docTitle.trim() });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setEditingTitle(false);
                    if (docTitle.trim()) void updateMeta({ title: docTitle.trim() });
                  }
                  if (e.key === "Escape") { setDocTitle(draft.title); setEditingTitle(false); }
                }}
                className="h-8 w-44 rounded-lg border border-cms-action bg-cms-surface px-2 text-xs font-bold sm:w-64"
              />
            ) : (
              <button
                type="button"
                disabled={!canWrite}
                onClick={() => setEditingTitle(true)}
                className="inline-flex min-w-0 items-center gap-1 rounded-lg px-2 py-1 text-left hover:bg-cms-surface-alt"
                title="Clic para cambiar nombre"
              >
                <span className="max-w-[13vw] truncate text-xs font-bold text-cms-text">{docTitle}</span>
                {canWrite && <Pencil className="h-3 w-3 shrink-0 text-cms-muted" />}
              </button>
            )}
          <ContentLanguage locale={locale} onSwitch={peerId?changeLocale:undefined}/>
            <span className={`hidden text-[11px] font-semibold sm:inline ${dirty ? "text-amber-700" : "text-emerald-700"}`}>
              {feedback?.state === "saving" ? "Guardando..." : dirty ? "Sin guardar" : "Guardado"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold ${
              !editMode ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border bg-cms-surface-alt text-cms-text"
            }`}
            title="Alternar entre modo edición directa y vista previa limpia"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{editMode ? "Vista previa" : "Volver a editar"}</span>
          </button>

          {editMode && <button className="cms-btn-secondary text-xs" aria-expanded={advanced} onClick={()=>setAdvanced(v=>!v)}>{advanced?"Cerrar diseño":"Diseño"}</button>}
          <details className="relative z-40">
            <summary className="cms-btn-secondary cursor-pointer text-xs">Más</summary>
            <div className="absolute right-0 mt-2 grid w-56 gap-2 rounded-xl border border-cms-border bg-white p-3 shadow-xl" onClick={e=>e.currentTarget.closest("details")?.removeAttribute("open")}>
          <div className="flex items-center gap-0.5 rounded-lg border border-cms-border bg-cms-surface-alt p-0.5 md:flex">
            {(["desktop", "tablet", "mobile"] as const).map((vp) => (
              <button
                key={vp}
                type="button"
                aria-label={`Vista ${vp}`}
                onClick={() => setViewport(vp)}
                className={`grid h-8 w-8 place-items-center rounded-md ${viewport === vp ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"}`}
              >
                {vp === "desktop" ? <Monitor className="h-4 w-4" /> : vp === "tablet" ? <Tablet className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
              </button>
            ))}
          </div>

          <button
            ref={detailsBtnRef}
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 text-xs font-semibold text-cms-text hover:border-cms-action"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>{isArticle ? "Detalles del artículo" : "SEO y ajustes"}</span>
          </button>

          <Link href={"/borradores/"+id+"/historial"} onClick={e=>{if(dirty&&!window.confirm("¿Salir sin guardar los cambios?"))e.preventDefault()}} className="cms-btn-secondary text-xs">Versiones y original</Link>
            </div>
          </details>
          {canWrite && (
            <button
              type="button"
              disabled={(!dirty && !supportsVersions) || !!spanishText || feedback?.state === "saving" || isPublishing}
              onClick={() => void saveCurrentSection()}
              className="cms-btn-primary min-h-9 px-3 text-xs disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{supportsVersions ? "Guardar versión" : "Guardar borrador"}</span>
            </button>
          )}

          {canPublish && (
            <button
              type="button"
              disabled={dirty || feedback?.state === "saving" || isPublishing}
              onClick={(e) => setPublishConfirm(e.currentTarget)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#201915] px-3 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{isPublishing ? "Publicando…" : "Publicar"}</span>
            </button>
          )}
        </div>
      </header>

      {localBackupBanner && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          <span>
            Respaldo local ({new Date(localBackupBanner.savedAt).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}).
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                pushHistory();
                restoreSnapshot(localBackupBanner.snapshot);
                if (typeof localBackupBanner.sectionNotes === "string") setSectionNotes(localBackupBanner.sectionNotes);
                setLocalBackupBanner(null);
                setFeedback({ state: "saved", message: "Respaldo local restaurado en el lienzo. Pulsa Guardar para confirmarlo." });
              }}
              className="rounded-lg bg-cms-action px-3 py-1 font-semibold text-white"
            >
              Restaurar respaldo
            </button>
            <button
              type="button"
              onClick={() => {
                clearLocalBackup();
                setLocalBackupBanner(null);
              }}
              className="rounded-lg border border-amber-400 bg-white px-2.5 py-1 font-semibold text-amber-900"
            >
              Descartar
            </button>
          </div>
        </div>
      )}

      {spanishText && (
        <div role="alert" className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-950">
          Parece que escribiste en español («{spanishText.slice(0, 60)}{spanishText.length > 60 ? "…" : ""}»).
          Estás en EN. Corrige el texto en inglés o deshaz el cambio para poder guardar.
        </div>
      )}
      {!spanishText && feedback?.state==="saved" && <div role="status" className="flex justify-between bg-emerald-50 px-4 py-2 text-sm text-emerald-900">{feedback.message}<button aria-label="Cerrar aviso" onClick={()=>setFeedback(undefined)}>×</button></div>}
      {feedback && feedback.state === "error" && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-1.5 text-xs">
          <Feedback state="error" message={feedback.message} />
        </div>
      )}

      {/* BARRA CONTEXTUAL SUPERIOR DINÁMICA (oculta en Vista previa limpia) */}
      {editMode && (advanced||selectedElement||selectedSlot||selectedNativeImage) && current && (
        <CanvaContextualTopToolbar
          block={{ ...current, data, variant, style, edits, elements, textStyles, iconOverrides, imageOverrides, boxOverrides }}
          selectedElement={selectedElement}
          selectedSlot={selectedSlot ? { ...selectedSlot, style: textStyles[selectedSlot.key] } : undefined}
          selectedNativeImage={selectedNativeImage ? { ...selectedNativeImage, override: imageOverrides[selectedNativeImage.key] } : undefined}
          selectedIconSlot={selectedIconSlot ? { ...selectedIconSlot, value: iconOverrides[selectedIconSlot.key], override: boxOverrides[selectedIconSlot.key] } : undefined}
          selectedBox={selectedBox ? { ...selectedBox, override: boxOverrides[selectedBox.key] } : undefined}
          selectedCarousel={selectedCarousel}
          autoOpenIconPickerSignal={iconPickerSignal}
          onSelectIconByKey={(icKey) => {
            setSelectedSlot(null);
            setSelectedIconSlot({ key: icKey, label: liveIcons.find((i) => i.key === icKey)?.label ?? "Icono" });
            setIconPickerSignal((n) => n + 1);
          }}
          canWrite={canWrite}
          variants={activeSchema?.variants ?? []}
          onUpdateElement={(elId, patch) => updateElementById(elId, patch)}
          onRemoveElement={removeElementById}
          onLayerAction={layerActionForElement}
          onUpdateSlotStyle={(slotKey, patch) => {
            pushHistory(200);
            if (patch === null) {
              setTextStyles((prev) => {
                const next = { ...prev };
                delete next[slotKey];
                return next;
              });
              if (renderer && current) iframeRef.current?.contentWindow?.postMessage({ type: "cms:patch-slot-style", blockId: current.id, key: slotKey, style: null }, renderer);
            } else {
              setTextStyles((prev) => ({ ...prev, [slotKey]: { ...(prev[slotKey] ?? {}), ...patch } }));
            }
          }}
          onUpdateNativeImage={(imgKey, patch) => {
            pushHistory(200);
            if (patch === null) {
              setImageOverrides((prev) => {
                const next = { ...prev };
                delete next[imgKey];
                return next;
              });
              clearImageChoice(`imageOverrides.${imgKey}.imageId`);
              if (renderer && current) iframeRef.current?.contentWindow?.postMessage({ type: "cms:live-image-override", blockId: current.id, key: imgKey, override: null }, renderer);
            } else {
              setImageOverrides((prev) => ({ ...prev, [imgKey]: { ...(prev[imgKey] ?? {}), ...patch } }));
            }
          }}
          onUpdateBoxOverride={(boxKey, patch) => {
            pushHistory(200);
            if (patch === null) {
              setBoxOverrides((prev) => {
                const next = { ...prev };
                delete next[boxKey];
                return next;
              });
              if (renderer && current) iframeRef.current?.contentWindow?.postMessage({ type: "cms:live-box-override", blockId: current.id, key: boxKey, override: null }, renderer);
            } else {
              setBoxOverrides((prev) => ({ ...prev, [boxKey]: { ...(prev[boxKey] ?? {}), ...patch } }));
            }
          }}
          onUpdateHeroCarouselData={(patch) => {
            pushHistory(250);
            setData((prev) => ({ ...prev, ...patch }));
          }}
          onOpenHeroCarouselEditor={() => {
            setSelectedElementId(null);
            setModalFocusMode("hero-carousel");
            setContentModalOpen(true);
          }}
          onOpenElementsDrawer={() => {setAdvanced(true);setLeftTab("elements")}}
          onUpdateIconOverride={(iconKey, nextIcon) => {
            pushHistory();
            setIconOverrides((prev) => {
              const next = { ...prev };
              if (nextIcon) next[iconKey] = nextIcon;
              else delete next[iconKey];
              return next;
            });
            if (renderer && current) iframeRef.current?.contentWindow?.postMessage({ type: "cms:patch-icon", blockId: current.id, key: iconKey, icon: nextIcon }, renderer);
          }}
          onUpdateSectionStyle={(patch) => {
            pushHistory(200);
            setStyle((prev) => (patch === null ? undefined : { ...(prev ?? {}), ...patch }));
          }}
          onUpdateSectionVariant={(nextVar) => {
            pushHistory();
            setVariant(nextVar);
          }}
          onDetachBackground={handleDetachBackground}
          onSetElementAsBackground={handleSetElementAsBackground}
          onOpenReplaceImage={() => {
            setReplaceImageTarget(selectedElement ? "element" : selectedNativeImage ? "native-img" : "section-bg");
            setAdvanced(true);setLeftTab("uploads");
          }}
          onOpenComplexEditor={() => {
            setModalFocusMode("default");
            setContentModalOpen(true);
          }}
          onOpenSaveTemplate={() => {setAdvanced(true);setLeftTab("templates")}}
          onPreviewAnimation={(anim, elId) => {
            if (!renderer || !current) return;
            iframeRef.current?.contentWindow?.postMessage({ type: "cms:preview-anim", blockId: current.id, elementId: elId, animation: anim }, renderer);
          }}
          onSelectSectionBackground={clearSelectionToSection}
        />
      )}

      {/* CUERPO DEL ESTUDIO: PANEL 3 PESTAÑAS IZQUIERDO (oculto en Vista previa) + LIENZO PROTAGONISTA */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {editMode && advanced && (
          <CanvaLeftThreeTabDrawer
          draftId={id}
          lockVersion={version}
          activeTab={leftTab}
          onChangeTab={(tab) => {
            if (tab !== "uploads") setReplaceImageTarget(null);
            setLeftTab(tab);
          }}
          replaceImageMode={replaceImageTarget !== null}
          canReadMedia={canReadMedia}
          canWrite={canWrite}
          onInsertElement={(el, mediaInfo) => {
            pushHistory();
            const nextIdx = elements.length;
            setElements((prev) => [...prev, el]);
            if (mediaInfo) {
              setLiveMediaUrls((prev) => ({ ...prev, [mediaInfo.id]: mediaInfo.url }));
              registerImageChoice(`elements.${nextIdx}.imageId`, { mediaId: mediaInfo.id, mode: "inherit" });
            }
            setSelectedElementId(el.id);
            setSelectedSlot(null);
          }}
          onReplaceImageWithMedia={(mediaId, name) => {
            fetchImageAsLiveUrl(mediaId);
            if (replaceImageTarget === "element" && selectedElement) {
              updateElementById(selectedElement.id, { imageId: mediaId, alt: name });
              registerImageChoice(`elements.${selectedElementIndex}.imageId`, { mediaId, mode: "inherit" });
            } else if (replaceImageTarget === "native-img" && current && selectedNativeImage) {
              pushHistory();
              const imgKey = selectedNativeImage.key;
              setImageOverrides((prev) => ({
                ...prev,
                [imgKey]: { ...(prev[imgKey] ?? {}), imageId: mediaId },
              }));
              registerImageChoice(`imageOverrides.${imgKey}.imageId`, { mediaId, mode: "inherit" });
            } else {
              pushHistory();
              setStyle((prev) => ({ ...(prev ?? {}), backgroundImageId: mediaId }));
              registerImageChoice("style.backgroundImageId", { mediaId, mode: "decorative" });
            }
            setReplaceImageTarget(null);
          }}
          onApplyBuiltinTemplate={(tpl: BuiltinCanvaTemplate) => {
            if (tpl.mode === "section" && tpl.blockType && tpl.blockVariant) {
              setInsertAfterId(current?.id);
              void addNewSection(tpl.blockType, tpl.blockVariant, {
                style: tpl.blockStyle,
                data: tpl.blockData,
                elements: tpl.elements,
                sectionName: tpl.title,
              });
            } else if (tpl.elements?.length) {
              pushHistory();
              const cloned = tpl.elements.map((item) => ({
                ...structuredClone(item),
                id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
              }));
              setElements((prev) => [...prev, ...cloned]);
              setSelectedElementId(cloned[0]?.id ?? null);
            }
          }}
          onSaveCurrentAsTemplate={async (tplName, tplCategory) => {
            if (!current) return false;
            try {
              const res = await fetch(`/api/admin/drafts/${id}/presets`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: tplName, category: tplCategory, blocks: [current.id], lockVersion: version }),
              });
              if (!res.ok) return false;
              setFeedback({ state: "saved", message: "Plantilla guardada en Mis plantillas." });
              return true;
            } catch {
              return false;
            }
          }}
          onApplyUserPreset={async (presetId) => {
            const res = await fetch(`/api/admin/drafts/${id}/presets/${encodeURIComponent(presetId)}/apply`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ lockVersion: version }),
            });
            const result = await res.json().catch(() => null);
            if (res.ok && Array.isArray(result?.blocks)) {
              setBlocks(result.blocks as StudioBlock[]);
              setVersion(result.lockVersion);
              const created = result.firstBlockId
                ? (result.blocks as StudioBlock[]).find((b) => b.id === result.firstBlockId)
                : (result.blocks as StudioBlock[]).at(-1);
              if (created) loadSectionIntoState(created);
              void loadPreview();
              router.refresh();
            }
          }}
        />
        )}

        {/* LIENZO CENTRAL */}
        <main
          ref={canvasMainRef}
          onClick={(e) => {
            if (e.target === e.currentTarget) clearSelectionToSection();
          }}
          className="relative flex min-w-0 flex-1 flex-col items-center overflow-auto bg-[#e9e1d5] p-3 sm:p-5"
        >
          {previewError ? (
            <div className="m-auto max-w-md rounded-2xl border border-cms-border bg-cms-surface p-6 text-center shadow">
              <p className="text-sm font-semibold text-cms-error">{previewError}</p>
              <button type="button" onClick={() => void loadPreview()} className="cms-btn-secondary mt-3 text-xs">Reintentar</button>
            </div>
          ) : renderer ? (
            <div
              className="flex h-full shrink-0 justify-center transition-all"
              style={{
                width: frameWidth,
                maxWidth: targetViewportPx > 0 ? undefined : "100%",
                transform: Math.abs(effectiveScale - 1) > 0.01 ? `scale(${effectiveScale})` : undefined,
                transformOrigin: "top center",
              }}
            >
              <div className="relative h-full w-full overflow-hidden rounded-xl border border-cms-border bg-white shadow-2xl">
                {previewLoading && (
                  <div className="absolute inset-0 z-10 grid place-items-center bg-white/75 backdrop-blur-xs">
                    <RefreshCw className="h-5 w-5 animate-spin text-cms-action" />
                  </div>
                )}
                <iframe
                  ref={iframeRef}
                  name={`canva-studio-${id}`}
                  title="Lienzo visual interactivo"
                  style={{ visibility: canvasVisible || (previewReady && !focusedBlockId) ? "visible" : "hidden" }}
                  className="h-full w-full border-0"
                  sandbox="allow-same-origin allow-scripts"
                  referrerPolicy="strict-origin"
                />
              </div>
            </div>
          ) : fallbackDoc ? (
            <div className="w-full max-w-4xl rounded-xl border border-cms-border bg-white p-4 shadow">
              <EditorialDocument document={fallbackDoc} images={fallbackImages} />
            </div>
          ) : (
            <div className="m-auto flex items-center gap-2 rounded-xl bg-cms-surface px-4 py-3 text-sm text-cms-muted shadow">
              <RefreshCw className="h-4 w-4 animate-spin text-cms-action" />
              <span>Preparando lienzo…</span>
            </div>
          )}
        </main>
      </div>

      {/* BARRA INFERIOR ESTILO CANVA (oculta en Vista previa limpia) */}
      {editMode && (
        <CanvaBottomFilmstripBar
          blocks={visibleCatalogBlocks}
          selectedBlockId={current?.id ?? ""}
          schemaLabels={schemaLabels}
          isHome={isHome}
          documentNotes={docNotes}
          sectionNotes={sectionNotes}
          zoomPct={zoomPct}
          isolatedView={isolatedView}
          canWrite={canWrite}
          onSelectBlock={async (bId) => {
            if (bId === current?.id) return;
            const found = blocks.find((b) => b.id === bId);
            if (!found) return;
            // código nuevo edizon: guarda cambios pendientes antes de cambiar de sección en la tira inferior
            if (dirty && canWrite) {
              const ok = await saveCurrentSection("keepTarget");
              if (!ok) return;
            }
            loadSectionIntoState(found);
          }}
          onRenameSection={(bId, name) => {
            if (bId === current?.id) {
              pushHistory();
              setSectionName(name);
            }
            setBlocks((prev) => prev.map((b) => (b.id === bId ? { ...b, sectionName: name } : b)));
          }}
          onSaveDocumentNotes={async (notes) => {
            // código nuevo edizon: guarda notas del documento y de la sección actual en secuencia sin conflicto 409
            let nextVer = version;
            if (notes !== docNotes) {
              setDocNotes(notes);
              const updatedVer = await updateMeta({ notes });
              if (typeof updatedVer === "number") nextVer = updatedVer;
            }
            if (dirty && canWrite) {
              await saveCurrentSection("keepTarget", nextVer);
            }
          }}
          onSaveSectionNotes={(notes) => {
            pushHistory(450);
            setSectionNotes(notes);
          }}
          onDuplicateBlock={(bId) => void duplicateBlock(bId)}
          onToggleBlockVisibility={(bId) => {
            const target = blocks.find((b) => b.id === bId);
            if (target) void changeStructure(bId, "visibility", { visible: target.visible === false }, target.visible === false ? "Sección visible." : "Sección ocultada.");
          }}
          onMoveBlock={(bId, direction) =>
            void changeStructure(bId, "order", { direction }, direction === "up" ? "Sección movida arriba." : "Sección movida abajo.")
          }
          onRemoveBlock={(bId) => setRemoveTarget({ blockId: bId, trigger: document.activeElement as HTMLElement | null })}
          onAddSection={() => {
            setInsertAfterId(current?.id);
            setShowAddModal(true);
          }}
          onZoomChange={setZoomPct}
          onToggleIsolatedView={() => setIsolatedView((v) => !v)}
        />
      )}

      {/* CAJÓN DESLIZABLE DE DETALLES / SEO / PARTES GLOBALES / ARTÍCULO */}
      {detailsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45" role="dialog" aria-modal="true" aria-label="Detalles y ajustes">
          <aside className="flex h-full w-full max-w-md flex-col bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <h2 className="text-base font-bold text-cms-text">
                {isArticle ? "Detalles del artículo y SEO" : "SEO, ruta y partes globales"}
              </h2>
              <button
                type="button"
                aria-label="Cerrar panel de ajustes"
                onClick={() => { setDetailsOpen(false); detailsBtnRef.current?.focus(); }}
                className="rounded-lg p-1.5 text-cms-muted hover:bg-cms-surface-alt"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto p-5 text-sm">
              <div className="grid gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-3">
                <span className="text-xs font-bold uppercase tracking-wide text-cms-muted">Accesos rápidos</span>
                <Link href="/partes-globales" className="cms-btn-secondary justify-start text-xs">
                  <Layers className="h-4 w-4 text-cms-action" />
                  <span>Editar Header, Menú móvil, Footer y Anuncios</span>
                </Link>
                {publicUrl && (
                  <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="cms-btn-secondary justify-start text-xs">
                    <ExternalLink className="h-4 w-4 text-cms-action" />
                    <span>Abrir sitio publicado en nueva pestaña</span>
                  </a>
                )}
                <Link href={`/borradores/${encodeURIComponent(id)}/historial`} className="cms-btn-secondary justify-start text-xs">
                  <History className="h-4 w-4 text-cms-action" />
                  <span>Historial de versiones</span>
                </Link>
              </div>

              {isArticle ? (
                <>
                  {/* código nuevo edizon */}
                  {author && (
                    <ArticleSlug
                      id={id}
                      locale={locale}
                      lockVersion={version}
                      path={(livePendingPath ?? livePublishedPath) ?? undefined}
                      published={publishedNow}
                      onUpdated={({ lockVersion: nextVer, path }) =>
                        syncDraftMutation({
                          lockVersion: nextVer,
                          ...(publishedNow ? { publishedPath: path } : { pendingPath: path }),
                        })
                      }
                    />
                  )}
                  {author && (
                    <ArticleAuthor
                      article={id}
                      data={author}
                      lockVersion={version}
                      onVersionChange={(nextVer) => syncDraftMutation({ lockVersion: nextVer })}
                    />
                  )}
                  {taxonomy && (
                    <ArticleTaxonomy
                      article={id}
                      locale={locale}
                      terms={taxonomy.terms}
                      selection={taxonomy.selection}
                      lockVersion={version}
                      onVersionChange={(nextVer) => syncDraftMutation({ lockVersion: nextVer })}
                    />
                  )}
                  {schedule && (
                    <ArticleSchedule
                      id={id}
                      title={docTitle}
                      data={schedule}
                      lockVersion={version}
                      baseRevisionId={baseRevisionId}
                      onVersionChange={(nextVer) => syncDraftMutation({ lockVersion: nextVer })}
                    />
                  )}
                  {author && canReadMedia && <DuplicateArticle id={id} lockVersion={version} />}
                </>
              ) : (
                <DraftRoute
                  id={id}
                  published={livePublishedPath ?? undefined}
                  pending={livePendingPath ?? undefined}
                  lockVersion={version}
                  onUpdated={({ lockVersion: nextVer, path }) =>
                    syncDraftMutation({ lockVersion: nextVer, pendingPath: path })
                  }
                />
              )}

              {seo && (
                <BasicSeo
                  id={id}
                  canReadMedia={canReadMedia}
                  path={livePendingPath ?? livePublishedPath ?? suggestedPath(docTitle, contentKind, locale)}
                  data={seo}
                  lockVersion={version}
                  onVersionChange={(nextVer) => syncDraftMutation({ lockVersion: nextVer })}
                />
              )}

              {canArchive && (
                <ArchiveContent id={id} article={isArticle} lockVersion={version} published={publishedNow} />
              )}
            </div>
          </aside>
        </div>
      )}

      {/* MODAL DE EDICIÓN PROFUNDA (Carruseles, Listas, Tablas, Gráficas, Formularios, Rich-Text) */}
      {current && (
        <CanvaElementAndSectionContentModal
          open={contentModalOpen}
          onClose={() => { setContentModalOpen(false); setModalFocusMode("default"); }}
          block={{ ...current, data, variant, sectionName, notes: sectionNotes, style, edits, elements, textStyles, iconOverrides, imageOverrides, boxOverrides }}
          focusMode={modalFocusMode}
          selectedElement={selectedElement}
          elementIndex={selectedElementIndex >= 0 ? selectedElementIndex : 0}
          schema={activeSchema}
          locale={locale}
          canReadMedia={canReadMedia}
          liveMediaUrls={liveMediaUrls}
          liveIcons={liveIcons}
          liveSlots={liveSlots}
          onUpdateElement={(elId, patch) => updateElementById(elId, patch)}
          onChangeSectionData={(next) => { pushHistory(300); setData(next); }}
          onChangeSectionVariant={(v) => { pushHistory(); setVariant(v); }}
          onRegisterImageChoice={registerImageChoice}
          onClearImageChoice={clearImageChoice}
          onOpenMediaModal={(_curId, onPicked) => setMediaModal({ onPicked })}
          onUpdateIconOverride={(k, ic) => {
            pushHistory();
            setIconOverrides((prev) => {
              const next = { ...prev };
              if (ic) next[k] = ic;
              else delete next[k];
              return next;
            });
            if (renderer && current) {
              iframeRef.current?.contentWindow?.postMessage({ type: "cms:patch-icon", blockId: current.id, key: k, icon: ic }, renderer);
            }
          }}
          onUpdateSlotText={(k, val) => {
            pushHistory(350);
            setEdits((prev) => ({ ...prev, [k]: val }));
            if (renderer && current) {
              iframeRef.current?.contentWindow?.postMessage({ type: "cms:patch-slot", blockId: current.id, key: k, value: val }, renderer);
            }
          }}
        />
      )}

      <SectionAddCatalogModal
        open={showAddModal}
        schema={draft.schema}
        blocks={blocks}
        busy={saving.current}
        onClose={() => { setShowAddModal(false); setInsertAfterId(undefined); }}
        onSelect={(type, initialVariant) => void addNewSection(type, initialVariant)}
      />

      {mediaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Elegir imagen">
          <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <h3 className="text-base font-bold text-cms-text">Elegir o subir imagen</h3>
              <button
                type="button"
                aria-label="Cerrar selector de imagen"
                onClick={() => setMediaModal(null)}
                className="rounded-lg p-1.5 hover:bg-cms-surface-alt"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <ImagePicker
                onSave={async (sel) => {
                  mediaModal.onPicked(sel);
                  fetchImageAsLiveUrl(sel.mediaId);
                  setMediaModal(null);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {publishConfirm && (
        <Confirmation
          returnFocus={publishConfirm}
          title={isArticle ? "Publicar artículo" : "Publicar página"}
          description="Se publicarán las secciones guardadas en español e inglés. Revisa la traducción automática antes de publicar."
          confirmLabel="Publicar ahora"
          onCancel={() => setPublishConfirm(undefined)}
          onConfirm={() => void handlePublish()}
        />
      )}

      {removeTarget && (
        <Confirmation
          returnFocus={removeTarget.trigger}
          title="Quitar sección"
          description="Esta sección se quitará de esta página o artículo. ¿Continuar?"
          confirmLabel="Sí, quitar sección"
          onCancel={() => setRemoveTarget(undefined)}
          onConfirm={() => {
            const targetId = removeTarget.blockId;
            setRemoveTarget(undefined);
            void changeStructure(targetId, "remove", { confirm: true }, "Sección eliminada.");
          }}
        />
      )}

      {leaveConfirmTrigger && (
        <Confirmation
          returnFocus={leaveConfirmTrigger}
          title="Hay cambios sin guardar"
          description="Si sales ahora sin guardar en el botón superior, se perderá lo modificado en esta sección (queda respaldo local temporal)."
          confirmLabel="Sí, salir"
          onCancel={() => setLeaveConfirmTrigger(null)}
          onConfirm={() => {
            setLeaveConfirmTrigger(null);
            router.push(backHref);
          }}
        />
      )}

      {conflictOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Conflicto de edición">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-cms-border bg-cms-surface p-6 shadow-2xl">
            <h3 className="text-base font-bold text-cms-text">Conflicto de versión</h3>
            <p className="text-xs leading-relaxed text-cms-muted">
              Esta página recibió otro guardado reciente desde otra pestaña o herramienta. Tus ediciones actuales se guardaron como respaldo local para no perderlas.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(JSON.stringify({ sectionName, sectionNotes, edits, elements, data }, null, 2));
                    setFeedback({ state: "saved", message: "Cambios copiados al portapapeles." });
                  } catch {
                    setFeedback({ state: "error", message: "No se pudo copiar al portapapeles; ya están en el respaldo local." });
                  }
                }}
                className="cms-btn-secondary text-xs"
              >
                Copiar mis cambios actuales
              </button>
              <button
                type="button"
                onClick={() => {
                  setConflictOpen(false);
                  window.location.reload();
                }}
                className="cms-btn-primary text-xs"
              >
                Recargar borrador reciente
              </button>
            </div>
          </div>
        </div>
      )}

      {reauthOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Renovar sesión">
          <form
            className="w-full max-w-sm space-y-3 rounded-2xl border border-cms-border bg-cms-surface p-6 shadow-2xl"
            onSubmit={async (e) => {
              e.preventDefault();
              if (reauthBusy) return;
              setReauthBusy(true);
              setReauthError(null);
              try {
                const res = await fetch("/api/admin/auth/login", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email: reauthEmail, password: reauthPassword }),
                });
                const body = await res.json().catch(() => null);
                if (!res.ok) throw new Error(typeof body?.message === "string" ? body.message : "Credenciales incorrectas.");
                setReauthOpen(false);
                setReauthPassword("");
                setFeedback({ state: "saved", message: "Sesión renovada. Pulsa Guardar o Publicar nuevamente." });
                void loadPreview();
                router.refresh();
              } catch (err) {
                setReauthError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
              } finally {
                setReauthBusy(false);
              }
            }}
          >
            <h3 className="text-base font-bold text-cms-text">Tu sesión expiró</h3>
            <p className="text-xs text-cms-muted">
              Inicia sesión aquí mismo para continuar editando sin perder tu trabajo actual.
            </p>
            <label className="grid gap-1 text-xs font-medium text-cms-text">
              Correo
              <input type="email" required value={reauthEmail} onChange={(e) => setReauthEmail(e.target.value)} className="cms-input" />
            </label>
            <label className="grid gap-1 text-xs font-medium text-cms-text">
              Contraseña
              <input type="password" required value={reauthPassword} onChange={(e) => setReauthPassword(e.target.value)} className="cms-input" />
            </label>
            {reauthError && <Feedback state="error" message={reauthError} />}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setReauthOpen(false)} className="cms-btn-secondary text-xs">Cancelar</button>
              <button type="submit" disabled={reauthBusy} className="cms-btn-primary text-xs">
                {reauthBusy ? "Validando…" : "Continuar editando"}
              </button>
            </div>
          </form>
        </div>
      )}

      <span className="sr-only">
        {revisions.length} revisiones disponibles <Check />
      </span>
    </div>
  );
}
