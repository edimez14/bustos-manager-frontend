/*
Por qué te di este código: ofrece un editor editorial limpio y dedicado para redactar artículos de blog sin la complejidad de un constructor de páginas por bloques.
Qué lógica usé: unifica el título, el resumen, la imagen de portada y el cuerpo enriquecido en una sola hoja de redacción con guardado automático y una pestaña directa de vista previa real y barra lateral de detalles.
Por qué este enfoque: quien escribe un blog espera un documento fluido con portada, título, texto e imágenes, manteniendo la compatibilidad exacta con los bloques hero y rich-text del backend.
Qué hace paso a paso: sincroniza los bloques hero y rich-text al guardar, permite cambiar a vista previa guardando primero los cambios pendientes y gestiona autoría, categorías, URL, programación y publicación desde un solo lugar.
*/
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  History,
  ImagePlus,
  Monitor,
  PanelRight,
  PenLine,
  RefreshCw,
  Save,
  Send,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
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
import { ArticleRichText } from "../rich-text/article-rich-text";
import { documentImages } from "../rich-text/rich-text-renderer";
import { BasicSeo, type BasicSeoData } from "../seo/basic-seo";
import { equalDraftValue } from "./rebase-draft";
import type { StudioBlock, StudioDraft } from "./visual-page-studio-workspace";

type Grant = { token: string; revisionId: string; expiresAt: string };

// Qué hace: obtiene un texto seguro a partir de un valor desconocido.
// Para qué: evitar errores cuando campos opcionales del borrador vienen vacíos.
// Pasos: comprueba si el valor es string y retorna cadena vacía en caso contrario.
// Cómo cambiarla: agrega conversión numérica si se requiere mostrar números como texto.
function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

// Qué hace: extrae las selecciones de imagen guardadas pertenecientes a un bloque concreto.
// Para qué: conservar los textos alternativos y referencias al actualizar portada o imágenes del artículo.
// Pasos: filtra los usos de medios por prefijo del bloque y los indexa por ruta relativa.
// Cómo cambiarla: ajusta el prefijo si cambia la estructura de ubicación en el servidor.
function choicesForBlock(blockId: string | undefined, uses: StudioDraft["mediaUses"]) {
  if (!blockId) return {};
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

// Qué hace: sugiere una ruta pública amigable en /recursos a partir del título del artículo.
// Para qué: ofrecer al editor una URL lista para confirmar al publicar por primera vez.
// Pasos: elimina tildes, reemplaza caracteres no alfanuméricos por guiones y antepone el prefijo de idioma.
// Cómo cambiarla: cambia /recursos si varía la ruta del archivo del blog.
function suggestedArticlePath(title: string, locale: string) {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-+|-+$/g, "") || "articulo";
  return `${locale === "en" ? "/en" : ""}/recursos/${slug}`;
}

export function ArticleStudioWriterWorkspace({
  id,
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
  seo,
  author,
  taxonomy,
  schedule,
  canArchive,
}: {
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

  const initialHero = draft.blocks.find((b) => b.type === "hero") ?? draft.blocks[0];
  const initialBody = draft.blocks.find((b) => b.type === "rich-text");

  const [heroId] = useState(initialHero?.id);
  const [bodyId, setBodyId] = useState<string | undefined>(initialBody?.id);

  const [heading, setHeading] = useState(str(initialHero?.data.heading) || draft.title);
  const [intro, setIntro] = useState(str(initialHero?.data.intro));
  const [coverImageId, setCoverImageId] = useState<string | undefined>(
    typeof initialHero?.data.imageId === "string" ? initialHero.data.imageId : undefined,
  );
  // código nuevo edizon
  const [coverWidthPct, setCoverWidthPct] = useState<number>(
    typeof initialHero?.data.imageWidthPct === "number" ? initialHero.data.imageWidthPct : 100,
  );
  const [coverHeightPx, setCoverHeightPx] = useState<number | undefined>(
    typeof initialHero?.data.imageHeightPx === "number" ? initialHero.data.imageHeightPx : undefined,
  );
  const [coverFit, setCoverFit] = useState<"cover" | "contain">(
    initialHero?.data.imageFit === "contain" ? "contain" : "cover",
  );
  const [coverPosition, setCoverPosition] = useState<string>(
    typeof initialHero?.data.imagePosition === "string" ? initialHero.data.imagePosition : "center",
  );
  // código nuevo edizon
  const [coverLayout, setCoverLayout] = useState<"bottom" | "right" | "left" | "top" | "background">(
    initialHero?.data.imageLayout === "right" ||
      initialHero?.data.imageLayout === "left" ||
      initialHero?.data.imageLayout === "top" ||
      initialHero?.data.imageLayout === "background"
      ? initialHero.data.imageLayout
      : "bottom",
  );
  const [heroChoices, setHeroChoices] = useState<Record<string, ImageSelection>>(() =>
    canReadMedia ? choicesForBlock(initialHero?.id, draft.mediaUses) : {},
  );

  const [bodyDocument, setBodyDocument] = useState<unknown>(initialBody?.data.document);
  const [bodyPlain, setBodyPlain] = useState(str(initialBody?.data.content));
  const [bodyChoices, setBodyChoices] = useState<Record<string, ImageSelection>>(() =>
    canReadMedia ? choicesForBlock(initialBody?.id, draft.mediaUses) : {},
  );

  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    heading: str(initialHero?.data.heading) || draft.title,
    intro: str(initialHero?.data.intro),
    coverImageId: typeof initialHero?.data.imageId === "string" ? initialHero.data.imageId : undefined,
    coverWidthPct: typeof initialHero?.data.imageWidthPct === "number" ? initialHero.data.imageWidthPct : 100,
    coverHeightPx: typeof initialHero?.data.imageHeightPx === "number" ? initialHero.data.imageHeightPx : undefined,
    coverFit: (initialHero?.data.imageFit === "contain" ? "contain" : "cover") as "cover" | "contain",
    coverPosition: typeof initialHero?.data.imagePosition === "string" ? initialHero.data.imagePosition : "center",
    coverLayout: (
      initialHero?.data.imageLayout === "right" ||
      initialHero?.data.imageLayout === "left" ||
      initialHero?.data.imageLayout === "top" ||
      initialHero?.data.imageLayout === "background"
        ? initialHero.data.imageLayout
        : "bottom"
    ) as "bottom" | "right" | "left" | "top" | "background",
    heroChoices: canReadMedia ? choicesForBlock(initialHero?.id, draft.mediaUses) : {},
    bodyDocument: initialBody?.data.document,
    bodyPlain: str(initialBody?.data.content),
    bodyChoices: canReadMedia ? choicesForBlock(initialBody?.id, draft.mediaUses) : {},
  }));

  const [mode, setMode] = useState<"write" | "preview">("write");
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [imageTarget, setImageTarget] = useState<{
    kind: "cover" | "inline";
    path: string;
    apply: (mediaId: string) => void;
    trigger: HTMLButtonElement;
  }>();

  const [saveState, setSaveState] = useState<"saving" | "saved" | "error">();
  const [saveMessage, setSaveMessage] = useState<string>();
  const savingRef = useRef(false);

  const [previewGrant, setPreviewGrant] = useState<Grant>();
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [fallbackDoc, setFallbackDoc] = useState<PreviewDocument>();
  const [fallbackImages, setFallbackImages] = useState<Record<string, string>>({});
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [publishOpen, setPublishOpen] = useState(false);
  const [publishPathInput, setPublishPathInput] = useState(
    pendingPath ?? publishedPath ?? suggestedArticlePath(heading, locale),
  );
  const [publishState, setPublishState] = useState<"saving" | "saved" | "error">();
  const [publishMessage, setPublishMessage] = useState<string>();
  const [livePublishedUrl, setLivePublishedUrl] = useState<string | null>(
    publishedPath && renderer ? `${renderer}${publishedPath}` : null,
  );

  const heroDirty = heading.trim() !== savedSnapshot.heading.trim() ||
    intro.trim() !== savedSnapshot.intro.trim() ||
    coverImageId !== savedSnapshot.coverImageId ||
    coverWidthPct !== savedSnapshot.coverWidthPct ||
    coverHeightPx !== savedSnapshot.coverHeightPx ||
    coverFit !== savedSnapshot.coverFit ||
    coverPosition !== savedSnapshot.coverPosition ||
    coverLayout !== savedSnapshot.coverLayout ||
    !equalDraftValue(heroChoices, savedSnapshot.heroChoices);

  const bodyDirty = !equalDraftValue(bodyDocument, savedSnapshot.bodyDocument) ||
    bodyPlain.trim() !== savedSnapshot.bodyPlain.trim() ||
    !equalDraftValue(bodyChoices, savedSnapshot.bodyChoices);

  const dirty = heroDirty || bodyDirty;

  useEffect(() => {
    if (draft.lockVersion > version) {
      setVersion(draft.lockVersion);
      setBaseRevisionId(draft.baseRevisionId);
    }
  }, [draft.lockVersion, draft.baseRevisionId, version]);

  const saveArticle = useCallback(async (automatic = false): Promise<boolean> => {
    if (savingRef.current) return false;
    if (!heading.trim()) {
      if (!automatic) {
        setSaveState("error");
        setSaveMessage("Escribe un título para el artículo antes de guardar.");
      }
      return false;
    }

    savingRef.current = true;
    setSaveState("saving");
    setSaveMessage(automatic ? "Guardando automáticamente…" : "Guardando artículo…");

    let nextLock = version;
    let nextBlocks = blocks;
    let resolvedBodyId = bodyId;

    try {
      const heroBlock = nextBlocks.find((b) => b.id === heroId) ?? nextBlocks.find((b) => b.type === "hero");
      if (heroDirty && heroBlock) {
        const nextHeroData: Record<string, unknown> = {
          ...heroBlock.data,
          heading: heading.trim(),
        };
        if (intro.trim()) nextHeroData.intro = intro.trim();
        else delete nextHeroData.intro;
        if (coverImageId) {
          nextHeroData.imageId = coverImageId;
          nextHeroData.imageWidthPct = coverWidthPct;
          if (coverHeightPx) nextHeroData.imageHeightPx = coverHeightPx;
          else delete nextHeroData.imageHeightPx;
          nextHeroData.imageFit = coverFit;
          nextHeroData.imagePosition = coverPosition;
          nextHeroData.imageLayout = coverLayout;
        } else {
          delete nextHeroData.imageId;
          delete nextHeroData.imageWidthPct;
          delete nextHeroData.imageHeightPx;
          delete nextHeroData.imageFit;
          delete nextHeroData.imagePosition;
          delete nextHeroData.imageLayout;
        }

        const res = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(heroBlock.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            variant: heroBlock.variant,
            data: nextHeroData,
            lockVersion: nextLock,
            baseRevisionId,
            imageChoices: Object.entries(heroChoices).map(([path, selection]) => ({
              path, id: selection.mediaId, mode: selection.mode, alt: selection.alt,
            })),
          }),
        });
        const result = await res.json().catch(() => null);
        if (!res.ok || !result?.block) {
          throw new Error(typeof result?.message === "string" ? result.message : "No se pudo guardar el encabezado.");
        }
        nextLock = result.lockVersion;
        nextBlocks = nextBlocks.map((b) => (b.id === heroBlock.id ? (result.block as StudioBlock) : b));
      }

      const hasBodyContent = Boolean(bodyPlain.trim() || bodyDocument);
      if (bodyDirty && hasBodyContent) {
        const existingBody = resolvedBodyId ? nextBlocks.find((b) => b.id === resolvedBodyId) : undefined;
        const bodyPayloadData: Record<string, unknown> = {
          ...(existingBody && typeof existingBody.data.heading === "string" && existingBody.data.heading.trim()
            ? { heading: existingBody.data.heading }
            : {}),
          ...(bodyDocument ? { document: bodyDocument } : {}),
          content: bodyPlain.trim() || " ",
        };

        const res = await fetch(
          existingBody
            ? `/api/admin/drafts/${id}/blocks/${encodeURIComponent(existingBody.id)}`
            : `/api/admin/drafts/${id}/blocks`,
          {
            method: existingBody ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...(existingBody ? { variant: existingBody.variant } : { type: "rich-text", variant: "prose" }),
              data: bodyPayloadData,
              lockVersion: nextLock,
              baseRevisionId,
              imageChoices: Object.entries(bodyChoices).map(([path, selection]) => ({
                path, id: selection.mediaId, mode: selection.mode, alt: selection.alt,
              })),
            }),
          },
        );
        const result = await res.json().catch(() => null);
        if (!res.ok || !result?.block) {
          throw new Error(typeof result?.message === "string" ? result.message : "No se pudo guardar el contenido del artículo.");
        }
        nextLock = result.lockVersion;
        const savedBody = result.block as StudioBlock;
        resolvedBodyId = savedBody.id;
        setBodyId(savedBody.id);
        nextBlocks = existingBody
          ? nextBlocks.map((b) => (b.id === savedBody.id ? savedBody : b))
          : [...nextBlocks, savedBody];
      }

      setBlocks(nextBlocks);
      setVersion(nextLock);
      setSavedSnapshot({
        heading: heading.trim(),
        intro: intro.trim(),
        coverImageId,
        coverWidthPct,
        coverHeightPx,
        coverFit,
        coverPosition,
        coverLayout,
        heroChoices,
        bodyDocument,
        bodyPlain: bodyPlain.trim(),
        bodyChoices,
      });
      setSaveState("saved");
      setSaveMessage(automatic ? "Guardado automático listo." : "Artículo guardado en el borrador.");
      router.refresh();
      return true;
    } catch (err) {
      setSaveState("error");
      setSaveMessage(err instanceof Error ? err.message : "No se pudo guardar el artículo.");
      return false;
    } finally {
      savingRef.current = false;
    }
  }, [
    heading, intro, coverImageId, coverWidthPct, coverHeightPx, coverFit, coverPosition, coverLayout, heroChoices, bodyDocument, bodyPlain, bodyChoices,
    heroDirty, bodyDirty, version, blocks, bodyId, heroId, id, baseRevisionId, router,
  ]);

  const autoSave = useEffectEvent(() => { void saveArticle(true); });
  useEffect(() => {
    if (!canWrite || !dirty || imageTarget || saveState === "saving") return;
    if (saveState === "error") return;
    const timer = window.setTimeout(autoSave, 1500);
    return () => window.clearTimeout(timer);
  }, [canWrite, dirty, imageTarget, saveState, heading, intro, coverImageId, coverWidthPct, coverHeightPx, coverFit, coverPosition, coverLayout, heroChoices, bodyDocument, bodyPlain, bodyChoices]);

  const openPreview = useCallback(async () => {
    if (dirty && canWrite) {
      const ok = await saveArticle(false);
      if (!ok) return;
    }
    setMode("preview");
    setPreviewLoading(true);
    setPreviewError(undefined);
    const origin = renderer ?? window.location.origin;

    try {
      const params = new URLSearchParams({ revisionId: id, source: "draft" });
      if (renderer) params.set("origin", renderer);
      const issued = await fetch(`/api/admin/v1/preview?${params}`, { method: "POST" });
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
      const headers = { Authorization: `Bearer ${grant.token}`, "X-Bustos-Preview-Origin": origin };
      const docRes = await fetch("/api/v1/preview/document", { cache: "no-store", headers });
      if (!docRes.ok) throw new Error("No se pudo cargar la vista previa.");
      const editorial = await docRes.json() as PreviewDocument;
      setFallbackDoc(editorial);
      setPreviewLoading(false);
      const assets = [...new Set(Object.values(editorial.metadata.media ?? {}).map((a) => a.id))];
      await Promise.all(assets.map(async (assetId) => {
        try {
          const res = await fetch(`/api/v1/preview/media/${encodeURIComponent(assetId)}`, { cache: "no-store", headers });
          if (!res.ok) return;
          const blob = await res.blob();
          setFallbackImages((prev) => ({ ...prev, [assetId]: URL.createObjectURL(blob) }));
        } catch {
          // Optional asset error
        }
      }));
    } catch (err) {
      setPreviewLoading(false);
      setPreviewError(err instanceof Error ? err.message : "No se pudo cargar la vista previa.");
    }
  }, [dirty, canWrite, saveArticle, renderer, id]);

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

  async function handlePublish() {
    if (dirty && canWrite) {
      const ok = await saveArticle(false);
      if (!ok) return;
    }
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
      setPublishMessage(`¡Artículo publicado! Revisión ${result.sequence} disponible en ${result.path}`);
      if (renderer) setLivePublishedUrl(`${renderer}${result.path}`);
      router.refresh();
    } catch (err) {
      setPublishState("error");
      setPublishMessage(err instanceof Error ? err.message : "No se pudo publicar el artículo.");
    }
  }

  return (
    // código nuevo edizon
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-clip bg-cms-background">
      {/* Top Writer Header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-cms-border bg-cms-surface px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href={backHref} className="cms-btn-secondary min-h-9 px-2.5 text-xs">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Artículos</span>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-bold text-cms-text">{heading || "Nuevo artículo"}</span>
              <span className="rounded bg-cms-surface-alt px-1.5 py-0.5 text-[10px] font-bold uppercase text-cms-muted ring-1 ring-cms-border">
                {locale}
              </span>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-cms-muted">
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${
                saveState === "saving" ? "bg-amber-400" : dirty ? "bg-amber-500" : "bg-emerald-500"
              }`} />
              <span>{saveState === "saving" ? "Guardando…" : dirty ? "Cambios sin guardar" : "Guardado"}</span>
            </p>
          </div>
        </div>

        {/* Center Write / Preview Switcher */}
        <div className="flex items-center rounded-lg bg-cms-surface-alt p-1 ring-1 ring-cms-border" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "write"}
            onClick={() => setMode("write")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
              mode === "write" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>Escribir</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "preview"}
            onClick={() => void openPreview()}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
              mode === "preview" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Vista previa</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {livePublishedUrl && (
            <a href={livePublishedUrl} target="_blank" rel="noopener noreferrer" className="cms-btn-secondary hidden min-h-9 px-2.5 text-xs md:inline-flex">
              <span>Ver blog</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setDetailsOpen((prev) => !prev)}
            className={`cms-btn-secondary min-h-9 px-2.5 text-xs ${detailsOpen ? "border-cms-action/40 bg-cms-action/5 text-cms-action" : ""}`}
          >
            <PanelRight className="h-4 w-4" />
            <span className="hidden sm:inline">Detalles</span>
          </button>
          {canWrite && (
            <button
              type="button"
              disabled={!dirty || saveState === "saving"}
              onClick={() => void saveArticle(false)}
              className="cms-btn-secondary min-h-9 px-3 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Guardar</span>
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

      {/* Feedback Banner */}
      {(publishMessage || (saveState === "error" && saveMessage)) && (
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs font-medium ${
          publishState === "error" || saveState === "error"
            ? "border-red-200 bg-red-50 text-cms-error"
            : "border-emerald-200 bg-emerald-50 text-emerald-900"
        }`}>
          <span>{publishMessage ?? saveMessage}</span>
          <div className="flex items-center gap-3">
            {livePublishedUrl && publishState === "saved" && (
              <a href={livePublishedUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold underline">
                Abrir artículo publicado <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button type="button" onClick={() => { setPublishMessage(undefined); setSaveMessage(undefined); }} className="underline">
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Main Content + Details Sidebar */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {mode === "write" ? (
          <main className="min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-10">
            <article className="mx-auto min-w-0 max-w-3xl overflow-x-hidden rounded-2xl border border-cms-border bg-cms-surface p-6 shadow-sm sm:p-10">
              {/* Cover Image + Title/Intro (soporta posición respecto al texto) */}
              {(() => {
                const isSideBySide = Boolean(coverImageId && canReadMedia && (coverLayout === "right" || coverLayout === "left"));
                const isBg = Boolean(coverImageId && canReadMedia && coverLayout === "background");
                const coverUrl = coverImageId ? `/api/admin/media/${encodeURIComponent(coverImageId)}/file` : undefined;

                const titleAndIntroNode = (
                  <div className={`min-w-0 ${isBg ? "relative z-10 text-white" : ""}`}>
                    <label className="block">
                      <span className="sr-only">Título del artículo</span>
                      <input
                        type="text"
                        value={heading}
                        maxLength={180}
                        disabled={!canWrite}
                        onChange={(e) => setHeading(e.target.value)}
                        placeholder="Escribe el título del artículo…"
                        className={`w-full border-0 bg-transparent font-serif text-3xl font-bold leading-tight focus:outline-none sm:text-4xl ${
                          isBg ? "text-white placeholder:text-white/60" : "text-cms-text placeholder:text-cms-muted/50"
                        }`}
                      />
                    </label>
                    <label className={`mt-3 block ${isSideBySide || isBg ? "" : "border-b border-cms-border pb-5"}`}>
                      <span className="sr-only">Resumen o entradilla</span>
                      <textarea
                        rows={2}
                        value={intro}
                        maxLength={1000}
                        disabled={!canWrite}
                        onChange={(e) => setIntro(e.target.value)}
                        placeholder="Añade un breve resumen o introducción (opcional)…"
                        className={`w-full resize-none border-0 bg-transparent text-base leading-relaxed focus:outline-none ${
                          isBg ? "text-white/90 placeholder:text-white/60" : "text-cms-muted placeholder:text-cms-muted/50"
                        }`}
                      />
                    </label>
                  </div>
                );

                const coverVisualNode = coverImageId && canReadMedia && !isBg ? (
                  <div
                    className={`group relative overflow-hidden rounded-xl border border-cms-border bg-cms-surface-alt ${
                      isSideBySide ? "w-full" : "mx-auto"
                    }`}
                    style={!isSideBySide ? { width: `${coverWidthPct}%`, maxWidth: "100%" } : { width: `${coverWidthPct}%`, maxWidth: "100%", marginInline: "auto" }}
                  >
                    <img
                      src={coverUrl}
                      alt="Portada del artículo"
                      style={{
                        width: "100%",
                        height: coverHeightPx ? `${coverHeightPx}px` : "auto",
                        maxHeight: coverHeightPx ? undefined : "340px",
                        objectFit: coverFit,
                        objectPosition: coverPosition,
                      }}
                      className="block"
                    />
                    {canWrite && (
                      <div className="absolute right-3 top-3 flex gap-2">
                        <button
                          type="button"
                          onClick={(e) => setImageTarget({
                            kind: "cover",
                            path: "imageId",
                            apply: (mediaId) => setCoverImageId(mediaId),
                            trigger: e.currentTarget,
                          })}
                          className="cms-btn-secondary min-h-8 px-3 text-xs shadow"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>Cambiar portada</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCoverImageId(undefined);
                            setHeroChoices((prev) => {
                              const next = { ...prev };
                              delete next.imageId;
                              return next;
                            });
                          }}
                          className="cms-btn-secondary min-h-8 px-2.5 text-xs text-cms-error shadow"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : null;

                return (
                  <div className="mb-6 grid gap-4">
                    {coverImageId && canReadMedia ? (
                      <>
                        {isBg ? (
                          <div
                            className="relative overflow-hidden rounded-xl border border-cms-border p-6 sm:p-8"
                            style={{
                              backgroundImage: `linear-gradient(rgba(15, 29, 51, 0.72), rgba(15, 29, 51, 0.72)), url("${coverUrl}")`,
                              backgroundSize: "cover",
                              backgroundPosition: coverPosition,
                            }}
                          >
                            {canWrite && (
                              <div className="relative z-10 mb-4 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => setImageTarget({
                                    kind: "cover",
                                    path: "imageId",
                                    apply: (mediaId) => setCoverImageId(mediaId),
                                    trigger: e.currentTarget,
                                  })}
                                  className="cms-btn-secondary min-h-8 px-3 text-xs shadow"
                                >
                                  <ImagePlus className="h-3.5 w-3.5" />
                                  <span>Cambiar portada</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCoverImageId(undefined);
                                    setHeroChoices((prev) => {
                                      const next = { ...prev };
                                      delete next.imageId;
                                      return next;
                                    });
                                  }}
                                  className="cms-btn-secondary min-h-8 px-2.5 text-xs text-cms-error shadow"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                            {titleAndIntroNode}
                          </div>
                        ) : isSideBySide ? (
                          <div className="grid items-center gap-6 border-b border-cms-border pb-6 md:grid-cols-2">
                            <div className={coverLayout === "left" ? "md:order-2" : ""}>{titleAndIntroNode}</div>
                            <div className={coverLayout === "left" ? "md:order-1" : ""}>{coverVisualNode}</div>
                          </div>
                        ) : coverLayout === "bottom" ? (
                          <>
                            {titleAndIntroNode}
                            {coverVisualNode}
                          </>
                        ) : (
                          <>
                            {coverVisualNode}
                            {titleAndIntroNode}
                          </>
                        )}

                        {canWrite && (
                          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-cms-border bg-cms-surface-alt px-3 py-2 text-xs">
                            <label className="flex items-center gap-1.5 font-semibold text-cms-muted">
                              <span>Posición:</span>
                              <select
                                aria-label="Posición de la portada respecto al texto"
                                value={coverLayout}
                                onChange={(e) =>
                                  setCoverLayout(e.target.value as "bottom" | "right" | "left" | "top" | "background")
                                }
                                className="min-h-8 rounded border border-cms-border bg-white px-2 py-0.5 text-xs font-semibold text-cms-text"
                              >
                                <option value="bottom">Debajo del título</option>
                                <option value="right">A la derecha del título</option>
                                <option value="left">A la izquierda del título</option>
                                <option value="top">Arriba del título</option>
                                <option value="background">De fondo detrás del título</option>
                              </select>
                            </label>
                            <label className="flex items-center gap-1.5 font-semibold text-cms-muted">
                              <span>Ancho ({coverWidthPct}%)</span>
                              <input
                                type="range"
                                min={30}
                                max={100}
                                value={coverWidthPct}
                                onChange={(e) => setCoverWidthPct(Number(e.target.value))}
                                className="w-20"
                              />
                            </label>
                            <label className="flex items-center gap-1 font-semibold text-cms-muted">
                              <span>Alto (px)</span>
                              <input
                                type="number"
                                min={180}
                                max={900}
                                placeholder="Auto"
                                value={coverHeightPx ?? ""}
                                onChange={(e) =>
                                  setCoverHeightPx(e.target.value ? Math.min(900, Math.max(180, Number(e.target.value))) : undefined)
                                }
                                className="min-h-8 w-18 rounded border border-cms-border bg-white px-2 py-0.5 text-xs text-cms-text"
                              />
                            </label>
                            <select
                              aria-label="Ajuste de portada"
                              value={coverFit}
                              onChange={(e) => setCoverFit(e.target.value as "cover" | "contain")}
                              className="min-h-8 rounded border border-cms-border bg-white px-2 py-0.5 text-xs text-cms-text"
                            >
                              <option value="cover">Recortar (Cover)</option>
                              <option value="contain">Completa (Contain)</option>
                            </select>
                            <select
                              aria-label="Encuadre de portada"
                              value={coverPosition}
                              onChange={(e) => setCoverPosition(e.target.value)}
                              className="min-h-8 rounded border border-cms-border bg-white px-2 py-0.5 text-xs text-cms-text"
                            >
                              <option value="center">Centro</option>
                              <option value="top">Arriba</option>
                              <option value="bottom">Abajo</option>
                            </select>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {canReadMedia && canWrite && (
                          <button
                            type="button"
                            onClick={(e) => setImageTarget({
                              kind: "cover",
                              path: "imageId",
                              apply: (mediaId) => setCoverImageId(mediaId),
                              trigger: e.currentTarget,
                            })}
                            className="flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-dashed border-cms-border-strong bg-cms-surface-alt py-6 text-sm font-semibold text-cms-muted transition hover:border-cms-action hover:text-cms-action"
                          >
                            <ImagePlus className="h-5 w-5" />
                            <span>Agregar imagen de portada</span>
                          </button>
                        )}
                        {titleAndIntroNode}
                      </>
                    )}
                  </div>
                );
              })()}

              {/* Rich Text Body */}
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-cms-muted">
                    Contenido del artículo
                  </p>
                </div>
                <ArticleRichText
                  key={`writer-${id}`}
                  document={bodyDocument}
                  plain={bodyPlain}
                  pickImage={canReadMedia && canWrite
                    ? (path, insert, trigger) => setImageTarget({ kind: "inline", path, apply: insert, trigger })
                    : undefined}
                  onChange={(nextDoc, nextPlain) => {
                    setBodyDocument(nextDoc);
                    setBodyPlain(nextPlain);
                    const paths = documentImages(nextDoc);
                    setBodyChoices((prev) => Object.fromEntries(
                      Object.entries(prev).filter(([p]) => !p.startsWith("document.media.") || paths.has(p)),
                    ));
                  }}
                />
                {/* código nuevo edizon */}
                <div className="mt-2 flex items-center justify-between rounded-lg bg-cms-surface-alt px-3 py-1.5 text-xs text-cms-muted">
                  <span>Número de palabras: <strong className="text-cms-text">{bodyPlain.trim() ? bodyPlain.trim().split(/\s+/).length : 0}</strong></span>
                  <span>Guardado automático activo</span>
                </div>
              </div>
            </article>
          </main>
        ) : (
          <main className="flex flex-1 flex-col overflow-hidden bg-[#EAE5DC]">
            <div className="flex items-center justify-between border-b border-cms-border bg-cms-surface-alt px-4 py-2 text-xs">
              <span className="font-semibold text-cms-text">Vista previa real en AutorIA Blog</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    viewport === "desktop" ? "border-cms-action bg-cms-action text-white" : "border-cms-border bg-cms-surface text-cms-text"
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>Escritorio</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    viewport === "mobile" ? "border-cms-action bg-cms-action text-white" : "border-cms-border bg-cms-surface text-cms-text"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Móvil</span>
                </button>
                <button type="button" onClick={() => void openPreview()} className="cms-btn-secondary min-h-7 px-2.5 text-xs">
                  <RefreshCw className={`h-3.5 w-3.5 ${previewLoading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>
            <div className="flex flex-1 items-start justify-center overflow-auto p-3 sm:p-6">
              {previewError ? (
                <div className="cms-card m-auto max-w-md p-6 text-center">
                  <p className="text-sm font-semibold text-cms-error">{previewError}</p>
                  <button type="button" onClick={() => void openPreview()} className="cms-btn-secondary mt-3 text-xs">Reintentar</button>
                </div>
              ) : renderer ? (
                <div className={`h-full overflow-hidden bg-white shadow-xl ${
                  viewport === "desktop" ? "w-full rounded-lg border border-cms-border" : "w-[390px] max-w-full rounded-2xl border-4 border-neutral-800"
                }`}>
                  {/* código nuevo edizon */}
                  <iframe
                    ref={iframeRef}
                    name={`article-preview-${id}`}
                    title="Vista previa del artículo"
                    className="h-full w-full border-0"
                    sandbox="allow-same-origin allow-scripts"
                    referrerPolicy="strict-origin"
                  />
                </div>
              ) : fallbackDoc ? (
                <div className={`w-full rounded-lg border border-cms-border bg-white p-4 shadow ${viewport === "mobile" ? "max-w-[390px]" : "max-w-4xl"}`}>
                  <EditorialDocument document={fallbackDoc} images={fallbackImages} />
                </div>
              ) : (
                <div className="m-auto flex items-center gap-2 rounded-lg bg-cms-surface px-4 py-3 text-sm text-cms-muted shadow">
                  <RefreshCw className="h-4 w-4 animate-spin text-cms-action" />
                  <span>Generando vista previa…</span>
                </div>
              )}
            </div>
          </main>
        )}

        {/* Right Article Details Sidebar */}
        {detailsOpen && (
          <aside className="w-full shrink-0 overflow-y-auto border-l border-cms-border bg-cms-surface p-5 md:w-88 lg:w-96">
            <div className="mb-4 flex items-center justify-between border-b border-cms-border pb-3">
              <h2 className="text-sm font-bold text-cms-text">Detalles de publicación</h2>
              <button
                type="button"
                onClick={() => setDetailsOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-cms-muted hover:bg-cms-surface-alt md:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-6 text-sm">
              {author && <ArticleSlug id={id} locale={locale} lockVersion={version} path={publishedPath ?? undefined} published={isPublished} />}
              {author && <ArticleAuthor article={id} data={author} />}
              {taxonomy && <ArticleTaxonomy article={id} locale={locale} terms={taxonomy.terms} selection={taxonomy.selection} />}
              {schedule && <ArticleSchedule id={id} title={heading} data={schedule} />}
              {seo && (
                <details className="rounded-xl border border-cms-border bg-cms-surface-alt p-3.5">
                  <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-cms-text">
                    Configuración SEO avanzada
                  </summary>
                  <div className="mt-3">
                    <BasicSeo id={id} canReadMedia={canReadMedia} path={pendingPath ?? publishedPath ?? publishPathInput} data={seo} />
                  </div>
                </details>
              )}
              <div className="space-y-3 border-t border-cms-border pt-4">
                <Link href={`/borradores/${encodeURIComponent(id)}/historial`} className="cms-btn-secondary w-full text-xs">
                  <History className="h-4 w-4" />
                  <span>Historial de revisiones</span>
                </Link>
                {author && canReadMedia && <DuplicateArticle id={id} lockVersion={version} />}
                {canArchive && <ArchiveContent id={id} article lockVersion={version} published={isPublished} />}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Image Picker Modal */}
      {imageTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-5 py-4">
              <h3 className="text-base font-bold text-cms-text">
                {imageTarget.kind === "cover" ? "Elegir o subir portada" : "Insertar imagen en el artículo"}
              </h3>
              <button type="button" onClick={() => setImageTarget(undefined)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-cms-surface-alt">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <ImagePicker
                onSave={async (selection) => {
                  if (imageTarget.kind === "cover") {
                    setHeroChoices((prev) => ({ ...prev, [imageTarget.path]: selection }));
                  } else {
                    setBodyChoices((prev) => ({ ...prev, [imageTarget.path]: selection }));
                  }
                  imageTarget.apply(selection.mediaId);
                  setImageTarget(undefined);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Publish Modal */}
      {publishOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-cms-border bg-cms-surface p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-cms-text">Publicar artículo</h2>
            <p className="mt-1 text-xs text-cms-muted">
              Se guardarán los últimos cambios y el artículo aparecerá en el blog público.
            </p>
            <div className="mt-4">
              <Field
                id="article-publish-path"
                label="Ruta en el blog"
                value={publishedPath ?? publishPathInput}
                readOnly={!!publishedPath}
                onChange={(e) => setPublishPathInput(e.target.value)}
                hint={publishedPath ? "Ruta ya asignada a este artículo." : "Ejemplo: /recursos/mi-articulo"}
              />
            </div>
            {publishState === "error" && <div className="mt-3"><Feedback state="error" message={publishMessage} /></div>}
            <div className="mt-6 flex justify-end gap-2.5">
              <button type="button" className="cms-btn-secondary" onClick={() => setPublishOpen(false)}>Cancelar</button>
              <button type="button" className="cms-btn-primary" disabled={publishState === "saving"} onClick={() => void handlePublish()}>
                <Check className="h-4 w-4" />
                <span>{publishState === "saving" ? "Publicando…" : "Confirmar publicación"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
