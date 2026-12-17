/*
Por qué te di este código: implementa un editor clásico moderno para artículos del blog en paleta Bustos que corrige el bloqueo de scroll vertical, pone título + enlace + redacción arriba y agrupa imagen destacada, categorías, programación, SEO y salud editorial en un panel lateral limpio.
Qué lógica usé: divide el espacio bajo la barra fija en dos contenedores con scroll independiente (panel lateral colapsable de acordeones con resumen y lienzo de escritura centrado), con botón calendario junto a Publicar, enlace editable en línea e índice discreto de subtítulos oculto por defecto.
Por qué este enfoque: toma la rapidez y claridad editorial de los gestores de blogs más populares mejorándola con modo enfoque, lista viva de salud SEO y guardado atómico con respaldo local, manteniendo intacta la plantilla pública AutorIA Blog.
Qué hace paso a paso: consolida el artículo en un documento continuo, permite editar título y slug arriba, redactar con herramientas tipográficas completas, revisar salud SEO, previsualizar en AutorIA Blog y publicar sin salir de la pantalla.
*/
"use client";
import { ContentLanguage } from "../editor/content-language";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type JSONContent } from "@tiptap/react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Circle,
  ExternalLink,
  Eye,
  History,
  ImagePlus,
  LayoutTemplate,
  Link2,
  ListTree,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Save,
  Send,
  Settings2,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { ImagePicker, type ImageSelection } from "../../components/media/image-picker";
import { ArchiveContent } from "../content/archive-content";
import { equalDraftValue } from "../editor/rebase-draft";
import { type StudioDraft } from "../editor/section-builder-types";
import { EditorialDocument, type PreviewDocument } from "../preview/editorial-document";
import { ArticleRichText } from "../rich-text/article-rich-text";
import { BasicSeo, type BasicSeoData } from "../seo/basic-seo";
import { ArticleAuthor, type AuthorChoices } from "./article-author";
import { ArticleSchedule, type ScheduleData } from "./article-schedule";
import { ArticleSlug } from "./article-slug";
import { ArticleTaxonomy, type Term, type TermSelection } from "./article-taxonomy";
import { DuplicateArticle } from "./duplicate-article";

type Grant = { token: string; revisionId: string; expiresAt: string };

type ClassicArticleEditorProps = {
  peerId?:string;
  id: string;
  draft: StudioDraft;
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
  canArchive?: boolean;
};

type ArticleFields = {priority:number;map?:{imageId:string};profile?:{imageId:string}} & Record<string,unknown>;
type ArticleSnapshot = {
  articleFields:ArticleFields;
  title: string;
  eyebrow: string;
  intro: string;
  coverImageId: string | null;
  imageLayout: string;
  imagePosition: string;
  document: JSONContent;
  notes: string;
};

type AccordionKey = "cover" | "taxonomy" | "author" | "schedule" | "summary" | "seo" | "notes";

// Qué hace: genera la ruta pública sugerida cuando un artículo aún no tiene slug asignado.
// Para qué: permitir publicar con un clic generando una URL válida en /recursos o /en/recursos.
// Pasos: normaliza acentos, reemplaza caracteres no alfanuméricos por guiones y antepone el prefijo del idioma.
// Cómo cambiarla: actualiza el prefijo si cambias /recursos por otra ruta pública del blog.
function suggestedArticlePath(title: string, locale: string): string {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-+|-+$/g, "") || "articulo";
  return `${locale === "en" ? "/en" : ""}/recursos/${slug}`;
}

// Qué hace: convierte texto plano en nodos JSON de párrafo válidos para TipTap.
// Para qué: mantener compatibilidad al abrir artículos antiguos sin formato JSON enriquecido.
// Pasos: divide por saltos de línea y retorna nodos paragraph con o sin nodo text interior.
// Cómo cambiarla: añade conversión de líneas especiales si en el futuro importas Markdown.
function plainTextToNodes(text: string): JSONContent[] {
  return text.split("\n").map((line) =>
    line ? { type: "paragraph", content: [{ type: "text", text: line }] } : { type: "paragraph" },
  );
}

// Qué hace: extrae texto plano desde cualquier nodo TipTap JSON para contar palabras y búsquedas rápidas.
// Para qué: mostrar el conteo de palabras, lectura estimada y construir los títulos del índice discreto.
// Pasos: recorre el árbol concatenando las propiedades text encontradas en nodos hijos.
// Cómo cambiarla: incluye etiquetas alternativas si agregas nuevos nodos con texto propio.
function extractDocPlainText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const rec = node as { text?: unknown; content?: unknown };
  if (typeof rec.text === "string") return rec.text;
  if (!Array.isArray(rec.content)) return "";
  return rec.content.map((child) => extractDocPlainText(child)).filter(Boolean).join(" ");
}

// Qué hace: extrae los encabezados H2 y H3 del documento TipTap para poblar el índice rápido oculto.
// Para qué: permitir saltar a cualquier sección de un artículo largo sin ocupar espacio fijo en pantalla.
// Pasos: recorre el contenido buscando nodos heading nivel 2 o 3 no vacíos y registra su orden visual.
// Cómo cambiarla: incluye nivel 4 aquí si deseas también listar sub-apartados en el índice rápido.
function extractEditorHeadings(document: JSONContent): { index: number; level: number; text: string }[] {
  const headings: { index: number; level: number; text: string }[] = [];
  let domIndex = 0;
  for (const node of document.content ?? []) {
    if (node.type === "heading") {
      const level = Number(node.attrs?.level ?? 2);
      const label = extractDocPlainText(node).trim();
      if ((level === 2 || level === 3) && label) {
        headings.push({ index: domIndex, level, text: label });
        domIndex++;
      }
    }
  }
  return headings;
}

// Qué hace: recolecta todos los usageId de imágenes incrustadas en el cuerpo TipTap.
// Para qué: enviar únicamente las imágenes activas presentes en el documento al guardar.
// Pasos: recorre el árbol detectando type === "libraryImage" y acumulando attrs.usageId en un Set.
// Cómo cambiarla: amplía la condición si agregas otro nodo que referencie imágenes de la biblioteca.
function collectDocumentUsageIds(node: unknown, out = new Set<string>()): Set<string> {
  if (!node || typeof node !== "object") return out;
  const rec = node as { type?: unknown; attrs?: { usageId?: unknown }; content?: unknown };
  if (rec.type === "libraryImage" && typeof rec.attrs?.usageId === "string") {
    out.add(rec.attrs.usageId);
  }
  if (Array.isArray(rec.content)) {
    for (const child of rec.content) collectDocumentUsageIds(child, out);
  }
  return out;
}

// Qué hace: unifica hero y bloques rich-text existentes del artículo en un documento continuo para redactar.
// Para qué: abrir tanto artículos nuevos como importados (varios rich-text) sin interfaces fragmentadas tipo Canva.
// Pasos: toma título, antetítulo, resumen y portada del hero, concatena los rich-text en un doc y agrupa selecciones mediaUses.
// Cómo cambiarla: adapta la extracción si se añaden campos nuevos al bloque hero de artículos.
function buildInitialArticleState(draft: StudioDraft): {
  snapshot: ArticleSnapshot;
  coverChoice?: ImageSelection;
  inlineChoices: Record<string, ImageSelection>;
} {
  const hero = draft.blocks.find((b) => b.type === "hero") ?? draft.blocks[0];
  const heroHeading = typeof hero?.data?.heading === "string" ? hero.data.heading : "";
  const title = ["[Borrador sin título]","[Untitled draft]"].includes(draft.title) ? "" : draft.title || heroHeading || "";
  const eyebrow = typeof hero?.data?.eyebrow === "string" ? hero.data.eyebrow : "";
  const intro = typeof hero?.data?.intro === "string" ? hero.data.intro : "";
  const coverImageId = typeof hero?.data?.imageId === "string" ? hero.data.imageId : null;

  const imageLayout = "right";
  const position = String(hero?.data?.imagePosition ?? "");
  const imagePosition = /^\d+% \d+%$/.test(position) ? position : "50% 50%";
  const richBlocks = draft.blocks.filter((b) => b.type === "rich-text");
  const mergedNodes: JSONContent[] = [];
  for (const block of richBlocks) {
    const heading = typeof block.data?.heading === "string" ? block.data.heading.trim() : "";
    if (heading) {
      mergedNodes.push({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: heading }] });
    }
    const rawDoc = block.data?.document as JSONContent | undefined;
    if (rawDoc && rawDoc.type === "doc" && Array.isArray(rawDoc.content)) {
      for (const child of rawDoc.content) {
        mergedNodes.push(structuredClone(child));
      }
    } else if (typeof block.data?.content === "string" && block.data.content.trim()) {
      mergedNodes.push(...plainTextToNodes(block.data.content));
    }
  }

  const document: JSONContent = mergedNodes.length
    ? { type: "doc", content: mergedNodes }
    : { type: "doc", content: [{ type: "paragraph" }] };

  const heroPrefix = hero ? `block:${hero.id}:` : "";
  let coverChoice: ImageSelection | undefined;
  const inlineChoices: Record<string, ImageSelection> = {};
  const richIds = new Set(richBlocks.map((b) => b.id));

  for (const use of draft.mediaUses ?? []) {
    const selection: ImageSelection = {
      mediaId: use.media.id,
      mode: use.decorative ? "decorative" : use.altOverride ? "text" : "inherit",
      alt: use.altOverride ?? undefined,
    };
    if (heroPrefix && use.location === `${heroPrefix}imageId`) {
      coverChoice = selection;
      continue;
    }
    const match = /^block:([^:]+):(document\.media\.[^:]+)$/.exec(use.location);
    if (match && richIds.has(match[1])) {
      inlineChoices[match[2]] = selection;
    }
  }

  return {
    snapshot: {
      articleFields:{priority:0,...(hero?.data?.articleFields as Partial<ArticleFields>)},
      title,
      eyebrow,
      intro,
      coverImageId,
      imageLayout,
      imagePosition,
      document,
      notes: draft.notes ?? "",
    },
    coverChoice,
    inlineChoices,
  };
}

// Qué hace: envuelve cada bloque de ajustes laterales en un acordeón compacto con resumen cuando está cerrado.
// Para qué: replicar y mejorar la limpieza de la barra lateral tipo WordPress con estética Bustos sin saturar la pantalla.
// Pasos: renderiza botón accesible con aria-expanded, título, resumen vivo y despliega el cuerpo cuando open === true.
// Cómo cambiarla: ajusta estilos o espaciado si agregas un icono o insignia extra en el encabezado.
function SidebarAccordion({
  id,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="border-b border-cms-border">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-12 w-full items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-cms-surface-alt"
      >
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#201915]">{title}</p>
          {!open && <p className="truncate text-[11px] text-cms-muted">{summary}</p>}
        </div>
        <ChevronDown className={`h-4 w-4 shrink-0 text-cms-muted transition ${open ? "rotate-180 text-cms-action" : ""}`} />
      </button>
      {open && <div className="bg-cms-surface-alt/50 px-4 pb-4 pt-1">{children}</div>}
    </section>
  );
}

// Qué hace: renderiza el editor clásico y fluido para redactar, organizar, previsualizar y publicar artículos del blog.
// Para qué: superar la simplicidad de WordPress con identidad Bustos, scroll fluido sin bloqueos y plantilla AutorIA Blog automática.
// Pasos: separa barra fija superior, panel lateral con scroll independiente, lienzo centrado con título + slug en línea + editor rico e índice oculto.
// Cómo cambiarla: añade nuevas comprobaciones al checklist de salud o nuevos acordeones laterales según evolucionen las guías editoriales.
export function BlogArticleClassicEditorWorkspace({
  id, peerId,
  draft,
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
}: ClassicArticleEditorProps) {
  const router = useRouter();
  const initial = useMemo(() => buildInitialArticleState(draft), [draft]);

  const [title, setTitle] = useState(initial.snapshot.title);
  const [eyebrow, setEyebrow] = useState(initial.snapshot.eyebrow);
  const [intro, setIntro] = useState(initial.snapshot.intro);
  const imageLayout="right";
  const [articleFields,setArticleFields]=useState(initial.snapshot.articleFields);
  const [artChoices,setArtChoices]=useState<Record<string,ImageSelection>>({});
  const [ready,setReady]=useState(false);
  const bodyRef=useRef<HTMLDivElement>(null);
  const [layout,setLayout]=useState<{left:number;top:number;width:number;height:number;fontSize:number}>();
  useEffect(()=>{
    const box=bodyRef.current;
    if(!box || !renderer || !ready)return;
    const observer=new ResizeObserver(()=>{
      canvas.current?.contentWindow?.postMessage({type:"cms:body-height",height:box.offsetHeight},renderer);
    });
    observer.observe(box);
    return ()=>observer.disconnect();
  },[renderer,ready,layout?.width]);
  const canvas=useRef<HTMLIFrameElement>(null);

  const [canvasError,setCanvasError]=useState("");
  const [imagePosition, setImagePosition] = useState(initial.snapshot.imagePosition);
  const [focusX, focusY] = imagePosition.split(" ").map(part => parseInt(part, 10));
  const [coverImageId, setCoverImageId] = useState<string | null>(initial.snapshot.coverImageId);
  const [document, setDocument] = useState<JSONContent>(initial.snapshot.document);
  const [plainBody, setPlainBody] = useState(() => extractDocPlainText(initial.snapshot.document));
  const [notes, setNotes] = useState(initial.snapshot.notes);
  const [baseline, setBaseline] = useState<ArticleSnapshot>(initial.snapshot);

  const [coverChoice, setCoverChoice] = useState<ImageSelection | undefined>(initial.coverChoice);
  const [inlineChoices, setInlineChoices] = useState<Record<string, ImageSelection>>(initial.inlineChoices);

  const [version, setVersion] = useState(draft.lockVersion);
  const [baseRevisionId, setBaseRevisionId] = useState(draft.baseRevisionId);
  const [livePublishedPath, setLivePublishedPath] = useState(publishedPath);
  const [livePendingPath, setLivePendingPath] = useState(pendingPath);
  const [publishedNow, setPublishedNow] = useState(isPublished);

  useEffect(() => {
    setVersion(draft.lockVersion);
    setBaseRevisionId(draft.baseRevisionId);
    setLivePublishedPath(publishedPath);
    setLivePendingPath(pendingPath);
    setPublishedNow(isPublished);
  }, [draft.lockVersion, draft.baseRevisionId, publishedPath, pendingPath, isPublished]);

  const [feedback, setFeedback] = useState<{ state: "saving" | "saved" | "error"; message?: string }>();
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [focusMode, setFocusMode] = useState(true);
  const [openAccordion, setOpenAccordion] = useState<AccordionKey | null>(null);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [editorTocOpen, setEditorTocOpen] = useState(false);

  const pathPrefix = `${locale === "en" ? "/en" : ""}/recursos/`;
  const activeRoutePath = livePendingPath ?? livePublishedPath;
  const [inlineSlugEditing, setInlineSlugEditing] = useState(false);
  const [inlineSlugValue, setInlineSlugValue] = useState(() =>
    activeRoutePath?.startsWith(pathPrefix) ? activeRoutePath.slice(pathPrefix.length) : "",
  );
  const [inlineSlugBusy, setInlineSlugBusy] = useState(false);
  const [inlineSlugMsg, setInlineSlugMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!inlineSlugEditing && activeRoutePath?.startsWith(pathPrefix)) {
      setInlineSlugValue(activeRoutePath.slice(pathPrefix.length));
    }
  }, [activeRoutePath, inlineSlugEditing, pathPrefix]);

  const [mediaModal, setMediaModal] = useState<{
    heading: string;
    onPicked: (selection: ImageSelection) => void;
    trigger?: HTMLElement | null;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [previewGrant, setPreviewGrant] = useState<Grant>();
  const [fallbackDoc, setFallbackDoc] = useState<PreviewDocument>();

  const [publishConfirm, setPublishConfirm] = useState<HTMLButtonElement>();
  const [leaveConfirmTrigger, setLeaveConfirmTrigger] = useState<HTMLElement | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);
  const [reauthEmail, setReauthEmail] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const [reauthError, setReauthError] = useState<string | null>(null);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [localBackupBanner, setLocalBackupBanner] = useState<{ savedAt: number; snapshot: ArticleSnapshot } | null>(null);

  const savingRef = useRef(false);
  const publishingRef = useRef(false);
  const mainScrollRef = useRef<HTMLElement>(null);
  const sidebarScrollRef = useRef<HTMLElement>(null);
  const previewIframeRef = useRef<HTMLIFrameElement>(null);
  const previewBtnRef = useRef<HTMLButtonElement>(null);
  const mobileSettingsBtnRef = useRef<HTMLButtonElement>(null);
  // código nuevo edizon
  const tocContainerRef = useRef<HTMLDivElement>(null);

  useEffect(()=>{
    if(!renderer||!canvas.current)return;
    const abort=new AbortController();
    setReady(false);
    (async()=>{
      const params=new URLSearchParams({revisionId:id,source:"draft",origin:renderer});
      const response=await fetch("/api/admin/v1/preview?"+params,{method:"POST",signal:abort.signal});
      if(!response.ok)throw Error();
      const grant:Grant=await response.json();
      if(abort.signal.aborted||!canvas.current)return;
      const form=window.document.createElement("form");
      form.method="POST"; form.action=renderer+"/preview/session"; form.target=canvas.current.name;
      for(const [name,value] of Object.entries({token:grant.token,snapshot:grant.revisionId,mode:"article"})){
        const input=window.document.createElement("input");input.type="hidden";input.name=name;input.value=value;form.append(input);
      }
      window.document.body.append(form);form.submit();form.remove();
    })().catch(()=>{if(!abort.signal.aborted)setCanvasError("No se pudo cargar la plantilla. Puedes seguir escribiendo aquí.")});
    return ()=>abort.abort();
  },[renderer,id,version]);

  useEffect(()=>{
    function receive(e:MessageEvent){
      if(!renderer||e.origin!==renderer)return;
      if(e.source===previewIframeRef.current?.contentWindow && e.data?.type==="cms:language"){
        if(livePublishedPath && typeof e.data.href==="string" && /^\/(?![\/\\])/.test(e.data.href))previewIframeRef.current!.src=renderer+e.data.href;
        else setPreviewError("El artículo aún no tiene una traducción publicada.");
        return;
      }
      if(e.source!==canvas.current?.contentWindow)return;
      if(e.data?.type==="cms:article-layout"){
        const {left,top,width,height,fontSize}=e.data;
        if([left,top,width,height].every(Number.isFinite))setLayout({left,top,width,height,fontSize});
        return;
      }
      if(e.data?.type!=="cms:article")return;
      const {key,value}=e.data;
      if(key==="ready"){setReady(true);return}
      if(!canWrite)return;

      if(["cover","map","profile"].includes(key)&&canReadMedia){
        setMediaModal({heading:"Elegir imagen del artículo",trigger:canvas.current,onPicked:s=>{
          if(key==="cover"){setCoverChoice(s);setCoverImageId(s.mediaId)}
          else {setArtChoices(prev=>({...prev,[key]:s}));setArticleFields(prev=>({...prev,[key]:{imageId:s.mediaId}}))}
        }});
        return;
      }
      if(typeof value!=="string")return;
      if(key==="title")setTitle(value);
      else if(key==="eyebrow")setEyebrow(value);
      else if(key==="intro")setIntro(value);
      else if(["backLabel","asideTitle","asideLabel","asideText","asideButton","sourceTitle","sourceText","contactTitle","contactText","phone","email","profileTitle","profileText","profileLink","byline"].includes(key))setArticleFields(prev=>({...prev,[key]:value}));
    }
    window.addEventListener("message",receive);
    return ()=>window.removeEventListener("message",receive);
  },[renderer,canWrite,canReadMedia,livePublishedPath]);
  useEffect(()=>{
    if(!coverImageId)setImages(prev=>{const next={...prev};delete next.cover;return next});
  },[coverImageId]);
  const [images,setImages]=useState<Record<string,string>>({});
  useEffect(()=>{
    let active=true;
    for(const [key,selection] of Object.entries({...artChoices,cover:coverChoice})){
      if(!selection || (key==="cover" && selection.mediaId===initial.snapshot.coverImageId))continue;
      fetch("/api/admin/media/"+selection.mediaId+"/file").then(r=>{if(!r.ok)throw Error();return r.blob()}).then(blob=>{
        const reader=new FileReader();
        reader.onload=()=>{if(active)setImages(prev=>({...prev,[key]:String(reader.result)}))};
        reader.readAsDataURL(blob);
      }).catch(()=>{if(active)setCanvasError("La imagen no se pudo cargar.")});
    }
    return ()=>{active=false};
  },[coverChoice,artChoices,initial.snapshot.coverImageId]);
  useEffect(()=>{
    if(ready && renderer)canvas.current?.contentWindow?.postMessage({type:"cms:article-values",write:canWrite,values:{...articleFields,title,intro,...(eyebrow?{eyebrow}:{})},images,coverImageId,imagePosition},renderer);
  },[ready,renderer,canWrite,articleFields,title,intro,eyebrow,images,coverImageId,imagePosition]);
  const currentSnapshot: ArticleSnapshot = useMemo(() => ({
    articleFields,
    title,
    eyebrow,
    intro,
    coverImageId,
    imageLayout,
    imagePosition,
    document,
    notes,
  }), [articleFields, title, eyebrow, intro, coverImageId, imageLayout, imagePosition, document, notes]);

  const dirty = useMemo(() => !equalDraftValue(currentSnapshot, baseline), [currentSnapshot, baseline]);

  const wordStats = useMemo(() => {
    const words = `${title} ${intro} ${plainBody}`.trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return { words, minutes };
  }, [title, intro, plainBody]);

  const editorHeadings = useMemo(() => extractEditorHeadings(document), [document]);

  const healthChecks = useMemo(() => {
    const titleLen = title.trim().length;
    const checks = [
      { label: "Título claro (25–120 caracteres)", ok: titleLen >= 25 && titleLen <= 120 },
      { label: "Imagen destacada asignada", ok: Boolean(coverImageId) },
      { label: "Resumen / bajada escrita", ok: intro.trim().length >= 30 },
      { label: "Incluye subtítulos H2 o H3", ok: editorHeadings.length > 0 },
      { label: "Categoría asignada", ok: Boolean(taxonomy?.selection.ids.length) },
      { label: "Autor seleccionado", ok: Boolean(author?.authorId) },
    ];
    return { checks, done: checks.filter((c) => c.ok).length, total: checks.length };
  }, [author?.authorId, coverImageId, editorHeadings.length, intro, taxonomy?.selection.ids.length, title]);

  // Qué hace: sincroniza de inmediato lockVersion y rutas tras mutaciones en paneles laterales o inline.
  // Para qué: impedir conflictos 409 entre cambios de URL, autor, categoría, SEO y guardado de texto.
  // Pasos: actualiza selectivamente versión, pendingPath, publishedPath, estado published y baseRevisionId.
  // Cómo cambiarla: agrega nuevos campos si añades otra acción directa sobre el borrador.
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

  // Qué hace: guarda una copia de respaldo en localStorage mientras existan cambios sin guardar.
  // Para qué: proteger al redactor ante cierres accidentales, caídas de red o expiración de sesión.
  // Pasos: serializa currentSnapshot junto con la marca temporal bajo la clave del artículo.
  // Cómo cambiarla: ajusta la clave o el throttling en el useEffect asociado.
  const writeLocalBackup = useCallback(() => {
    if (!canWrite || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        `cms-article-backup:${id}`,
        JSON.stringify({ savedAt: Date.now(), snapshot: currentSnapshot }),
      );
    } catch {
      // Ignora cuota llena de almacenamiento local
    }
  }, [canWrite, currentSnapshot, id]);

  // Qué hace: limpia el respaldo temporal de localStorage cuando el servidor confirma el guardado.
  // Para qué: evitar mostrar avisos de recuperación cuando los datos ya están seguros en PostgreSQL.
  // Pasos: remueve cms-article-backup:<id> de localStorage controlando posibles excepciones.
  // Cómo cambiarla: sincroniza el nombre de clave si modificas writeLocalBackup.
  const clearLocalBackup = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(`cms-article-backup:${id}`);
    } catch {
      // Ignora restricciones del navegador
    }
  }, [id]);

  useEffect(() => {
    if (!canWrite || typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(`cms-article-backup:${id}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { savedAt?: number; snapshot?: ArticleSnapshot };
      if (!parsed?.snapshot || equalDraftValue(parsed.snapshot, initial.snapshot)) {
        clearLocalBackup();
        return;
      }
      setLocalBackupBanner({
        savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : Date.now(),
        snapshot: parsed.snapshot,
      });
    } catch {
      clearLocalBackup();
    }
  }, [canWrite, clearLocalBackup, id, initial.snapshot]);

  useEffect(() => {
    if (!dirty || !canWrite) return;
    const timer = window.setTimeout(() => writeLocalBackup(), 500);
    return () => window.clearTimeout(timer);
  }, [dirty, canWrite, writeLocalBackup]);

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
    if (!mobileSettingsOpen && !mediaModal && !previewOpen && !conflictOpen && !reauthOpen && !editorTocOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (reauthOpen) { setReauthOpen(false); return; }
      if (conflictOpen) { setConflictOpen(false); return; }
      if (mediaModal) {
        const trigger = mediaModal.trigger;
        setMediaModal(null);
        trigger?.focus();
        return;
      }
      if (previewOpen) {
        setPreviewOpen(false);
        previewBtnRef.current?.focus();
        return;
      }
      if (editorTocOpen) {
        setEditorTocOpen(false);
        return;
      }
      if (mobileSettingsOpen) {
        setMobileSettingsOpen(false);
        mobileSettingsBtnRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [conflictOpen, editorTocOpen, mediaModal, mobileSettingsOpen, previewOpen, reauthOpen]);

  // código nuevo edizon
  useEffect(() => {
    if (!editorTocOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (tocContainerRef.current && !tocContainerRef.current.contains(event.target as Node)) {
        setEditorTocOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [editorTocOpen]);

  // Qué hace: guarda en una sola petición título, antetítulo, resumen, portada, documento TipTap y notas.
  // Para qué: evitar errores 409 y consolidar el contenido con migración segura de imágenes en servidor.
  // Pasos: valida título, filtra imágenes activas del doc, envía PATCH /article y actualiza versión/baseline.
  // Cómo cambiarla: añade nuevos campos de nivel superior en el payload si amplías ArticleSnapshot.
  async function changeLocale(){
    if(dirty && !(await saveArticle())) return;
    await new Promise(resolve=>setTimeout(resolve,50));
    window.location.assign("/borradores/"+peerId);
  }

  const saveArticle = useCallback(async (): Promise<{ lockVersion: number } | null> => {
    if (!canWrite || savingRef.current) return null;
    if (!title.trim()) {
      setFeedback({ state: "error", message: "Escribe un título antes de guardar el artículo." });
      return null;
    }

    savingRef.current = true;
    setIsSaving(true);
    setFeedback({ state: "saving", message: "Guardando borrador…" });

    try {
      const activeUsages = collectDocumentUsageIds(document);
      const bodyImageChoices = Object.entries(inlineChoices)
        .filter(([path]) => activeUsages.has(path.replace(/^document\.media\./, "")))
        .map(([path, sel]) => ({
          path,
          id: sel.mediaId,
          mode: sel.mode,
          ...(sel.alt ? { alt: sel.alt } : {}),
        }));
      const heroImageChoices = coverImageId && coverChoice && coverChoice.mediaId === coverImageId
        ? [{
            path: "imageId",
            id: coverImageId,
            mode: coverChoice.mode,
            ...(coverChoice.alt ? { alt: coverChoice.alt } : {}),
          }]
        : [];

      const response = await fetch(`/api/admin/drafts/${encodeURIComponent(id)}/article`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          eyebrow: eyebrow.trim(),
          intro: intro.trim(),
          coverImageId,
          imageLayout,
          imagePosition,
          document,
          notes,
          lockVersion: version,
          baseRevisionId,
          articleFields,
          heroImageChoices:[...heroImageChoices,...Object.entries(artChoices).map(([key,s])=>({path:"articleFields."+key+".imageId",id:s.mediaId,mode:s.mode,alt:s.alt}))],
          bodyImageChoices,
        }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 401) {
        writeLocalBackup();
        setReauthOpen(true);
        throw new Error("Tu sesión expiró. Inicia sesión para guardar sin perder tus cambios.");
      }
      if (response.status === 409) {
        writeLocalBackup();
        setConflictOpen(true);
        throw new Error("El artículo fue modificado en otra sesión o pestaña.");
      }
      if (!response.ok || typeof result?.lockVersion !== "number") {
        throw new Error(typeof result?.message === "string" && response.status < 500
          ? result.message
          : "No se pudo guardar el borrador del artículo.");
      }

      const savedSnapshot: ArticleSnapshot = {
        articleFields,
        title: typeof result.title === "string" ? result.title : title.trim(),
        eyebrow,
        intro,
        coverImageId,
        imageLayout,
        imagePosition,
        document,
        notes: typeof result.notes === "string" ? result.notes : notes,
      };
      setVersion(result.lockVersion);
      setBaseline(savedSnapshot);
      setLocalBackupBanner(null);
      clearLocalBackup();
      setFeedback({ state: "saved", message: "Borrador guardado correctamente." });
      router.refresh();
      return { lockVersion: result.lockVersion };
    } catch (cause) {
      writeLocalBackup();
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo guardar el borrador." });
      return null;
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }, [
    baseRevisionId,
    canWrite,
    clearLocalBackup,
    articleFields,artChoices,coverChoice,
    coverImageId,
    imageLayout,
    imagePosition,
    document,
    eyebrow,
    id,
    inlineChoices,
    intro,
    notes,
    router,
    title,
    version,
    writeLocalBackup,
  ]);

  useEffect(() => {
    function onSaveShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (canWrite && dirty) void saveArticle();
      }
    }
    window.addEventListener("keydown", onSaveShortcut);
    return () => window.removeEventListener("keydown", onSaveShortcut);
  }, [canWrite, dirty, saveArticle]);

  // Qué hace: guarda la URL corta directamente desde la fila editable situada debajo del título.
  // Para qué: replicar la agilidad de WordPress sin obligar a buscar el campo en el panel lateral.
  // Pasos: envía PUT /api/admin/posts/:id/slug con lockVersion actual, sincroniza versión y cierra la edición en línea.
  // Cómo cambiarla: agrega validación de formato de slug previa en cliente si deseas dar sugerencias instantáneas.
  async function saveInlineSlug() {
    if (!canWrite || inlineSlugBusy) return;
    const clean = inlineSlugValue.trim();
    if (!clean) {
      setInlineSlugMsg("Escribe un fragmento de URL antes de guardar.");
      return;
    }
    setInlineSlugBusy(true);
    setInlineSlugMsg(null);
    try {
      const response = await fetch(`/api/admin/posts/${encodeURIComponent(id)}/slug`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: clean, lockVersion: version }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo guardar la URL.");
      }
      if (typeof result?.lockVersion === "number" && typeof result?.path === "string") {
        syncDraftMutation({
          lockVersion: result.lockVersion,
          ...(publishedNow ? { publishedPath: result.path } : { pendingPath: result.path }),
        });
      }
      setInlineSlugEditing(false);
      setFeedback({ state: "saved", message: `Enlace guardado: ${result.path}` });
      router.refresh();
    } catch (err) {
      setInlineSlugMsg(err instanceof Error ? err.message : "No se pudo guardar la URL.");
    } finally {
      setInlineSlugBusy(false);
    }
  }

  // Qué hace: desplaza suavemente el área de escritura hacia un encabezado H2 o H3 elegido desde el índice oculto.
  // Para qué: permitir navegar artículos extensos en un clic sin dejar un panel fijo estorbando el texto.
  // Pasos: ubica los encabezados dentro de .cms-prosemirror dentro de mainScrollRef y llama scrollIntoView.
  // Cómo cambiarla: añade nivel 4 al selector querySelectorAll si lo incluyes en extractEditorHeadings.
  function jumpToEditorHeading(headingIndex: number) {
    const container = mainScrollRef.current;
    if (!container) return;
    const nodes = container.querySelectorAll(".cms-prosemirror h2, .cms-prosemirror h3");
    const target = nodes[headingIndex] as HTMLElement | undefined;
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    setEditorTocOpen(false);
  }

  // Qué hace: abre la sección de Programar publicación en escritorio o en el cajón móvil y la enfoca.
  // Para qué: conectar el botón calendario 📅 junto a Publicar igual que en plataformas modernas de blogs.
  // Pasos: desactiva modo enfoque si estaba activo, abre el acordeón schedule y desliza hasta su contenedor.
  // Cómo cambiarla: ajusta el retardo si agregas animaciones al acordeón.
  function openScheduleSection() {
    setFocusMode(false);
    setOpenAccordion("schedule");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileSettingsOpen(true);
    }
    window.setTimeout(() => {
      window.document.getElementById("accordion-schedule")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  }

  // Qué hace: abre la vista previa real del artículo renderizado con la plantilla oficial AutorIA Blog.
  // Para qué: comprobar en escritorio o móvil cómo quedará publicado antes de enviar cambios a producción.
  // Pasos: persiste cambios si está dirty, pide un token HMAC de vista previa y envía el formulario al iframe.
  // Cómo cambiarla: adapta la vista alternativa si se usa fuera del entorno multi-origen local.
  const openBlogPreview = useCallback(async () => {
    if (dirty && canWrite) {
      const saved = await saveArticle();
      if (!saved) return;
    }
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewError(undefined);
    const origin = renderer ?? window.location.origin;

    try {
      const params = new URLSearchParams({ revisionId: id, source: "draft" });
      if (renderer) params.set("origin", renderer);
      const issued = await fetch(`/api/admin/v1/preview?${params}`, { method: "POST" });
      if (issued.status === 401) {
        setReauthOpen(true);
        throw new Error("Tu sesión expiró. Inicia sesión para abrir la vista previa.");
      }
      if (!issued.ok) {
        const err = await issued.json().catch(() => null);
        throw new Error(typeof err?.message === "string" ? err.message : "No se pudo abrir la vista previa.");
      }
      const grant = await issued.json() as Grant;
      if (renderer) {
        setPreviewGrant(grant);
        setPreviewLoading(false);
        return;
      }
      const docRes = await fetch("/api/v1/preview/document", {
        cache: "no-store",
        headers: { Authorization: `Bearer ${grant.token}`, "X-Bustos-Preview-Origin": origin },
      });
      if (!docRes.ok) throw new Error("No se pudo cargar el documento de vista previa.");
      setFallbackDoc(await docRes.json() as PreviewDocument);
      setPreviewLoading(false);
    } catch (err) {
      setPreviewLoading(false);
      setPreviewError(err instanceof Error ? err.message : "No se pudo cargar la vista previa.");
    }
  }, [canWrite, dirty, id, renderer, saveArticle]);

  useEffect(() => {
    if (!previewOpen || !renderer || !previewGrant || !previewIframeRef.current) return;
    const form = window.document.createElement("form");
    form.method = "POST";
    form.action = `${renderer}/preview/session`;
    form.target = previewIframeRef.current.name;
    // código nuevo edizon: solicita vista previa en modo solo lectura sin controles de edición
    for (const [name, value] of Object.entries({ token: previewGrant.token, snapshot: previewGrant.revisionId, mode: "readonly" })) {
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
  }, [previewGrant, previewOpen, renderer]);

  // Qué hace: publica o actualiza el artículo en el blog protegiendo contra doble envío y guardando si hace falta.
  // Para qué: hacer la publicación tan directa como un clic sin obligar a guardar antes manualmente.
  // Pasos: bloquea con publishingRef, guarda si dirty tomando el nuevo lockVersion, llama POST /publish y refresca estado.
  // Cómo cambiarla: agrega confirmaciones o reglas de salud editorial mínimas antes de publicar si lo deseas.
  async function handlePublish() {
    if (publishingRef.current) return;
    publishingRef.current = true;
    setIsPublishing(true);
    setPublishConfirm(undefined);

    try {
      let currentLockVersion = version;
      if (dirty && canWrite) {
        const saved = await saveArticle();
        if (!saved) return;
        currentLockVersion = saved.lockVersion;
      }

      const targetPath = livePendingPath ?? livePublishedPath ?? suggestedArticlePath(title, locale);
      setFeedback({ state: "saving", message: "Publicando artículo…" });

      const response = await fetch(`/api/admin/drafts/${encodeURIComponent(id)}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirm: true,
          lockVersion: currentLockVersion,
          baseRevisionId,
          path: targetPath,
        }),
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
        throw new Error("El borrador cambió en otro lugar antes de publicar.");
      }
      if (!response.ok) {
        throw new Error(typeof result?.message === "string" ? result.message : "No se pudo publicar el artículo.");
      }

      setVersion(result.lockVersion);
      if (result.revisionId) setBaseRevisionId(result.revisionId);
      setLivePublishedPath(result.path ?? targetPath);
      setLivePendingPath(null);
      setPublishedNow(true);
      setFeedback({ state: "saved", message: "¡Artículo publicado en el blog!" });
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo publicar." });
    } finally {
      publishingRef.current = false;
      setIsPublishing(false);
    }
  }

  const publicUrl = livePublishedPath && renderer ? `${renderer}${livePublishedPath}` : undefined;
  const activeAuthorName = author?.choices.find((c) => c.id === author.authorId)?.name;
  const selectedCategoryNames = taxonomy?.terms
    .filter((t) => taxonomy.selection.ids.includes(t.id))
    .map((t) => t.name) ?? [];
  const toggleAccordion = (key: AccordionKey) => setOpenAccordion((prev) => (prev === key ? null : key));

  const sidebarAccordions = (
    <div className="flex flex-col">
      <div className="border-b border-cms-border bg-[#fbf8f3] px-4 py-3 text-xs">
        <p className="flex items-center gap-1.5 font-bold text-[#201915]">
          <LayoutTemplate className="h-3.5 w-3.5 text-cms-action" />
          <span>Plantilla: AutorIA Blog</span>
        </p>
        <p className="mt-1 leading-relaxed text-[11px] text-cms-muted">
          Todos los artículos comparten esta plantilla.{" "}
          <Link href={"/partes-globales?tab=blog&idioma="+locale} target="_blank" rel="noopener" className="font-semibold text-cms-action underline">Editar plantilla del blog</Link>
        </p>
      </div>

      <div className="grid gap-2 p-4">
              <div ref={tocContainerRef} className="relative">
                <button
                  type="button"
                  aria-expanded={editorTocOpen}
                  onClick={() => setEditorTocOpen((v) => !v)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 text-xs font-semibold text-cms-text transition hover:border-cms-action"
                  title="Ver esquema de subtítulos del artículo"
                >
                  <ListTree className="h-3.5 w-3.5 text-cms-action" />
                  <span>Índice ({editorHeadings.length})</span>
                </button>
                {editorTocOpen && (
                  <div
                    role="dialog"
                    aria-label="Índice del artículo"
                    className="relative z-20 mt-1.5 w-full rounded-xl border border-cms-border-strong bg-white p-2.5 shadow-xl"
                  >
                    <div className="mb-1.5 flex items-center justify-between border-b border-cms-border px-1.5 pb-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-cms-muted">Esquema del artículo</span>
                      <button type="button" onClick={() => setEditorTocOpen(false)} className="text-[11px] font-semibold text-cms-action">Cerrar</button>
                    </div>
                    {editorHeadings.length > 0 ? (
                      <ul className="max-h-60 space-y-0.5 overflow-y-auto">
                        {editorHeadings.map((h) => (
                          <li key={`${h.index}-${h.text}`}>
                            <button
                              type="button"
                              onClick={() => jumpToEditorHeading(h.index)}
                              className={`w-full truncate rounded-lg px-2 py-1.5 text-left text-xs hover:bg-cms-surface-alt ${
                                h.level === 3 ? "pl-5 text-cms-muted" : "font-semibold text-cms-text"
                              }`}
                            >
                              {h.text}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="space-y-1.5 px-1.5 py-2 text-xs leading-relaxed text-cms-muted">
                        <p className="font-semibold text-cms-text">Aún no hay subtítulos en este artículo.</p>
                        <p>
                          Escribe <code className="rounded bg-cms-surface-alt px-1 font-mono text-cms-action"># </code> o{" "}
                          <code className="rounded bg-cms-surface-alt px-1 font-mono text-cms-action">## </code> seguido de un espacio, o elige{" "}
                          <strong>Título 2</strong> en la isla flotante para generar el índice automáticamente.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {/* Enlace / Slug en línea debajo del título (estilo rápido WordPress) */}
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-cms-surface-alt px-3 py-2 text-xs">
                <Link2 className="h-3.5 w-3.5 shrink-0 text-cms-action" />
                <span className="font-semibold text-cms-muted">Enlace:</span>
                {inlineSlugEditing && !publishedNow ? (
                  <div className="flex flex-1 flex-wrap items-center gap-1.5">
                    <span className="text-cms-muted">{pathPrefix}</span>
                    <input
                      type="text"
                      aria-label="URL corta en línea"
                      value={inlineSlugValue}
                      maxLength={120}
                      onChange={(e) => setInlineSlugValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); void saveInlineSlug(); }
                        if (e.key === "Escape") { setInlineSlugEditing(false); setInlineSlugMsg(null); }
                      }}
                      className="min-h-8 min-w-[160px] flex-1 rounded border border-cms-border-strong bg-white px-2 text-xs text-cms-text"
                    />
                    <button
                      type="button"
                      disabled={inlineSlugBusy}
                      onClick={() => void saveInlineSlug()}
                      className="rounded-md bg-cms-action px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {inlineSlugBusy ? "Guardando…" : "Guardar enlace"}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setInlineSlugEditing(false); setInlineSlugMsg(null); }}
                      className="rounded-md border border-cms-border bg-white px-2 py-1 text-xs font-semibold text-cms-text"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <span className="truncate font-mono text-[11px] text-cms-text">
                      {activeRoutePath || suggestedArticlePath(title, locale)}
                    </span>
                    {!publishedNow && canWrite && (
                      <button
                        type="button"
                        onClick={() => {
                          setInlineSlugMsg(null);
                          if (!inlineSlugValue && !activeRoutePath) {
                            const suggested = suggestedArticlePath(title, locale);
                            setInlineSlugValue(suggested.startsWith(pathPrefix) ? suggested.slice(pathPrefix.length) : "");
                          }
                          setInlineSlugEditing(true);
                        }}
                        className="rounded border border-cms-border bg-white px-2 py-0.5 text-[11px] font-semibold text-cms-action hover:border-cms-action"
                      >
                        Editar enlace
                      </button>
                    )}
                    {publicUrl && (
                      <a
                        href={publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-cms-action hover:underline"
                      >
                        <span>Abrir</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
              {inlineSlugMsg && <Feedback state="error" message={inlineSlugMsg} />}

      </div>
      <label className="grid gap-1 p-4 text-sm font-semibold">Prioridad para recomendaciones
        <select className="cms-input" disabled={!canWrite} value={articleFields.priority} onChange={e=>setArticleFields({...articleFields,priority:Number(e.target.value)})}>
          {[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n===0?"0 · Normal":n===5?"5 · Máxima":n}</option>)}
        </select>
      </label>
      <SidebarAccordion
        id="accordion-cover"
        title="Imagen destacada"
        summary={coverImageId ? "Con portada asignada" : "Sin portada"}
        open={openAccordion === "cover"}
        onToggle={() => toggleAccordion("cover")}
      >
        <div className="space-y-3 pt-1">
          {coverImageId ? (
            <div className="relative overflow-hidden rounded-xl border border-cms-border bg-white">
              <img
                src={`/api/admin/media/${encodeURIComponent(coverImageId)}/file`}
                alt={coverChoice?.alt || title || "Portada del artículo"}
                className="h-36 w-full cursor-move touch-none object-cover"
                draggable={false}
                style={{ objectPosition: imagePosition }}
                onPointerDown={e => {
                  if (!canWrite) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const startX = e.clientX, startY = e.clientY;
                  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
                  e.currentTarget.onpointermove = event => {
                    setImagePosition(`${clamp(focusX - 100 * (event.clientX - startX) / rect.width)}% ${clamp(focusY - 100 * (event.clientY - startY) / rect.height)}%`);
                  };
                  e.currentTarget.onlostpointercapture = function () { (this as HTMLImageElement).onpointermove = null; };
                }}
              />
              {canWrite && (
                <button
                  type="button"
                  title="Quitar portada"
                  aria-label="Quitar portada"
                  onClick={() => {
                    setCoverImageId(null);
                    setCoverChoice(undefined);
                  }}
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-red-700 shadow ring-1 ring-black/10 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-cms-muted">Se muestra arriba del artículo y en /recursos.</p>
          )}
          {coverImageId && canWrite && <fieldset className="grid gap-2 text-xs">
            <p>Arrastra la foto para ajustar el encuadre o usa los controles.</p>
            <label>Horizontal · {focusX}%<input className="block w-full accent-cms-action" type="range" value={focusX} onChange={e => setImagePosition(`${e.target.value}% ${focusY}%`)} /></label>
            <label>Vertical · {focusY}%<input className="block w-full accent-cms-action" type="range" value={focusY} onChange={e => setImagePosition(`${focusX}% ${e.target.value}%`)} /></label>
            <button type="button" className="cms-btn-secondary" onClick={() => setImagePosition("50% 50%")}>Centrar foto</button>
          </fieldset>}
          {canWrite && canReadMedia && (
            <button
              type="button"
              onClick={(e) =>
                setMediaModal({
                  heading: "Elegir imagen de portada",
                  trigger: e.currentTarget,
                  onPicked: (sel) => {
                    setCoverImageId(sel.mediaId);
                    setCoverChoice(sel);
                  },
                })
              }
              className="cms-btn-secondary min-h-10 w-full text-xs font-semibold"
            >
              <ImagePlus className="h-4 w-4 text-cms-action" />
              <span>{coverImageId ? "Cambiar portada" : "Elegir portada"}</span>
            </button>
          )}
        </div>
      </SidebarAccordion>

      {taxonomy && (
        <SidebarAccordion
          id="accordion-taxonomy"
          title="Categorías y etiquetas"
          summary={selectedCategoryNames.length ? selectedCategoryNames.join(", ") : "Sin categoría"}
          open={openAccordion === "taxonomy"}
          onToggle={() => toggleAccordion("taxonomy")}
        >
          <ArticleTaxonomy
            article={id}
            locale={locale}
            terms={taxonomy.terms}
            selection={taxonomy.selection}
            lockVersion={version}
            onVersionChange={(nextVer) => syncDraftMutation({ lockVersion: nextVer })}
          />
        </SidebarAccordion>
      )}

      {author && (
        <SidebarAccordion
          id="accordion-author"
          title="Autoría y URL"
          summary={activeAuthorName ? `Por ${activeAuthorName}` : "Sin autor asignado"}
          open={openAccordion === "author"}
          onToggle={() => toggleAccordion("author")}
        >
          <div className="space-y-4">
            <ArticleAuthor
              article={id}
              data={author}
              lockVersion={version}
              onVersionChange={(nextVer) => syncDraftMutation({ lockVersion: nextVer })}
            />
            <ArticleSlug
              id={id}
              locale={locale}
              lockVersion={version}
              path={activeRoutePath ?? undefined}
              published={publishedNow}
              onUpdated={({ lockVersion: nextVer, path }) =>
                syncDraftMutation({
                  lockVersion: nextVer,
                  ...(publishedNow ? { publishedPath: path } : { pendingPath: path }),
                })
              }
            />
          </div>
        </SidebarAccordion>
      )}

      {schedule && (
        <SidebarAccordion
          id="accordion-schedule"
          title="Programar publicación"
          summary={schedule.job ? "Programación activa" : "Publicar al instante"}
          open={openAccordion === "schedule"}
          onToggle={() => toggleAccordion("schedule")}
        >
          <ArticleSchedule
            id={id}
            title={title}
            data={schedule}
            lockVersion={version}
            baseRevisionId={baseRevisionId}
            onVersionChange={(nextVer) => syncDraftMutation({ lockVersion: nextVer })}
          />
        </SidebarAccordion>
      )}

      <SidebarAccordion
        id="accordion-summary"
        title="Resumen y antetítulo"
        summary={intro.trim() ? intro.trim() : "Opcional — visible en tarjetas del blog"}
        open={openAccordion === "summary"}
        onToggle={() => toggleAccordion("summary")}
      >
        <div className="space-y-3 pt-1">
          <label className="grid gap-1 text-xs font-medium text-cms-text">
            <span>Etiqueta superior opcional</span>
            <input
              type="text"
              maxLength={70}
              disabled={!canWrite}
              value={eyebrow}
              onChange={(e) => setEyebrow(e.target.value)}
              placeholder="Ej. Guía práctica · Marcas"
              className="cms-input text-xs"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-cms-text">
            <span className="flex justify-between">
              <span>Resumen / bajada</span>
              <span className="text-cms-muted">{intro.length}/1000</span>
            </span>
            <textarea
              rows={3}
              maxLength={1000}
              disabled={!canWrite}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              placeholder="Breve resumen debajo del título…"
              className="cms-input text-xs"
            />
          </label>
        </div>
      </SidebarAccordion>

      <SidebarAccordion
        id="accordion-seo"
        title="SEO y salud del artículo"
        summary={`${healthChecks.done}/${healthChecks.total} listas editoriales`}
        open={openAccordion === "seo"}
        onToggle={() => toggleAccordion("seo")}
      >
        <div className="space-y-4 pt-1">
          <ul className="space-y-1.5 rounded-xl border border-cms-border bg-white p-3 text-xs">
            {healthChecks.checks.map((item) => (
              <li key={item.label} className={`flex items-center gap-2 ${item.ok ? "text-emerald-800" : "text-cms-muted"}`}>
                {item.ok
                  ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  : <Circle className="h-3.5 w-3.5 shrink-0 text-cms-border-strong" />}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
          {seo && (
            <BasicSeo
              id={id}
              path={activeRoutePath ?? undefined}
              data={seo}
              canReadMedia={canReadMedia}
              lockVersion={version}
              onVersionChange={(nextVer) => syncDraftMutation({ lockVersion: nextVer })}
            />
          )}
        </div>
      </SidebarAccordion>

      <SidebarAccordion
        id="accordion-notes"
        title="Historial, notas y acciones"
        summary={`${revisions.length} versiones · Duplicar · Eliminar`}
        open={openAccordion === "notes"}
        onToggle={() => toggleAccordion("notes")}
      >
        <div className="space-y-3 pt-1">
          {publicUrl && (
            <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="cms-btn-secondary w-full justify-start text-xs">
              <ExternalLink className="h-4 w-4 text-cms-action" />
              <span>Ver publicado en /recursos</span>
            </a>
          )}
          <Link href={`/borradores/${encodeURIComponent(id)}/historial`} className="cms-btn-secondary w-full justify-start text-xs">
            <History className="h-4 w-4 text-cms-action" />
            <span>Historial de versiones ({revisions.length})</span>
          </Link>
          <label className="grid gap-1 text-xs font-medium text-cms-text">
            <span>Notas internas del equipo</span>
            <textarea
              rows={3}
              maxLength={4000}
              disabled={!canWrite}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Indicaciones internas…"
              className="cms-input text-xs"
            />
          </label>
          {author && canReadMedia && <DuplicateArticle id={id} lockVersion={version} />}
          {canArchive && <ArchiveContent id={id} lockVersion={version} published={publishedNow} article />}
        </div>
      </SidebarAccordion>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#f5f3ef] text-cms-text">
      {/* Barra superior compacta del editor de blog */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 shadow-xs sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            href={backHref}
            onClick={(e) => {
              if (!dirty) return;
              e.preventDefault();
              setLeaveConfirmTrigger(e.currentTarget);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-3 text-xs font-semibold text-cms-text hover:border-cms-action lg:min-h-9"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Artículos</span>
          </Link>

          <ContentLanguage locale={locale} onSwitch={peerId?changeLocale:undefined}/>

          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
            publishedNow
              ? "bg-emerald-50 text-emerald-900 ring-emerald-200"
              : "bg-amber-50 text-amber-900 ring-amber-200"
          }`}>
            {publishedNow ? "Publicado" : "Borrador"}
          </span>

          <span className={`text-xs font-semibold ${dirty ? "text-amber-700" : "text-emerald-700"}`}>
            {isSaving ? "Guardando…" : dirty ? "Borrador sin guardar" : "Borrador guardado"}
          </span>

          <span className="hidden text-xs text-cms-muted xl:inline">
            · {wordStats.words} palabras · ~{wordStats.minutes} min · Salud {healthChecks.done}/{healthChecks.total}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            aria-pressed={focusMode}
            title={focusMode ? "Mostrar panel lateral de ajustes" : "Ocultar panel lateral para escribir sin distracciones"}
            className="hidden min-h-9 items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 text-xs font-semibold text-cms-text hover:border-cms-action lg:inline-flex"
          >
            {focusMode ? <PanelLeftOpen className="h-4 w-4 text-cms-action" /> : <PanelLeftClose className="h-4 w-4" />}
            <span>{focusMode ? "Ajustes" : "Ocultar ajustes"}</span>
          </button>

          <button
            ref={mobileSettingsBtnRef}
            type="button"
            onClick={() => setMobileSettingsOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-3 text-xs font-semibold text-cms-text hover:border-cms-action lg:hidden"
          >
            <Settings2 className="h-4 w-4" />
            <span>Ajustes</span>
          </button>

          <button
            ref={previewBtnRef}
            type="button"
            onClick={() => void openBlogPreview()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-3 text-xs font-semibold text-cms-text hover:border-cms-action lg:min-h-9"
          >
            <Eye className="h-4 w-4" />
            <span>Vista previa</span>
          </button>

          {canWrite && (
            <button
              type="button"
              disabled={!dirty || isSaving || isPublishing}
              onClick={() => void saveArticle()}
              className="cms-btn-secondary min-h-11 px-3 text-xs font-semibold lg:min-h-9"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? "Guardando…" : "Guardar borrador"}</span>
            </button>
          )}

          {canPublish && (
            <div className="inline-flex overflow-hidden rounded-lg bg-[#201915] text-white shadow-xs">
              <button
                type="button"
                disabled={!title.trim() || isSaving || isPublishing}
                onClick={(e) => setPublishConfirm(e.currentTarget)}
                className="inline-flex min-h-11 items-center gap-1.5 px-3 text-xs font-semibold hover:bg-[#332924] disabled:opacity-45 lg:min-h-9"
              >
                <Send className="h-4 w-4" />
                <span>{isPublishing ? "Publicando…" : publishedNow ? "Actualizar" : "Publicar"}</span>
              </button>
              {schedule && (
                <button
                  type="button"
                  title="Programar fecha de publicación"
                  aria-label="Programar fecha de publicación"
                  onClick={openScheduleSection}
                  className="grid min-h-11 w-10 place-items-center border-l border-white/15 hover:bg-[#332924] lg:min-h-9"
                >
                  <Calendar className="h-4 w-4 text-[#c99354]" />
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {localBackupBanner && (
        <div role="status" className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          <span>
            Hay un respaldo local sin guardar ({new Date(localBackupBanner.savedAt).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}).
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTitle(localBackupBanner.snapshot.title);
                setEyebrow(localBackupBanner.snapshot.eyebrow);
                setIntro(localBackupBanner.snapshot.intro);
                setArticleFields(localBackupBanner.snapshot.articleFields ?? {priority:0});
                setImagePosition(localBackupBanner.snapshot.imagePosition ?? "50% 50%");
                setCoverImageId(localBackupBanner.snapshot.coverImageId);
                setDocument(localBackupBanner.snapshot.document);
                setPlainBody(extractDocPlainText(localBackupBanner.snapshot.document));
                setNotes(localBackupBanner.snapshot.notes);
                setLocalBackupBanner(null);
                setFeedback({ state: "saved", message: "Respaldo local restaurado. Pulsa Guardar borrador para confirmarlo." });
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

      {feedback && (feedback.state === "error" || feedback.state === "saved") && (
        <div className="shrink-0 border-b border-cms-border bg-cms-surface px-4 py-1.5 text-xs">
          <Feedback state={feedback.state} message={feedback.message} />
        </div>
      )}

      {/* Área dividida con scroll independiente (sin quedar atascada) */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {!focusMode && (
          <aside
            ref={sidebarScrollRef}
            aria-label="Opciones del artículo"
            className="hidden lg:flex lg:w-[316px] xl:w-[336px] lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-r lg:border-cms-border lg:bg-cms-surface"
          >
            {sidebarAccordions}
          </aside>
        )}

        <main ref={mainScrollRef} id="contenido-gestor" className="min-w-0 flex-1 overflow-auto bg-[#f4eee5]">
          <div className="relative">
            {renderer && !canvasError && <iframe ref={canvas} name={"article-"+id} title="Plantilla del artículo"
              sandbox="allow-scripts allow-same-origin" referrerPolicy="strict-origin"
              className="block w-full border-0" style={{height:layout?.height??800}}/>}
            {canvasError && <p role="alert">{canvasError}</p>}
            {(!renderer||canvasError) && <input className="cms-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Título del artículo"/>}
            <div ref={bodyRef} className="inline-article-body" inert={!canWrite}
              style={renderer&&!canvasError?{position:"absolute",left:layout?.left,top:layout?.top,width:layout?.width,fontSize:layout?.fontSize,visibility:layout?"visible":"hidden"}:undefined}>
              <ArticleRichText
                variant="blog"
                document={document}
                plain={plainBody}
                onChange={(nextDoc, nextPlain) => {
                  setDocument(nextDoc);
                  setPlainBody(nextPlain);
                }}
                pickImage={
                  canWrite && canReadMedia
                    ? (path, insert, trigger) => {
                        setMediaModal({
                          heading: "Insertar imagen en el artículo",
                          trigger,
                          onPicked: (selection) => {
                            setInlineChoices((prev) => ({ ...prev, [path]: selection }));
                            insert(selection.mediaId);
                          },
                        });
                      }
                    : undefined
                }
              />
            </div>
          </div>
        </main>
      </div>

      {/* Cajón móvil de Ajustes */}
      {mobileSettingsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 lg:hidden" role="dialog" aria-modal="true" aria-label="Ajustes del artículo">
          <div className="fixed inset-0" onClick={() => setMobileSettingsOpen(false)} />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <h2 className="text-base font-bold text-cms-text">Ajustes del artículo</h2>
              <button
                type="button"
                aria-label="Cerrar ajustes"
                onClick={() => {
                  setMobileSettingsOpen(false);
                  mobileSettingsBtnRef.current?.focus();
                }}
                className="grid h-11 w-11 place-items-center rounded-lg text-cms-muted hover:bg-cms-surface-alt"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarAccordions}</div>
          </aside>
        </div>
      )}

      {/* Modal de selección de imágenes */}
      {mediaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label={mediaModal.heading}>
          <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <h3 className="text-base font-bold text-cms-text">{mediaModal.heading}</h3>
              <button
                type="button"
                autoFocus aria-label="Cerrar selector de imagen"
                onClick={() => {
                  const trigger = mediaModal.trigger;
                  setMediaModal(null);
                  trigger?.focus();
                }}
                className="grid h-10 w-10 place-items-center rounded-lg hover:bg-cms-surface-alt"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <ImagePicker
                onSave={async (sel) => {
                  mediaModal.onPicked(sel);
                  const trigger = mediaModal.trigger;
                  setMediaModal(null);
                  trigger?.focus();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal de vista previa oficial usando AutorIA Blog */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/70 p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="Vista previa en plantilla oficial del blog">
          <div className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cms-border bg-cms-surface-alt px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-cms-text">Vista previa oficial (AutorIA Blog)</h3>
                <p className="text-xs text-cms-muted">Así se verá el artículo publicado con el diseño del blog.</p>
              </div>
              <div className="flex items-center gap-2">
                {renderer && (
                  <div className="flex items-center gap-1 rounded-lg border border-cms-border bg-cms-surface p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      aria-label="Vista de escritorio"
                      className={`inline-flex min-h-9 items-center gap-1 rounded-md px-2.5 text-xs font-semibold ${
                        previewDevice === "desktop" ? "bg-cms-action text-white" : "text-cms-muted"
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Escritorio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      aria-label="Vista móvil"
                      className={`inline-flex min-h-9 items-center gap-1 rounded-md px-2.5 text-xs font-semibold ${
                        previewDevice === "mobile" ? "bg-cms-action text-white" : "text-cms-muted"
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Móvil</span>
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  aria-label="Cerrar vista previa"
                  onClick={() => {
                    setPreviewOpen(false);
                    previewBtnRef.current?.focus();
                  }}
                  className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface px-3 text-xs font-semibold text-cms-text hover:border-cms-action"
                >
                  <X className="h-4 w-4" />
                  <span>Cerrar</span>
                </button>
              </div>
            </div>

            <div className="flex flex-1 justify-center overflow-auto bg-[#e9e1d5] p-3 sm:p-5">
              {previewError ? (
                <div className="m-auto max-w-md rounded-2xl border border-cms-border bg-cms-surface p-6 text-center shadow">
                  <p className="text-sm font-semibold text-cms-error">{previewError}</p>
                  <button type="button" onClick={() => void openBlogPreview()} className="cms-btn-secondary mt-3 text-xs">
                    Reintentar
                  </button>
                </div>
              ) : previewLoading ? (
                <div className="m-auto flex items-center gap-2 rounded-xl bg-cms-surface px-4 py-3 text-sm text-cms-muted shadow">
                  <RefreshCw className="h-4 w-4 animate-spin text-cms-action" />
                  <span>Cargando vista previa oficial…</span>
                </div>
              ) : renderer ? (
                <iframe
                  ref={previewIframeRef}
                  name={`blog-preview-${id}`}
                  title="Vista previa del artículo"
                  className="h-full rounded-xl border border-cms-border bg-white shadow-2xl transition-all"
                  style={{ width: previewDevice === "mobile" ? "390px" : "100%", maxWidth: "100%" }}
                  sandbox="allow-same-origin allow-scripts"
                  referrerPolicy="strict-origin"
                />
              ) : fallbackDoc ? (
                <div className="w-full max-w-4xl overflow-auto rounded-xl border border-cms-border bg-white p-6 shadow">
                  <EditorialDocument document={fallbackDoc} images={{}} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {publishConfirm && (
        <Confirmation
          returnFocus={publishConfirm}
          title={publishedNow ? "Actualizar artículo publicado" : "Publicar artículo en el blog"}
          description="El artículo se guardará y publicará en ambos idiomas en AutorIA Blog. Revisa la traducción automática antes de publicar."
          confirmLabel="Sí, publicar"
          onCancel={() => setPublishConfirm(undefined)}
          onConfirm={() => void handlePublish()}
        />
      )}

      {leaveConfirmTrigger && (
        <Confirmation
          returnFocus={leaveConfirmTrigger}
          title="Hay cambios sin guardar"
          description="Si sales ahora sin guardar, tus últimos cambios quedarán únicamente como respaldo temporal local."
          confirmLabel="Sí, salir"
          onCancel={() => setLeaveConfirmTrigger(null)}
          onConfirm={() => {
            setLeaveConfirmTrigger(null);
            router.push(backHref);
          }}
        />
      )}

      {conflictOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Conflicto de versión">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-cms-border bg-cms-surface p-6 shadow-2xl">
            <h3 className="text-base font-bold text-cms-text">Conflicto al guardar</h3>
            <p className="text-xs leading-relaxed text-cms-muted">
              Este artículo recibió otro cambio reciente desde otra pestaña. Tus últimos párrafos siguen protegidos en el respaldo local.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${title}\n\n${intro}\n\n${plainBody}`);
                    setFeedback({ state: "saved", message: "Texto del artículo copiado al portapapeles." });
                  } catch {
                    setFeedback({ state: "error", message: "No se pudo copiar; sigue guardado en el respaldo local." });
                  }
                }}
                className="cms-btn-secondary text-xs"
              >
                Copiar borrador
              </button>
              <button
                type="button"
                onClick={() => {
                  setConflictOpen(false);
                  window.location.reload();
                }}
                className="cms-btn-primary text-xs"
              >
                Recargar artículo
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
                setFeedback({ state: "saved", message: "Sesión renovada. Pulsa Guardar borrador o Publicar nuevamente." });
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
              Inicia sesión aquí mismo para continuar escribiendo sin perder tu artículo.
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
                {reauthBusy ? "Validando…" : "Continuar escribiendo"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
