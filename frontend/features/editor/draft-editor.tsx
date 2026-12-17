"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { ImagePicker, type ImageSelection } from "../../components/media/image-picker";
import { changedValue, equalDraftValue, rebaseDraftData, retainImageSelection, simultaneousChange } from "./rebase-draft";
import { documentImages, RichTextRenderer } from "../rich-text/rich-text-renderer";
import { ArticleRichText } from "../rich-text/article-rich-text";
import { ArticleReferences } from "./article-references";
import { PresetTools } from "./preset-tools";
import { cleanFields, ObjectFields, type FieldSchema } from "./field-controls";

export type EditorBlock = {
  id: string; type: string; variant: string; version: number; visible?: boolean; anchor?: string;
  data: Record<string, unknown>;
};
type MediaUse = {
  location: string;
  altOverride: string | null;
  decorative: boolean;
  media: { id: string; name: string; alt: string | null };
};
export type EditorDraft = {
  title: string;
  lockVersion: number;
  baseRevisionId: string | null;
  blocks: EditorBlock[];
  schema: Record<string, { label: string; variants: string[]; position: string; maxCount: number; data: FieldSchema }>;
  mediaUses: MediaUse[];
};

function text(value: unknown) { return typeof value === "string" ? value : ""; }

function editableBlockData(type: string, data: Record<string, unknown>, schema: FieldSchema): Record<string, unknown> {
  return {
    ...cleanFields(data, schema) as Record<string, unknown>,
    ...(type === "rich-text" && data.document ? { document: data.document } : {}),
  };
}

function BlockPreview({ block, data, uses, choices, canReadMedia }: {
  block: EditorBlock; data: Record<string, unknown>; uses: MediaUse[];
  choices: Record<string, ImageSelection>; canReadMedia: boolean;
}) {
  const heading = text(data.heading) || text(data.title);
  const body = text(data.intro) || text(data.content) || text(data.caption) || text(data.notice);
  const photos = canReadMedia ? [data.imageId, data.logoId, data.posterId].filter((id): id is string => typeof id === "string" && !!id) : [];
  const links = Array.isArray(data.links) ? data.links : data.link ? [data.link] : [];
  const old = uses.find(({ location }) => location === `block:${block.id}:imageId`);
  const selection = choices.imageId;
  const alt = selection?.mode === "decorative" ? "" : selection?.alt ?? (old?.decorative ? "" : old?.altOverride ?? old?.media.alt ?? "");
  const richImage = canReadMedia ? (id: string, usageId: string) => {
    const path = `document.media.${usageId}`;
    const item = uses.find(({ location }) => location === `block:${block.id}:${path}`);
    const selection = choices[path];
    const alt = selection?.mode === "decorative" || item?.decorative ? "" :
      selection?.alt ?? item?.altOverride ?? item?.media.alt ?? "";
    return <img src={`/api/admin/media/${encodeURIComponent(id)}/file`} alt={alt}
      className="max-h-64 max-w-full object-contain" />;
  } : undefined;
  const split = block.type === "hero" && block.variant === "split" && photos.length > 0;
  return (
    <article className={`grid gap-5 rounded border border-cms-border bg-cms-surface p-5 ${split ? "sm:grid-cols-2" : block.variant === "centered" ? "text-center" : ""}`}>
      <div className="grid content-start gap-3 [overflow-wrap:anywhere]">
        {data.eyebrow ? <p className="text-sm">{text(data.eyebrow)}</p> : null}
        {heading && <p className="text-2xl font-semibold">{heading}</p>}
        {data.document ? <RichTextRenderer document={data.document} image={richImage} /> : body && <p className="whitespace-pre-wrap">{body}</p>}
        <ul className="flex flex-wrap gap-2">
          {links.filter((link) => link && typeof link.label === "string").map((link, index) => (
            <li key={index} className="rounded bg-cms-action px-3 py-2 text-white">{link.label}</li>
          ))}
        </ul>
      </div>
      {photos.map((id) => <img key={id} src={`/api/admin/media/${encodeURIComponent(id)}/file`}
        className="max-h-64 w-full rounded object-contain" alt={alt} />)}
    </article>
  );
}

function ImageSelectionDialog({ target, close, choose }: {
  target: { trigger: HTMLButtonElement };
  close: () => void;
  choose: (selection: ImageSelection) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (target.trigger.isConnected) target.trigger.focus();
    };
  }, [target]);
  return (
    <dialog ref={ref} aria-labelledby="image-dialog-title"
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded border border-cms-border bg-cms-surface p-4 text-cms-text backdrop:bg-black/50"
      onCancel={(event) => { event.preventDefault(); close(); }}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 id="image-dialog-title" className="font-semibold">Elegir imagen para el bloque</h3>
        <button className="min-h-touch underline" type="button" onClick={close}>Cerrar selector</button>
      </div>
      <ImagePicker onSave={async (selection) => choose(selection)} />
    </dialog>
  );
}

function initialChoices(blockId: string, uses: MediaUse[]) {
  const prefix = `block:${blockId}:`;
  return Object.fromEntries(uses.filter(({ location }) => location.startsWith(prefix)).map((use) => [
    use.location.slice(prefix.length),
    { mediaId: use.media.id, mode: use.decorative ? "decorative" : use.altOverride ? "text" : "inherit", alt: use.altOverride ?? undefined } as ImageSelection,
  ]));
}

export function DraftEditor({ id, draft, canReadMedia, article, locale }: {
  id: string; draft: EditorDraft; canReadMedia: boolean; article?: boolean; locale: string;
}) {
  const router = useRouter();
  const [blocks, setBlocks] = useState(draft.blocks);
  const [version, setVersion] = useState(draft.lockVersion);
  const [baseRevisionId, setBaseRevisionId] = useState(draft.baseRevisionId);
  const [conflict, setConflict] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [selected, setSelected] = useState<string | undefined>(draft.blocks[0]?.id);
  const [insertType, setInsertType] = useState<string>();
  const [showCatalog, setShowCatalog] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [removeTrigger, setRemoveTrigger] = useState<HTMLButtonElement>();
  const current = blocks.find((block) => block.id === selected);
  const currentIndex = blocks.findIndex((block) => block.id === selected);
  const blockControls = useRef(new Map<string, HTMLButtonElement>());
  const activeType = insertType ?? current?.type;
  const [data, setData] = useState<Record<string, unknown>>(current?.data ?? {});
  const [variant, setVariant] = useState(current?.variant ?? "");
  const [choices, setChoices] = useState<Record<string, ImageSelection>>(() => canReadMedia && current ? initialChoices(current.id, draft.mediaUses) : {});
  const [choiceBaseline, setChoiceBaseline] = useState(choices);
  const [imageTarget, setImageTarget] = useState<{ path: string; change: (id: string) => void; trigger: HTMLButtonElement }>();
  const [feedback, setFeedback] = useState<{
    state: "saving" | "saved" | "error";
    message?: string;
    needsReview?: boolean;
    comparison?: { block: EditorBlock; mediaUses: MediaUse[] };
  }>();
  useEffect(() => {
    if (draft.lockVersion <= version || !current || insertType || conflict ||
      !equalDraftValue(data, current.data) || variant !== current.variant || !equalDraftValue(choices, choiceBaseline)) return;
    const fresh = draft.blocks.find((block) => block.id === current.id) ?? draft.blocks[0];
    const images = fresh && canReadMedia ? initialChoices(fresh.id, draft.mediaUses) : {};
    setBlocks(draft.blocks);
    setSelected(fresh?.id);
    setData(fresh?.data ?? {});
    setVariant(fresh?.variant ?? "");
    setChoices(images);
    setChoiceBaseline(images);
    setVersion(draft.lockVersion);
    setBaseRevisionId(draft.baseRevisionId);
  }, [draft, version, current, insertType, conflict, data, variant, choices, choiceBaseline, canReadMedia]);

  const saving = useRef(false);
  const dirty = (current !== undefined || insertType !== undefined) &&
    (!equalDraftValue(data, current?.data ?? {}) || variant !== (current?.variant ?? variant) || !equalDraftValue(choices, choiceBaseline));
  const autoSave = useEffectEvent(() => { void save(undefined, true); });

  useEffect(() => {
    if (!article || !current || !dirty || conflict || imageTarget || feedback?.state === "saving") return;
    if (feedback?.state === "error" || feedback?.needsReview) return;
    const timeout = window.setTimeout(autoSave, 1100);
    return () => window.clearTimeout(timeout);
  }, [article, current, data, variant, choices, dirty, conflict, imageTarget, feedback?.state, feedback?.needsReview]);

  useEffect(() => {
    if (!article || (!dirty && feedback?.state !== "saving")) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    function warnLink(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 ||
        link.getAttribute("target") === "_blank" || link.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm("Hay cambios pendientes. ¿Salir del artículo?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", warnLink, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", warnLink, true);
    };
  }, [article, dirty, feedback?.state]);

  if (!activeType) return <Feedback state="empty" message="Todavía no hay bloques para editar." />;
  const definition = draft.schema[activeType];
  const addable = Object.entries(draft.schema).filter(([type, rule]) =>
    rule.position === "body" && blocks.filter((block) => block.type === type).length < rule.maxCount);
  const visibleBlock = current ?? { id: "nuevo", type: activeType, version: 1, variant, data };

  function select(block: EditorBlock) {
    if (saving.current || article && dirty) return;
    setInsertType(undefined);
    setShowCatalog(false);
    setSelected(block.id);
    setData(block.data);
    setVariant(block.variant);
    const initial = canReadMedia ? initialChoices(block.id, draft.mediaUses) : {};
    setChoices(initial);
    setChoiceBaseline(initial);
    setConflict(false);
    setFeedback(undefined);
  }

  function prepare(type: string) {
    setSelected(undefined);
    setInsertType(type);
    setData({});
    setVariant(draft.schema[type].variants[0]);
    setChoices({});
    setChoiceBaseline({});
    setConflict(false);
    setFeedback(undefined);
  }

  async function changeStructure(
    operation: string, payload: Record<string, unknown>, success: (ordered: EditorBlock[]) => string,
  ) {
    if (!current || feedback?.state === "saving" || article && dirty) return;
    setFeedback({ state: "saving" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(current.id)}/${operation}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, lockVersion: version }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(result?.blocks)) throw new Error(typeof result?.message === "string" ? result.message : "No se pudo guardar el cambio.");
      const ordered = result.blocks as EditorBlock[];
      setBlocks(ordered);
      setVersion(result.lockVersion);
      const stillPresent = ordered.some((block) => block.id === current.id);
      const focusId = stillPresent ? current.id : ordered[Math.min(currentIndex, ordered.length - 1)].id;
      if (!stillPresent) select(ordered.find((block) => block.id === focusId)!);
      setFeedback({ state: "saved", message: success(ordered) });
      requestAnimationFrame(() => blockControls.current.get(focusId)?.focus());
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo guardar el cambio." });
    }
  }

  function move(direction: "up" | "down") {
    return changeStructure("order", { direction }, (ordered) => `Bloque en posición ${ordered.findIndex((block) => block.id === current?.id) + 1} de ${ordered.length}.`);
  }

  function toggleVisibility() {
    const visible = current?.visible === false;
    return changeStructure("visibility", { visible }, () => visible ? "Bloque visible." : "Bloque oculto.");
  }

  async function duplicate() {
    if (!current || feedback?.state === "saving" || article && dirty) return;
    setFeedback({ state: "saving" });
    try {
      const response = await fetch(`/api/admin/drafts/${id}/blocks/${encodeURIComponent(current.id)}/duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lockVersion: version }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.block) throw new Error(typeof result?.message === "string" ? result.message : "No se pudo duplicar el bloque.");
      setBlocks(result.blocks);
      setSelected(result.block.id);
      setData((latest) => latest === data ? result.block.data : latest);
      setVariant((latest) => latest === variant ? result.block.variant : latest);
      setVersion(result.lockVersion);
      setFeedback({ state: "saved", message: "Bloque duplicado." });
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo duplicar el bloque." });
    }
  }

  async function recover(preserve: boolean) {
    if (recovering) return;
    setRecovering(true);
    try {
      const response = await fetch(`/api/admin/drafts/${id}/editor`, { cache: "no-store" });
      if (!response.ok) throw new Error("No se pudo cargar la versión más reciente. Tus cambios siguen en el formulario.");
      const latest = await response.json() as EditorDraft;
      const freshest = latest.blocks.find((block) => block.id === current?.id);
      let comparison: { block: EditorBlock; mediaUses: MediaUse[] } | undefined;

      if (preserve && freshest && current) {
        const local = editableBlockData(current.type, data, definition.data);
        const fields = new Set([...Object.keys(current.data), ...Object.keys(local), ...Object.keys(freshest.data)]);
        if ([...fields].some((key) => simultaneousChange(current.data[key], local[key], freshest.data[key])) ||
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
        setChoices(rebasedChoices);
        setChoiceBaseline(freshChoices);
      } else if (preserve && current) {
        setSelected(undefined);
        setInsertType(current.type);
        setChoiceBaseline({});
      } else if (!preserve) {
        const target = freshest ?? latest.blocks[0];
        setSelected(target?.id);
        setInsertType(undefined);
        setData(target?.data ?? {});
        setVariant(target?.variant ?? "");
        const next = target && canReadMedia ? initialChoices(target.id, latest.mediaUses) : {};
        setChoices(next);
        setChoiceBaseline(next);
      }
      setBlocks(latest.blocks);
      setVersion(latest.lockVersion);
      setBaseRevisionId(latest.baseRevisionId);
      setConflict(false);
      setFeedback({
        state: "saved", needsReview: preserve, comparison,
        message: preserve ? "Revisa el resultado y elige Guardar bloque para confirmar." : "Se cargó la versión más reciente.",
      });
    } catch (error) {
      setFeedback({
        state: "error",
        message: error instanceof Error ? error.message : "No se pudo recuperar el borrador.",
      });
    } finally {
      setRecovering(false);
    }
  }

  async function save(event?: FormEvent<HTMLFormElement>, automatic = false) {
    event?.preventDefault();
    if (!activeType || conflict || saving.current || feedback?.state === "saving") return;
    saving.current = true;
    setFeedback({ state: "saving", message: automatic ? "Guardando automáticamente…" : undefined });
    try {
      const base = `/api/admin/drafts/${id}/blocks`;
      const response = await fetch(current ? `${base}/${encodeURIComponent(current.id)}` : base, {
        method: current ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: editableBlockData(activeType, data, definition.data),
          variant, lockVersion: version, baseRevisionId, ...(insertType && { type: insertType }),
          imageChoices: Object.entries(choices).map(([path, selection]) => ({ path, id: selection.mediaId, mode: selection.mode, alt: selection.alt })),
        }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 409) {
        setConflict(true);
        setFeedback({ state: "error", message: "Otra sesión guardó cambios. Tu edición sigue disponible." });
        return;
      }
      if (!response.ok || !result?.block) {
        throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo guardar el bloque.");
      }
      setBlocks((previous) => current
        ? previous.map((block) => block.id === current.id ? result.block as EditorBlock : block)
        : [...previous, result.block as EditorBlock]);
      setSelected(result.block.id);
      setInsertType(undefined);
      setShowCatalog(false);
      setData((latest) => latest === data ? result.block.data : latest);
      setVariant((latest) => latest === variant ? result.block.variant : latest);
      setVersion(result.lockVersion);
      setChoiceBaseline(choices);
      setFeedback({ state: "saved", message: automatic ? "Guardado automático confirmado." : undefined });
      router.refresh();
    } catch (cause) {
      setFeedback({ state: "error", message: cause instanceof Error ? cause.message : "No se pudo guardar el bloque." });
    } finally {
      saving.current = false;
    }
  }

  return (
    <section aria-labelledby="editor-heading" className="mt-8 grid min-w-0 gap-5">
      <h2 id="editor-heading" className="text-xl font-semibold">Editor del borrador</h2>
      <ul className="flex flex-wrap gap-2" aria-label="Bloques del documento">
        {blocks.map((block) => (
          <li key={block.id}><button id={`draft-block-${block.id}`} type="button" aria-pressed={block.id === selected} ref={(element) => {
            if (element) blockControls.current.set(block.id, element);
            else blockControls.current.delete(block.id);
          }}
            className="min-h-touch rounded border border-cms-border px-3 aria-pressed:bg-cms-action aria-pressed:text-white"
            disabled={article && dirty && block.id !== selected}
            onClick={() => select(block)}>
            {draft.schema[block.type]?.label ?? block.type}{typeof block.data.heading === "string" ? ` · ${block.data.heading}` : ""}{block.visible === false ? " (oculto)" : ""}
          </button></li>
        ))}
      </ul>
      {current && currentIndex > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Posición del bloque">
          <button type="button" className="min-h-touch rounded border border-cms-border px-3 disabled:opacity-60"
            disabled={feedback?.state === "saving" || article && dirty || currentIndex === 1} onClick={() => void move("up")}>Subir bloque</button>
          <button type="button" className="min-h-touch rounded border border-cms-border px-3 disabled:opacity-60"
            disabled={feedback?.state === "saving" || article && dirty || currentIndex >= blocks.length - 1} onClick={() => void move("down")}>Bajar bloque</button>
          <button type="button" className="min-h-touch rounded border border-cms-border px-3"
            disabled={feedback?.state === "saving" || article && dirty} onClick={() => void toggleVisibility()}>
            {current.visible === false ? "Mostrar bloque" : "Ocultar bloque"}
          </button>
          <button type="button" className="min-h-touch rounded border border-cms-error px-3 text-cms-error"
            disabled={feedback?.state === "saving" || article && dirty} onClick={(event) => setRemoveTrigger(event.currentTarget)}>Quitar bloque</button>
        </div>
      )}
      {addable.length > 0 && (
        <button type="button" className="min-h-touch w-fit rounded border border-cms-border px-3" disabled={article && dirty} aria-expanded={showCatalog} aria-controls="contextual-block-catalog"
          onClick={() => setShowCatalog(!showCatalog)}>Añadir bloque</button>
      )}
      <button type="button" className="min-h-touch w-fit rounded border border-cms-border px-3"
        disabled={article && dirty} aria-expanded={showPresets} onClick={() => setShowPresets(!showPresets)}>Presets</button>
      {showPresets && !(article && dirty) && <PresetTools draftId={id} lockVersion={version}
        choices={blocks.filter((block) => draft.schema[block.type]?.position === "body").map((block) => ({
          id: block.id, label: `${draft.schema[block.type].label}${typeof block.data.heading === "string" ? ` · ${block.data.heading}` : ""}`,
        }))}
        onApplied={(result) => {
          setBlocks(result.blocks);
          setVersion(result.lockVersion);
          const first = result.blocks.find((block) => block.id === result.firstBlockId);
          if (first) select(first);
          setShowPresets(false);
          setFeedback({ state: "saved", message: "Preset aplicado." });
          router.refresh();
        }} />}
      {showCatalog && (
        <ul id="contextual-block-catalog" aria-label="Bloques disponibles" className="flex flex-wrap gap-2">
          {addable.map(([type, rule]) => (
            <li key={type}><button className="min-h-touch rounded border border-cms-border px-3" type="button"
              aria-pressed={insertType === type} disabled={article && dirty} onClick={() => prepare(type)}>{rule.label}</button></li>
          ))}
        </ul>
      )}
      <div className="grid min-w-0 gap-5 md:grid-cols-2">
        <section className="grid min-w-0 content-start gap-3" aria-labelledby="composition-label">
          <h3 id="composition-label" className="font-semibold">Composición</h3>
          {visibleBlock.visible === false
            ? <p>El bloque está oculto en la composición.</p>
            : <BlockPreview block={{ ...visibleBlock, variant }} data={data} uses={draft.mediaUses} choices={choices} canReadMedia={canReadMedia} />}
        </section>
        <form method="post" onSubmit={save} className="grid min-w-0 gap-4">
          <h3 className="font-semibold">{insertType ? `Nuevo bloque: ${definition.label}` : "Propiedades del bloque"}</h3>
          <label className="grid gap-1">
            Variante de presentación
            <select value={variant} onChange={(event) => setVariant(event.target.value)}
              className="min-h-touch rounded border border-cms-border bg-cms-surface px-3">
              {definition.variants.map((option) => <option key={option} value={option}>
                {activeType === "contact" && option === "site" ? "Canales del sitio" : option}
              </option>)}
            </select>
          </label>
          {activeType === "rich-text" && <ArticleRichText
            key={`rich-${current?.id ?? insertType}`} document={data.document} plain={text(data.content)}
            pickImage={canReadMedia ? (path, change, trigger) => setImageTarget({ path, change, trigger }) : undefined}
            onChange={(document, content) => {
              setData((previous) => ({ ...previous, document, content }));
              const paths = documentImages(document);
              setChoices((previous) => Object.fromEntries(Object.entries(previous).filter(([path]) =>
                !path.startsWith("document.media.") || paths.has(path))));
            }} />}
          {activeType === "articles" && variant !== "archive" && <ArticleReferences locale={locale}
            ids={Array.isArray(data.ids) ? data.ids as string[] : []} change={ids => setData(previous => ({ ...previous, ids }))} />}
          <ObjectFields key={current?.id ?? insertType} schema={activeType === "rich-text" || activeType === "articles" ? {
            ...definition.data, properties: Object.fromEntries(Object.entries(definition.data.properties ?? {})
              .filter(([key]) => activeType === "rich-text" ? key !== "document" && key !== "content" : key !== "ids")),
          } : definition.data} value={data}
            change={(value) => setData(value as Record<string, unknown>)} controls={{
              canReadMedia,
              featuredImage: article && activeType === "hero",
              openImage: (path, change, trigger) => setImageTarget({ path, change, trigger }),
              clearImage: (path) => setChoices((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => key !== path))),
              removeItem: (path, index) => setChoices((previous) => Object.fromEntries(Object.entries(previous).flatMap(([key, choice]) => {
                if (!key.startsWith(path + ".")) return [[key, choice]];
                const rest = key.slice(path.length + 1);
                const [first, ...parts] = rest.split(".");
                const position = Number(first);
                if (position === index) return [];
                return [[position > index ? [path, position - 1, ...parts].join(".") : key, choice]];
              }))),
            }} />
          <button className="min-h-touch w-fit rounded bg-cms-action px-4 text-white" disabled={conflict || feedback?.state === "saving"}>
            {insertType ? "Insertar bloque" : "Guardar bloque"}
          </button>
          {current && addable.some(([type]) => type === current.type) && (
            <button type="button" className="min-h-touch w-fit rounded border border-cms-border px-3"
              disabled={feedback?.state === "saving" || variant !== current.variant || JSON.stringify(data) !== JSON.stringify(current.data)}
              onClick={() => void duplicate()}>Duplicar bloque</button>
          )}
          {article && insertType && <button type="button" className="min-h-touch w-fit underline"
            disabled={feedback?.state === "saving"} onClick={() => {
              if (dirty && !window.confirm("¿Descartar el bloque sin insertar?")) return;
              const first = blocks[0];
              if (!first) return;
              setInsertType(undefined);
              setSelected(first.id);
              setData(first.data);
              setVariant(first.variant);
              const images = canReadMedia ? initialChoices(first.id, draft.mediaUses) : {};
              setChoices(images);
              setChoiceBaseline(images);
              setFeedback(undefined);
            }}>Cancelar inserción</button>}
          {article && dirty && feedback?.state !== "saving" && <p role="status">Cambios pendientes de guardar.</p>}
          {article && dirty && !conflict && feedback?.state === "error" && (
            <button type="button" className="min-h-touch w-fit rounded border px-3" onClick={() => void save()}>Reintentar guardado</button>
          )}
          <Feedback state={feedback?.state} message={feedback?.message} />
          {feedback?.comparison && current && (
            <details open className="grid gap-3 rounded border border-cms-border p-3">
              <summary className="min-h-touch cursor-pointer font-semibold">Comparar cambios en el mismo campo</summary>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="font-semibold">Mis cambios reaplicados</p>
                  <BlockPreview block={visibleBlock} data={data} uses={draft.mediaUses} choices={choices} canReadMedia={canReadMedia} />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold">Última versión guardada</p>
                  <BlockPreview block={feedback.comparison.block} data={feedback.comparison.block.data}
                    uses={feedback.comparison.mediaUses} choices={{}} canReadMedia={canReadMedia} />
                </div>
              </div>
              <div className="mt-3">
                <button type="button" className="min-h-touch rounded border border-cms-border px-3"
                  disabled={recovering} onClick={() => void recover(false)}>Usar la versión más reciente</button>
              </div>
            </details>
          )}
          {conflict && (
            <div className="grid gap-2 rounded border border-cms-border p-3" aria-label="Recuperar edición">
              <p>Al reaplicar, tus cambios se mantienen y los campos que no editaste se actualizan. Revisa el resultado antes de guardarlo.</p>
              <button type="button" className="min-h-touch w-fit rounded border border-cms-border px-3" disabled={recovering} onClick={() => void recover(true)}>
                Reaplicar mis cambios
              </button>
              <button type="button" className="min-h-touch w-fit underline" disabled={recovering} onClick={() => void recover(false)}>
                Usar la versión más reciente
              </button>
            </div>
          )}
        </form>
      </div>
      {removeTrigger && <Confirmation
        title="¿Quitar este bloque del borrador?"
        description="Se retirará solo de este borrador. Las revisiones guardadas y la publicación actual se conservarán."
        confirmLabel="Quitar del borrador"
        returnFocus={removeTrigger}
        onCancel={() => setRemoveTrigger(undefined)}
        onConfirm={() => {
          setRemoveTrigger(undefined);
          void changeStructure("remove", { confirm: true }, () => "Bloque retirado del borrador.");
        }}
      />}
      {imageTarget && <ImageSelectionDialog target={imageTarget} close={() => setImageTarget(undefined)}
        choose={(selection) => {
          setChoices((previous) => ({ ...previous, [imageTarget.path]: selection }));
          imageTarget.change(selection.mediaId);
          setImageTarget(undefined);
        }} />}
    </section>
  );
}
