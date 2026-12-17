/*
Por qué te di este código: ofrece un estudio visual tipo Canva para editar las Partes Globales del sitio (Encabezado, Pie de página, Anuncios y Formulario) aislando el componente global durante la edición y activando la interacción completa al pasar a Vista previa.
Qué lógica usé: mantiene un estado controlado con instantánea base (baseline) e historial de Deshacer/Rehacer, sincroniza en tiempo real el Header con el iframe mediante postMessage sin recargar, bloquea enlaces y botones mientras editas y los habilita por completo en Vista previa.
Por qué este enfoque: permite al usuario volver atrás o cancelar cambios en cualquier momento, editar botones, enlaces y desplegables del Header directamente en el lienzo como en Canva y comprobar después su funcionamiento real.
Qué hace paso a paso: carga los ajustes globales, muestra barra superior con Volver/Deshacer/Cancelar/Vista previa/Guardar/Publicar, barra contextual Canva del Header, panel izquierdo por piezas y lienzo central aislado por componente.
*/
"use client";
import { ContentLanguage } from "../editor/content-language";

import Link from "next/link";
import { useRouter } from "next/navigation";
// código nuevo edizon
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Eye,
  LayoutPanelTop,
  Layers,
  Mail,
  Megaphone,
  Monitor,
  PanelBottom,
  Pencil,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Smartphone,
  Undo2,
  X,
} from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { ImagePicker, type ImageSelection } from "../../components/media/image-picker";
import { equalDraftValue } from "../editor/rebase-draft";
import { type ContactFormConfig } from "../editor/section-builder-types";
import { ContactFormSectionEditor } from "../editor/section-specialized-editors";
import { GlobalAnnouncementsEditor, type SiteAnnouncement } from "./global-announcements-editor";
import { ArticleTemplateEditor, type ArticleTemplate } from "./article-template-editor";
import { GlobalFooterEditor, type FooterConfig } from "./global-footer-editor";
import {
  GlobalHeaderCanvaContextualToolbar,
  type GlobalSelectionTarget,
} from "./global-header-canva-contextual-toolbar";
import { BUSTOS_DEFAULT_MENU, GlobalHeaderEditor, type HeaderConfig, type PageRouteOption } from "./global-header-editor";

export type GlobalPartsTab = "header" | "footer" | "anuncios" | "formulario" | "blog";

export type GlobalSettingsInitial = {
  id?:string;
  lockVersion: number;
  publishedSequence: number | null;
  // código nuevo edizon
  contactDetails?: {
    social?: FooterConfig["socials"];
    contact?: { label: string; href: string }[];
    locations?: { label: string; address: string; href?: string }[];
  };
  headerConfig?: HeaderConfig | null;
  articleTemplate?: ArticleTemplate;
  footerConfig?: FooterConfig | null;
  announcements?: SiteAnnouncement[];
  contactFormDefaults?: ContactFormConfig | null;
};

type GlobalSnapshot = {
  headerConfig: HeaderConfig;
  articleTemplate: ArticleTemplate;
  footerConfig: FooterConfig;
  announcements: SiteAnnouncement[];
  contactFormDefaults: ContactFormConfig;
};

const TABS: { key: GlobalPartsTab; label: string; shortLabel: string; Icon: typeof LayoutPanelTop }[] = [
  { key: "header", label: "Encabezado (Header)", shortLabel: "Header", Icon: LayoutPanelTop },
  { key: "blog", label: "Plantilla del blog", shortLabel: "Blog", Icon: Pencil },
  { key: "footer", label: "Pie de página (Footer)", shortLabel: "Footer", Icon: PanelBottom },
  { key: "anuncios", label: "Anuncios", shortLabel: "Anuncios", Icon: Megaphone },
  { key: "formulario", label: "Formulario de contacto", shortLabel: "Formulario", Icon: Mail },
];

const MAX_GLOBAL_HISTORY = 60;

// Qué hace: renderiza el estudio visual tipo Canva para editar Partes Globales del sitio web.
// Para qué: aislar el componente global al editarlo, impedir clics accidentales mientras editas y probar todo al pasar a Vista previa.
// Pasos: gestiona historial Undo/Redo, barra contextual del Header, puente postMessage al iframe y guardado/publicación.
// Cómo cambiarla: agrega nuevas pestañas en TABS o nuevos mensajes en onMessage si añades más componentes globales editables.
export function GlobalPartsStudioWorkspace({
  locale,
  initialTab,
  initial,
  pageOptions,
  siteOrigin,
  canPublish,
  canReadMedia,
}: {
  locale: "es" | "en";
  initialTab: GlobalPartsTab;
  initial: GlobalSettingsInitial | null;
  pageOptions: PageRouteOption[];
  siteOrigin: string;
  canPublish: boolean;
  canReadMedia: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<GlobalPartsTab>(initialTab);
  const [lockVersion, setLockVersion] = useState(initial?.lockVersion ?? 0);
  const [publishedSeq, setPublishedSeq] = useState<number | null>(initial?.publishedSequence ?? null);

  const initialSnapshot = useMemo<GlobalSnapshot>(
    () => ({
      headerConfig: initial?.headerConfig ?? {},
      articleTemplate: initial?.articleTemplate ?? {},
      footerConfig: {
        contacts: initial?.contactDetails?.contact, offices:initial?.contactDetails?.locations,
        socials: initial?.contactDetails?.social, ...initial?.footerConfig
      },
      announcements: initial?.announcements ?? [],
      contactFormDefaults: initial?.contactFormDefaults ?? {},
    }),
    [initial],
  );

  const [baseline, setBaseline] = useState<GlobalSnapshot>(initialSnapshot);
  const [headerConfig, setHeaderConfig] = useState<HeaderConfig>(initialSnapshot.headerConfig);
  const [articleTemplate, setArticleTemplate] = useState(initialSnapshot.articleTemplate);
  const [footerConfig, setFooterConfig] = useState<FooterConfig>(initialSnapshot.footerConfig);
  const [announcements, setAnnouncements] = useState<SiteAnnouncement[]>(initialSnapshot.announcements);
  const [contactFormDefaults, setContactFormDefaults] = useState<ContactFormConfig>(
    initialSnapshot.contactFormDefaults,
  );

  // Historial Undo/Redo estilo Canva
  const [undoStack, setUndoStack] = useState<GlobalSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<GlobalSnapshot[]>([]);
  const undoRef = useRef<GlobalSnapshot[]>([]);
  const redoRef = useRef<GlobalSnapshot[]>([]);
  const lastMergeAtRef = useRef(0);

  useEffect(()=>{if(new URLSearchParams(window.location.search).get("vista")==="1")setEditMode(false)},[]);
  const [panel,setPanel]=useState(true);
  const [panelWidth, setPanelWidth] = useState(320);
  const widePanel = panelWidth > 320;
  const dragOffset = useRef(0);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("cms-global-panel-width"));
      if (Number.isFinite(saved) && saved >= 320) {
        setPanelWidth(saved);
      }
    } catch { /* El navegador puede restringir el almacenamiento. */ }
  }, []);

  function resizePanel(width: number, persist = true) {
    const next = Math.max(320, Math.min(Math.round(width), Math.floor(window.innerWidth * 0.65)));
    setPanelWidth(next);
    if (!persist) return;
    try {
      localStorage.setItem("cms-global-panel-width", String(next));
    } catch { /* Se conserva el ancho durante esta sesión. */ }
  }
  const [editMode, setEditMode] = useState(true);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [previewMode, setPreviewMode] = useState<"draft" | "published">("draft");
  const [draftPreviewUrl, setDraftPreviewUrl] = useState<string>();
  const [previewReady, setPreviewReady] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  const [defaultColumns, setDefaultColumns] = useState<FooterConfig["columns"]>();
  const [defaultMenu, setDefaultMenu] = useState(BUSTOS_DEFAULT_MENU);
  const [selected, setSelected] = useState<GlobalSelectionTarget | null>(null);
  const [forcedSubmenuIndex, setForcedSubmenuIndex] = useState<number | null>(null);
  const [forcedMobileOpen, setForcedMobileOpen] = useState(false);
  const [showFullHeaderForm, setShowFullHeaderForm] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});

  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const [publishTrigger, setPublishTrigger] = useState<HTMLButtonElement>();
  const [leaveConfirmTrigger, setLeaveConfirmTrigger] = useState<HTMLElement | null>(null);
  const [mediaModal, setMediaModal] = useState<{ onPicked: (selection: ImageSelection) => void } | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [canvasWidth, setCanvasWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setCanvasWidth(entry.contentRect.width));
    if (canvasRef.current) observer.observe(canvasRef.current);
    return () => observer.disconnect();
  }, []);
  const scale = viewport === "desktop" && canvasWidth ? Math.min(1, canvasWidth / 1100) : 1;

  const iframeRef = useRef<HTMLIFrameElement>(null);

  const currentSnapshot = useMemo<GlobalSnapshot>(
    () => ({ headerConfig, articleTemplate, footerConfig, announcements, contactFormDefaults }),
    [headerConfig, articleTemplate, footerConfig, announcements, contactFormDefaults],
  );
  const dirty = useMemo(() => !equalDraftValue(currentSnapshot, baseline), [currentSnapshot, baseline]);

  const snapshotRef = useRef(currentSnapshot);
  snapshotRef.current = currentSnapshot;

  // Qué hace: guarda una instantánea en la pila de deshacer antes de aplicar un cambio.
  // Para qué: que Ctrl+Z y Ctrl+Y funcionen paso a paso igual que en el editor de páginas.
  // Pasos: agrupa cambios rápidos dentro de mergeMs y limita el historial a MAX_GLOBAL_HISTORY.
  // Cómo cambiarla: modifica MAX_GLOBAL_HISTORY si necesitas más pasos almacenados.
  const pushHistory = useCallback((mergeMs = 0) => {
    const now = Date.now();
    if (mergeMs > 0 && undoRef.current.length > 0 && now - lastMergeAtRef.current < mergeMs) {
      lastMergeAtRef.current = now;
      return;
    }
    lastMergeAtRef.current = now;
    const copy = structuredClone(snapshotRef.current);
    const nextUndo = [...undoRef.current.slice(-(MAX_GLOBAL_HISTORY - 1)), copy];
    undoRef.current = nextUndo;
    redoRef.current = [];
    setUndoStack(nextUndo);
    setRedoStack([]);
  }, []);

  const applySnapshot = useCallback((snap: GlobalSnapshot) => {
    lastMergeAtRef.current = 0;
    setSelected(null);
    setForcedSubmenuIndex(null);
    setHeaderConfig(snap.headerConfig);
    setArticleTemplate(snap.articleTemplate);
    setFooterConfig(snap.footerConfig);
    setAnnouncements(snap.announcements);
    setContactFormDefaults(snap.contactFormDefaults);
  }, []);

  const handleUndo = useCallback(() => {
    if (!undoRef.current.length) return;
    const prev = undoRef.current[undoRef.current.length - 1];
    const nextUndo = undoRef.current.slice(0, -1);
    const nextRedo = [...redoRef.current.slice(-(MAX_GLOBAL_HISTORY - 1)), structuredClone(snapshotRef.current)];
    undoRef.current = nextUndo;
    redoRef.current = nextRedo;
    setUndoStack(nextUndo);
    setRedoStack(nextRedo);
    applySnapshot(structuredClone(prev));
  }, [applySnapshot]);

  const handleRedo = useCallback(() => {
    if (!redoRef.current.length) return;
    const next = redoRef.current[redoRef.current.length - 1];
    const nextRedo = redoRef.current.slice(0, -1);
    const nextUndo = [...undoRef.current.slice(-(MAX_GLOBAL_HISTORY - 1)), structuredClone(snapshotRef.current)];
    undoRef.current = nextUndo;
    redoRef.current = nextRedo;
    setUndoStack(nextUndo);
    setRedoStack(nextRedo);
    applySnapshot(structuredClone(next));
  }, [applySnapshot]);

  // Qué hace: descarta todos los cambios no guardados devolviendo el estudio al último estado guardado.
  // Para qué: dar al usuario un botón directo de Cancelar / Descartar cambios sin recargar la página.
  // Pasos: restaura baseline, limpia selecciones y resetea historial manteniendo el enlace con el servidor.
  // Cómo cambiarla: agrega confirmación adicional si prefieres pedir doble clic antes de descartar.
  const handleDiscardChanges = useCallback(() => {
    applySnapshot(structuredClone(baseline));
    undoRef.current = [];
    redoRef.current = [];
    setUndoStack([]);
    setRedoStack([]);
    setSelected(null);
    setForcedSubmenuIndex(null);
    setForcedMobileOpen(false);
    setState("saved");
    setMessage("Cambios descartados. Se restauró la última versión guardada.");
  }, [applySnapshot, baseline]);

  const updateHeader = useCallback(
    (next: HeaderConfig, mergeMs = 250) => {
      pushHistory(mergeMs);
      setHeaderConfig(next);
    },
    [pushHistory],
  );

  const imageIds = useMemo(() => [...new Set([headerConfig.logoId, ...announcements.map(a => a.imageId)])]
    .filter((id): id is string => Boolean(id)).sort().join(","), [headerConfig.logoId, announcements]);

  useEffect(() => {
    if (!canReadMedia || !imageIds) {
      setImageUrls({});
      return;
    }
    const controller = new AbortController();
    const ids = imageIds.split(",");
    setImageUrls(prev => Object.fromEntries(Object.entries(prev).filter(([id]) => ids.includes(id))));
    for (const id of ids) {
      fetch(`/api/admin/media/${encodeURIComponent(id)}/file`, { signal: controller.signal })
        .then(async res => {
          if (!res.ok) return;
          const reader = new FileReader();
          reader.onload = () => {
            const url = reader.result;
            if (!controller.signal.aborted && typeof url === "string") {
              setImageUrls(prev => ({ ...prev, [id]: url }));
            }
          };
          reader.readAsDataURL(await res.blob());
        }).catch(() => {});
    }
    return () => controller.abort();
  }, [imageIds, canReadMedia]);

  const [previewError, setPreviewError] = useState(false);
  const requestId = useRef(0);
  // Para qué: cargar el componente global real en el lienzo antes de publicar cambios en producción.
  // Pasos: envía POST /api/admin/settings/:locale/preview y construye la URL hacia /preview/global/:locale con token firmado.
  // Cómo cambiarla: agrega parámetros extra en la query si la vista previa global necesita seleccionar otra ruta.
  const refreshDraftPreview = useCallback(async () => {
    const id = ++requestId.current;
    setPreviewError(false);
    setPreviewReady(false);
    setDraftPreviewUrl(undefined);
    try {
      const response = await fetch(
        `/api/admin/settings/${locale}/preview?origin=${encodeURIComponent(siteOrigin)}`,
        { method: "POST" },
      );
      if (!response.ok) throw new Error();
      const result = (await response.json().catch(() => null)) as { token?: string } | null;
      if (id !== requestId.current) return;
      if (!result?.token) throw new Error();
      setDraftPreviewUrl(
        `${siteOrigin}/preview/global/${locale}?token=${encodeURIComponent(result.token)}&tab=${initialTab}&v=${Date.now()}`,
      );
    } catch {
      if (id === requestId.current) setPreviewError(true);
    }
  }, [locale, siteOrigin, initialTab]);

  useEffect(() => {
    if (previewMode === "draft") void refreshDraftPreview();
  }, [previewMode, refreshDraftPreview]);

  useEffect(() => {
    if (!draftPreviewUrl || previewReady || previewMode !== "draft") return;
    const timer = window.setTimeout(() => setPreviewError(true), 18000);
    return () => window.clearTimeout(timer);
  }, [draftPreviewUrl, previewReady, previewMode]);

  // Sincronización continua hacia el puente visual del iframe (aislamiento + bloqueo en edición + live Header)
  useEffect(() => {
    if (previewMode !== "draft" || !previewReady || !iframeRef.current?.contentWindow) return;
    const win = iframeRef.current.contentWindow;
    win.postMessage(
      {
        type: "cms:global-state",
        editMode,
        activeTab: tab,
        selected,
      },
      siteOrigin,
    );
    const liveLogoUrl =
      headerConfig.logoId === null
        ? null
        : headerConfig.logoId
          ? imageUrls[headerConfig.logoId]
          : undefined;
    win.postMessage(
      {
        type: "cms:live-global-settings",
        ...currentSnapshot,
        liveImages: imageUrls,
        liveLogoUrl,
        forceSubmenuIndex: editMode ? forcedSubmenuIndex : null,
        forceMobileOpen: editMode && viewport === "mobile" ? forcedMobileOpen : false,
      },
      siteOrigin,
    );
  }, [
    previewReady,
    previewMode,
    currentSnapshot,
    editMode,
    tab,
    selected,
    headerConfig,
    imageUrls,
    forcedSubmenuIndex,
    forcedMobileOpen,
    viewport,
    siteOrigin,
  ]);

  // Atajos globales Ctrl+Z / Ctrl+Y fuera del iframe
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!editMode) return;
      const t = event.target instanceof HTMLElement ? event.target : null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) {
        return;
      }
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (mod && key === "z" && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
      } else if ((mod && key === "y") || (mod && event.shiftKey && key === "z")) {
        event.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editMode, handleUndo, handleRedo]);

  // Escuchar clics y ediciones directas provenientes del iframe
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== iframeRef.current?.contentWindow || event.origin !== siteOrigin || previewMode !== "draft") return;
      const msg = event.data as Record<string, unknown> | null;
      if (!msg || typeof msg !== "object") return;

      if(msg.type==="cms:language" && !editMode){
        const next=locale==="es"?"en":"es";
      void changeLocale();
        return;
      }
      if (msg.type === "cms:global-preview-ready") {
        setPreviewError(false);
        if (Array.isArray(msg.columns)) setDefaultColumns(msg.columns);
        if (Array.isArray(msg.menu) && msg.menu.length) setDefaultMenu(msg.menu);
        setPreviewReady(true);
        return;
      }
      if (!editMode) return;
      if(tab==="header" && msg.type==="cms:pick-logo" && canReadMedia){
        setMediaModal({onPicked:sel=>updateHeader({...headerConfig,logoId:sel.mediaId,logoAlt:sel.alt})});
        return;
      }
      if(tab==="header" && msg.type==="cms:top-text" && typeof msg.key==="string" && ["topbarLocationText","topbarEmail","topbarPhone"].includes(msg.key) && typeof msg.value==="string"){
        updateHeader({...headerConfig,[msg.key]:msg.value});
        return;
      }
      if (msg.type === "cms:part-field" && typeof msg.field === "string") {
        const key = msg.field;
        const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
          `aside [data-part-field="${CSS.escape(msg.notice ? msg.notice + ":" + key : key)}"]`,
        );
        if (!field) return;
        for (let node = field.closest("details"); node; node = node.parentElement?.closest("details") ?? null) node.open = true;
        field.scrollIntoView({ block: "nearest" });
        if(key.startsWith("social-")){field.focus();field.select();return;}
        if (typeof msg.value === "string") {
          const value = msg.value.slice(0, field.maxLength > 0 ? field.maxLength : 1000);
          pushHistory();
          if (tab === "footer") setFooterConfig(prev => {
            const groupField = /^(contacts|offices)-(\d+)-(label|address)$/.exec(key);
            if(groupField){
              const group=groupField[1] as "contacts"|"offices";
              return {...prev,[group]:prev[group]?.map((row,i)=>i===Number(groupField[2])?{...row,[groupField[3]]:value}:row)};
            }
            const column = /^column-(\d+)(?:-(\d+))?$/.exec(key);
            if (!column) return {...prev,[key]:value};
            const columns = prev.columns?.length ? prev.columns : defaultColumns ?? [];
            return {...prev,columns:columns.map((col,i) => i !== Number(column[1]) ? col :
              column[2] === undefined ? {...col,title:value} :
                {...col,links:col.links.map((link,j)=>j === Number(column[2]) ? {...link,label:value} : link)})};
          });
          if (tab === "blog") setArticleTemplate(prev => ({...prev, [key]:value}));
          if (tab === "formulario") setContactFormDefaults(prev => /^(label|placeholder)-/.test(key)
            ? {...prev,nativeFields:{...prev.nativeFields,[key]:value}}
            : key.startsWith("custom-") ? {...prev,fields:prev.fields?.map(field=>"custom-"+field.id===key?{...field,placeholder:value}:field)}
            : key.startsWith("field-")
            ? {...prev,fields:prev.fields?.map(field => "field-" + field.id === key ? {...field,label:value} : field)}
            : {...prev, [key]:value});
          if (tab === "anuncios") setAnnouncements(prev => prev.map(item => item.id === msg.notice ? {...item, [key]:value} : item));
        } else {
          // Keep focus inside the frame during a double click. A delayed
          // focus transfer would immediately commit the inline input on blur.
          field.animate([{ boxShadow: "0 0 0 3px #c99354" }, { boxShadow: "none" }], 1300);
        }
        return;
      }
      if (msg.type === "cms:global-shortcut") {
        if (msg.shortcut === "undo") handleUndo();
        else if (msg.shortcut === "redo") handleRedo();
        return;
      }
      if (msg.type === "cms:global-select") {
        const nextTarget = (msg.target as GlobalSelectionTarget | null) ?? null;
        if (nextTarget?.kind === "mobile-menu") setForcedMobileOpen(open => !open);
        setForcedSubmenuIndex(nextTarget?.kind === "nav-child" ? nextTarget.parentIndex :
          nextTarget?.kind === "nav-item" ? nextTarget.index : null);
        setSelected(nextTarget);
        return;
      }
      if (msg.type === "cms:global-inline-text" && typeof msg.value === "string") {
        const clean = msg.value.trim();
        if (!clean) return;
        const baseItems = headerConfig.items?.length ? headerConfig.items : structuredClone(defaultMenu);
        if (msg.kind === "cta") {
          updateHeader(viewport === "mobile"
            ? { ...headerConfig, mobile: { ...headerConfig.mobile, ctaLabel: clean } }
            : { ...headerConfig, ctaLabel: clean }, 0);
        } else if (msg.kind === "nav-item" && typeof msg.index === "number") {
          updateHeader({
            ...headerConfig,
            items: baseItems.map((row, i) => (i === msg.index ? { ...row, label: clean } : row)),
          }, 0);
        } else if (
          msg.kind === "nav-child" &&
          typeof msg.parentIndex === "number" &&
          typeof msg.childIndex === "number"
        ) {
          updateHeader({
            ...headerConfig,
            items: baseItems.map((row, i) =>
              i === msg.parentIndex
                ? {
                    ...row,
                    children: (row.children ?? []).map((sub, j) =>
                      j === msg.childIndex ? { ...sub, label: clean } : sub,
                    ),
                  }
                : row,
            ),
          }, 0);
        }
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [dirty,locale,siteOrigin, previewMode, editMode, viewport, tab, pushHistory, defaultColumns, defaultMenu, headerConfig, updateHeader, handleUndo, handleRedo]);

  async function changeLocale(){
    if(dirty && !(await saveDraft())) return;
    await new Promise(resolve=>setTimeout(resolve,50));
    window.location.assign("/partes-globales?tab="+tab+"&idioma="+(locale==="en"?"es":"en")+(editMode?"":"&vista=1"));
  }

  async function saveDraft(): Promise<number | null> {
    setState("saving");
    setMessage("Guardando ajustes globales…");
    try {
      const response = await fetch(`/api/admin/settings/${locale}/global-parts`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lockVersion,
          headerConfig,
          articleTemplate,
          footerConfig,
          announcements,
          contactFormDefaults,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.lockVersion !== "number") {
        throw new Error(
          typeof result?.message === "string" && response.status < 500
            ? result.message
            : "No se pudieron guardar las partes globales.",
        );
      }
      setLockVersion(result.lockVersion);
      setBaseline(structuredClone(currentSnapshot));
      setState("saved");
      setMessage("Borrador guardado correctamente.");
      if (previewMode === "draft") void refreshDraftPreview();
      return result.lockVersion as number;
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "No se pudieron guardar las partes globales.");
      return null;
    }
  }

  async function saveAndPublish() {
    setPublishTrigger(undefined);
    const savedVersion = await saveDraft();
    if (savedVersion === null) return;

    setState("saving");
    setMessage("Publicando partes globales en el sitio…");
    try {
      const response = await fetch(`/api/admin/settings/${locale}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, lockVersion: savedVersion }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo publicar.");
      }
      setLockVersion(result.lockVersion);
      setPublishedSeq(result.sequence ?? publishedSeq);
      setState("saved");
      setMessage(`Partes globales publicadas (revisión ${result.sequence ?? ""}).`);
      setPreviewKey((k) => k + 1);
      if (previewMode === "draft") void refreshDraftPreview();
      router.refresh();
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "No se pudo publicar.");
    }
  }

  const previewPath = locale === "en" ? "/en" : "/";
  const publishedUrl = `${siteOrigin}${previewPath}?cmsPreview=${previewKey}`;
  const previewUrl = previewMode === "draft" ? draftPreviewUrl : publishedUrl;
  const headerItemsForList = headerConfig.items?.length ? headerConfig.items : defaultMenu;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-cms-background text-cms-text">
      {/* BARRA SUPERIOR TIPO CANVA: Volver, Deshacer/Rehacer, Cancelar, Vista previa, Guardar y Publicar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 shadow-xs">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              if (dirty) {
                setLeaveConfirmTrigger(e.currentTarget);
                return;
              }
              router.push("/paginas");
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 text-xs font-semibold text-cms-text hover:border-cms-action"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver</span>
          </button>
          {editMode && <button className="cms-btn-secondary text-xs" aria-expanded={panel} onClick={()=>setPanel(v=>!v)}>{panel?"Ocultar panel":"Mostrar panel"}</button>}

          <div className="flex items-center gap-0.5 rounded-lg border border-cms-border bg-cms-surface-alt p-0.5">
            <button
              type="button"
              title="Deshacer (Ctrl+Z)"
              aria-label="Deshacer"
              disabled={!undoStack.length}
              onClick={handleUndo}
              className="grid h-8 w-8 place-items-center rounded-md text-cms-text hover:bg-cms-surface disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Rehacer (Ctrl+Y)"
              aria-label="Rehacer"
              disabled={!redoStack.length}
              onClick={handleRedo}
              className="grid h-8 w-8 place-items-center rounded-md text-cms-text hover:bg-cms-surface disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={!dirty || state === "saving"}
            onClick={handleDiscardChanges}
            title="Cancelar y descartar cambios sin guardar"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cms-border bg-white px-2.5 text-xs font-semibold text-cms-text hover:border-red-300 hover:text-red-700 disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Cancelar cambios</span>
          </button>

          <span className="hidden text-xs font-bold text-cms-text sm:inline">Partes globales</span>
          <ContentLanguage locale={locale} onSwitch={changeLocale}/>

          <span className={`text-[11px] font-semibold ${dirty ? "text-amber-700" : "text-emerald-700"}`}>
            {state === "saving" ? "Guardando…" : dirty ? "Sin guardar" : "Guardado"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-0.5 rounded-lg border border-cms-border bg-cms-surface-alt p-0.5">
            <button
              type="button"
              aria-label="Vista escritorio"
              onClick={() => {
                setViewport("desktop");
                setForcedMobileOpen(false);
              }}
              className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-semibold ${
                viewport === "desktop" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Escritorio</span>
            </button>
            <button
              type="button"
              aria-label="Vista móvil"
              onClick={() => {
                setViewport("mobile");
                setForcedMobileOpen(selected?.kind === "nav-item" || selected?.kind === "nav-child" || selected?.kind === "cta");
              }}
              className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-semibold ${
                viewport === "mobile" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Celular</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const nextEdit = !editMode;
              setEditMode(nextEdit);
              if (nextEdit) {
                if (previewMode === "draft") void refreshDraftPreview();
                else setPreviewMode("draft");
              }
              if (!nextEdit) {
                setSelected(null);
                setForcedSubmenuIndex(null);
                setForcedMobileOpen(false);
              }
            }}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
              !editMode
                ? "border-cms-action bg-cms-action text-white"
                : "border-cms-border bg-cms-surface-alt text-cms-text hover:border-cms-action"
            }`}
            title={editMode ? "Probar todos los botones, enlaces y desplegables funcionando" : "Volver al editor visual Canva"}
          >
            {editMode ? <Eye className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
            <span>{editMode ? "Vista previa" : "Volver a editar"}</span>
          </button>

          <button
            type="button"
            disabled={!dirty || state === "saving"}
            onClick={() => void saveDraft()}
            className="cms-btn-primary min-h-9 px-3 text-xs disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Guardar borrador</span>
          </button>

          {initial?.id && <Link href={"/borradores/"+initial.id+"/historial"} className="cms-btn-secondary text-xs" target="_blank">Versiones y original</Link>}
          {canPublish && (
            <button
              type="button"
              disabled={state === "saving"}
              onClick={(e) => setPublishTrigger(e.currentTarget)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#201915] px-3 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Publicar</span>
            </button>
          )}
        </div>
      </header>

      {message && (
        <div className="shrink-0 border-b border-cms-border bg-cms-surface px-4 py-1.5 text-xs">
          <Feedback state={state} message={message} />
        </div>
      )}

      {/* BARRA CONTEXTUAL SUPERIOR ESTILO CANVA (solo en edición de Header) */}
      {editMode && tab === "header" && (
        <div className="max-h-[24dvh] shrink-0 overflow-auto">
        <GlobalHeaderCanvaContextualToolbar
          value={headerConfig}
          defaultMenu={defaultMenu}
          target={selected}
          pageOptions={pageOptions}
          canReadMedia={canReadMedia}
          viewport={viewport}
          forcedSubmenuIndex={forcedSubmenuIndex}
          forcedMobileOpen={forcedMobileOpen}
          onToggleForcedSubmenu={setForcedSubmenuIndex}
          onToggleForcedMobile={setForcedMobileOpen}
          onSelectTarget={setSelected}
          onOpenImagePicker={(_curr, onPicked) => setMediaModal({ onPicked })}
          onChange={(next) => updateHeader(next)}
        />
        </div>
      )}

      {/* CUERPO PRINCIPAL: PANEL IZQUIERDO DE PIEZAS (oculto en Vista previa) + LIENZO PROTAGONISTA */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        {editMode && panel && (
          <aside
            style={{ "--panel-width": `${panelWidth}px` } as React.CSSProperties}
            className="global-controls relative flex h-[42%] w-full shrink-0 flex-col overflow-hidden border-r border-cms-border bg-cms-surface lg:h-auto lg:w-[min(65vw,var(--panel-width))] lg:pr-2"
          >
            <div
              role="separator"
              tabIndex={0}
              aria-label="Ajustar ancho del panel"
              aria-orientation="vertical"
              aria-valuemin={320}
              aria-valuenow={panelWidth}
              title="Arrastra para ajustar el ancho o usa las flechas del teclado"
              className="absolute inset-y-0 right-0 z-10 hidden w-2 touch-none cursor-col-resize select-none items-center justify-center bg-cms-surface-alt hover:bg-cms-border focus-visible:bg-cms-border lg:flex"
              onPointerDown={event => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                dragOffset.current = event.clientX - event.currentTarget.parentElement!.offsetWidth;
              }}
              onPointerMove={event => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  resizePanel(event.clientX - dragOffset.current, false);
                }
              }}
              onPointerUp={event => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  resizePanel(event.clientX - dragOffset.current);
                }
              }}
              onKeyDown={event => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                resizePanel(event.currentTarget.parentElement!.offsetWidth + (event.key === "ArrowRight" ? 20 : -20));
              }}
            >
              <span className="h-14 w-1 rounded-full bg-cms-action" />
            </div>
            <button
              type="button"
              aria-pressed={widePanel}
              onClick={() => resizePanel(widePanel ? 320 : Math.min(740, window.innerWidth * 0.55))}
              className="hidden min-h-10 shrink-0 items-center justify-end gap-2 border-b border-cms-border px-4 text-xs font-semibold text-cms-action hover:bg-cms-surface-alt lg:flex"
            >
              {widePanel ? "Reducir panel" : "Ampliar panel"}
              {widePanel ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
            </button>
            <div className="grid grid-cols-5 gap-1 border-b border-cms-border bg-cms-surface-alt p-1.5" role="tablist">
              {TABS.map(({ key, shortLabel, Icon }) => {
                const active = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      lastMergeAtRef.current = 0;
                      setForcedMobileOpen(false);
                      setTab(key);
                      const url=new URL(window.location.href);
                      url.searchParams.set("tab",key);
                      window.history.replaceState(null,"",url);
                      setSelected(null);
                      setForcedSubmenuIndex(null);
                    }}
                    className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-bold transition ${
                      active
                        ? "bg-cms-action text-white shadow-xs"
                        : "text-cms-muted hover:bg-cms-surface hover:text-cms-text"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <div key={tab} className="flex-1 overflow-y-auto p-3">
              {tab !== "header" && <p className="mb-3 text-xs text-cms-muted">Haz clic en un texto del lienzo para encontrar su campo o doble clic para editarlo.</p>}
              {tab === "header" && (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-bold text-[#201915]">
                      <Layers className="h-3.5 w-3.5 text-cms-action" />
                      <span>Piezas del Encabezado</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowFullHeaderForm((v) => !v)}
                      className="font-semibold text-cms-action underline"
                    >
                      {showFullHeaderForm ? "Vista rápida" : "Opciones avanzadas"}
                    </button>
                  </div>

                  {!showFullHeaderForm ? (
                    <div className="space-y-1.5">
                      {(
                        [
                          { kind: "topbar", label: "Barra superior (sedes, teléfono, ES/EN)" },
                          { kind: "logo", label: "Logotipo" },
                          { kind: "cta", label: `Botón principal: ${headerConfig.ctaLabel || "Hablemos"}` },
                          { kind: "header-bg", label: "Fondo, colores y menú móvil" },
                        ] as const
                      ).map((entry) => {
                        const isAct = selected?.kind === entry.kind;
                        return (
                          <button
                            key={entry.kind}
                            type="button"
                            onClick={() => {
                              setForcedSubmenuIndex(null);
                              setForcedMobileOpen(viewport === "mobile" && entry.kind === "cta");
                              setSelected({ kind: entry.kind, label: entry.label });
                            }}
                            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left font-semibold transition ${
                              isAct
                                ? "border-cms-action bg-cms-action/10 text-cms-action"
                                : "border-cms-border bg-cms-surface-alt/60 text-cms-text hover:border-cms-action"
                            }`}
                          >
                            <span className="truncate">{entry.label}</span>
                          </button>
                        );
                      })}

                      <div className="pt-2">
                        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-cms-muted">
                          Botones y desplegables del menú
                        </p>
                        <div className="space-y-1">
                          {headerItemsForList.map((item, idx) => {
                            const isSel = selected?.kind === "nav-item" && selected.index === idx;
                            return (
                              <div key={`${item.label}-${idx}`} className="rounded-xl border border-cms-border bg-white p-1.5">
                                <button
                                  type="button"
                                  onClick={() => {

                                    setForcedSubmenuIndex(item.children?.length ? idx : null);
                                    if (viewport === "mobile") setForcedMobileOpen(true);
                                    setSelected({ kind: "nav-item", index: idx, label: `Botón menú · ${item.label}` });
                                  }}
                                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left font-semibold ${
                                    isSel ? "bg-cms-action text-white" : "text-cms-text hover:bg-cms-surface-alt"
                                  }`}
                                >
                                  <span className="truncate">{item.label}</span>
                                  {item.children?.length ? (
                                    <span className={`flex items-center gap-0.5 text-[10px] ${isSel ? "text-white/90" : "text-cms-muted"}`}>
                                      <ChevronDown className="h-3 w-3" />
                                      {item.children.length}
                                    </span>
                                  ) : null}
                                </button>
                                {item.children?.length ? (
                                  <div className="mt-1 space-y-0.5 border-l-2 border-cms-border pl-2">
                                    {item.children.map((sub, subIdx) => {
                                      const isChildSel =
                                        selected?.kind === "nav-child" &&
                                        selected.parentIndex === idx &&
                                        selected.childIndex === subIdx;
                                      return (
                                        <button
                                          key={`${sub.label}-${subIdx}`}
                                          type="button"
                                          onClick={() => {

                                            if (viewport === "mobile") setForcedMobileOpen(true);
                                            setForcedSubmenuIndex(idx);
                                            setSelected({
                                              kind: "nav-child",
                                              parentIndex: idx,
                                              childIndex: subIdx,
                                              label: `Sub-enlace · ${sub.label}`,
                                            });
                                          }}
                                          className={`block w-full truncate rounded px-2 py-1 text-left text-[11px] ${
                                            isChildSel
                                              ? "bg-cms-action/15 font-bold text-cms-action"
                                              : "text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
                                          }`}
                                        >
                                          {sub.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <GlobalHeaderEditor
                      defaultMenu={defaultMenu}
                      value={headerConfig}
                      canReadMedia={canReadMedia}
                      pageOptions={pageOptions}
                      liveContact={initial?.contactDetails?.contact}
                      liveLocations={initial?.contactDetails?.locations}
                      openImagePicker={(_curr, onPicked) => setMediaModal({ onPicked })}
                      onChange={(next) => updateHeader(next)}
                    />
                  )}
                </div>
              )}

              {tab === "blog" && <Link target="_blank" href={"/articulos?locale="+locale} className="cms-btn-secondary mb-3 text-xs">Editar títulos y contenido de artículos ↗</Link>}
              {tab === "blog" && <ArticleTemplateEditor value={articleTemplate} onChange={next => {
                pushHistory(250);
                setArticleTemplate(next);
              }}/>}
              {tab === "footer" && (
                <GlobalFooterEditor
                  defaults={defaultColumns}
                  value={footerConfig}
                  onChange={(next) => {
                    pushHistory(250);
                    setFooterConfig(next);
                  }}
                />
              )}

              {tab === "anuncios" && (
                <GlobalAnnouncementsEditor
                  value={announcements}
                  canReadMedia={canReadMedia}
                  pageOptions={pageOptions}
                  openImagePicker={(_curr, onPicked) => setMediaModal({ onPicked })}
                  onChange={(next) => {
                    pushHistory(250);
                    setAnnouncements(next);
                  }}
                />
              )}

              {tab === "formulario" && (
                <>
                {pageOptions.filter(page=>page.path.replace(/^\/en(?=\/)/,"")===(contactFormDefaults.privacyHref||"/privacidad").replace(/^\/en(?=\/)/,"") && page.contentId).map(page=>
                  <Link key={page.path} className="cms-btn-secondary mb-3 text-xs" target="_blank" href={"/borradores/"+page.contentId}>Editar página de privacidad ↗</Link>)}
                <ContactFormSectionEditor
                  value={contactFormDefaults}
                  onChange={(next) => {
                    pushHistory(250);
                    setContactFormDefaults(next);
                  }}
                /></>
              )}
            </div>
          </aside>
        )}

        {/* LIENZO CENTRAL */}
        <main className="relative flex min-w-0 flex-1 flex-col items-center overflow-auto bg-[#e9e1d5] p-3 sm:p-5">
          {!editMode && (
            <div className="mb-3 flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-cms-border bg-cms-surface px-4 py-2 text-xs shadow-xs">
              <span className="font-semibold text-cms-text">
                Prueba los enlaces y menús. El formulario del borrador tiene el envío desactivado.
              </span>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-cms-border bg-cms-surface-alt p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("draft")}
                    className={`rounded px-2 py-1 text-[11px] font-semibold ${
                      previewMode === "draft" ? "bg-cms-action text-white" : "text-cms-muted"
                    }`}
                  >
                    Borrador
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewMode("published");
                      setPreviewKey((k) => k + 1);
                    }}
                    className={`rounded px-2 py-1 text-[11px] font-semibold ${
                      previewMode === "published" ? "bg-cms-action text-white" : "text-cms-muted"
                    }`}
                  >
                    Publicado {publishedSeq ? `#${publishedSeq}` : ""}
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Recargar vista previa"
                  onClick={() => {
                    if (previewMode === "draft") void refreshDraftPreview();
                    else setPreviewKey((k) => k + 1);
                  }}
                  className="cms-btn-secondary h-8 px-2.5 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
                <a
                  href={`${siteOrigin}${previewPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cms-btn-secondary h-8 px-2.5 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}

          <div
            className="flex h-full min-h-[300px] shrink-0 justify-center transition-all"
            style={{ width: viewport === "mobile" ? "390px" : "100%", maxWidth: "100%" }}
          >
            <div ref={canvasRef} className="relative h-full w-full overflow-hidden rounded-xl border border-cms-border bg-white shadow-2xl">
              {previewMode === "draft" && (previewError || !previewReady) && (
                <div role="status" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white text-sm">
                  {previewError ? "No se pudo cargar el borrador." : "Cargando borrador…"}
                  <button type="button" className="cms-btn-secondary" onClick={() => void refreshDraftPreview()}>Reintentar</button>
                </div>
              )}
              {previewUrl && <iframe
                ref={iframeRef}
                key={previewUrl}
                src={previewUrl}
                title="Lienzo visual de partes globales Bustos Abogados"
                style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})`, transformOrigin: "top left" }}
                className="block border-0"
              />}
            </div>
          </div>
        </main>
      </div>

      {mediaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-3">
              <h2 className="text-base font-bold text-cms-text">Elegir o subir imagen</h2>
              <button
                type="button"
                aria-label="Cerrar selector"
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

      {publishTrigger && (
        <Confirmation
          title="¿Publicar partes globales en todo el sitio?"
          description="Los cambios globales, incluida la plantilla del blog, se publicarán en español e inglés. Revisa la traducción automática antes de confirmar."
          confirmLabel="Guardar y publicar"
          returnFocus={publishTrigger}
          onCancel={() => setPublishTrigger(undefined)}
          onConfirm={() => void saveAndPublish()}
        />
      )}

      {leaveConfirmTrigger && (
        <Confirmation
          returnFocus={leaveConfirmTrigger}
          title="Hay cambios sin guardar"
          description="Si sales ahora sin guardar, perderás los cambios realizados en las partes globales."
          confirmLabel="Sí, salir"
          onCancel={() => setLeaveConfirmTrigger(null)}
          onConfirm={() => {
            setLeaveConfirmTrigger(null);
            router.push("/paginas");
          }}
        />
      )}
    </div>
  );
}
