// código nuevo edizon
"use client";

import { useEffect, useRef, useState } from "react";
import {
  EditorContent,
  // código nuevo edizon
  Extension,
  Mark,
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  textblockTypeInputRule,
  useEditor,
  useEditorState,
  type Editor,
  type JSONContent,
  type NodeViewProps,
} from "@tiptap/react";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter,
  // código nuevo edizon
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronDown,
  ChevronUp,
  Hash,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minus,
  Palette,
  PlaySquare,
  Quote,
  Redo2,
  RefreshCw,
  RemoveFormatting,
  SlidersHorizontal,
  Sparkles,
  Strikethrough,
  Table2,
  Trash2,
  Underline,
  Undo2,
  X,
} from "lucide-react";

function permittedLink(href: string) {
  if (!href || /[\s\\\u0000-\u001f\u007f]/.test(href) || href.length > 1800) return false;
  if (/^\/(?!\/)/.test(href) || /^#[a-z][a-z0-9-]*$/.test(href) ||
      /^tel:\+?[\d()-]+$/.test(href) || /^mailto:[^@?<>]+@[^@?<>]+$/.test(href)) return true;
  try {
    const url = new URL(href);
    return url.protocol === "https:" && !!url.hostname && !url.username && !url.password;
  } catch { return false; }
}

// código nuevo edizon
// Qué hace: intercambia de posición un bloque del artículo (imagen o video) hacia arriba o abajo respecto al bloque vecino.
// Para qué: compartir la misma lógica de reordenamiento entre nodos de imagen y video sin duplicar código ProseMirror.
// Pasos: obtiene el índice del nodo raíz en el documento, calcula el vecino destino y aplica el reemplazo en la transacción.
// Cómo cambiarla: agrega límites o saltos si incorporas nodos no desplazables en la raíz del editor.
function moveRootDocBlock(editor: NonNullable<ReturnType<typeof useEditor>>, getPos: () => number | undefined, direction: "up" | "down") {
  const pos = typeof getPos === "function" ? getPos() : null;
  if (typeof pos !== "number") return;
  const doc = editor.state.doc;
  const index = doc.resolve(pos).index(0);
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= doc.childCount) return;

  let offset = 0;
  const firstIdx = Math.min(index, targetIndex);
  const secondIdx = Math.max(index, targetIndex);
  for (let i = 0; i < firstIdx; i++) {
    offset += doc.child(i).nodeSize;
  }
  const firstNode = doc.child(firstIdx);
  const secondNode = doc.child(secondIdx);
  const tr = editor.state.tr.replaceWith(offset, offset + firstNode.nodeSize + secondNode.nodeSize, [
    secondNode,
    firstNode,
  ]);
  editor.view.dispatch(tr.scrollIntoView());
}

// Qué hace: extrae el identificador de 11 caracteres desde cualquier enlace estándar o corto de YouTube.
// Para qué: validar e incrustar videos de forma segura usando únicamente youtube-nocookie.com.
// Pasos: valida si el texto ya es un ID de 11 caracteres o inspecciona watch?v=, youtu.be/, shorts/ y embed/.
// Cómo cambiarla: agrega soporte de dominio si decides permitir otros reproductores aprobados en la CSP.
function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    let candidate = "";
    if (host === "youtu.be") {
      candidate = url.pathname.slice(1).split("/")[0] ?? "";
    } else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const fromQuery = url.searchParams.get("v");
      if (fromQuery) candidate = fromQuery;
      else {
        const parts = url.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(parts[0] ?? "")) candidate = parts[1] ?? "";
      }
    }
    return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

type PickImageFn = (path: string, insert: (mediaId: string) => void, trigger: HTMLButtonElement) => void;

// código nuevo edizon
const EditorialMarkdownShortcuts = Extension.create({
  name: "editorialMarkdownShortcuts",
  addInputRules() {
    const headingType = this.editor.schema.nodes.heading;
    if (!headingType) return [];
    return [
      textblockTypeInputRule({
        find: /^#\s$/,
        type: headingType,
        getAttributes: { level: 2 },
      }),
    ];
  },
});

// Qué hace: convierte sintaxis Markdown en línea (enlaces, negrita, cursiva y tachado) a nodos de texto TipTap.
// Para qué: permitir escribir o pegar texto con formato Markdown sin perder estilos al llevarlo al editor visual.
// Pasos: busca coincidencias ordenadas de enlace, negrita, tachado y cursiva y emite nodos text con sus marcas válidas.
// Cómo cambiarla: agrega nuevas expresiones al patrón si deseas soportar más marcas en línea en el futuro.
function parseInlineMarkdown(text: string): JSONContent[] {
  if (!text) return [];
  const out: JSONContent[] = [];
  const tokenRegex = /\[([^\]\n]+)\]\(([^)\n]+)\)|\*\*([^*\n]+)\*\*|__([^_\n]+)__|~~([^~\n]+)~~|\*([^*\s](?:[^*\n]*?[^*\s])?)\*/g;
  let lastIndex = 0;

  for (const match of text.matchAll(tokenRegex)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      out.push({ type: "text", text: text.slice(lastIndex, index) });
    }
    const [full, linkLabel, linkHref, boldStar, boldUnder, strikeText, italicText] = match;
    if (linkLabel !== undefined && linkHref !== undefined) {
      const cleanHref = linkHref.trim();
      if (permittedLink(cleanHref)) {
        out.push({ type: "text", text: linkLabel, marks: [{ type: "link", attrs: { href: cleanHref } }] });
      } else {
        out.push({ type: "text", text: linkLabel });
      }
    } else if (boldStar !== undefined || boldUnder !== undefined) {
      out.push({ type: "text", text: (boldStar ?? boldUnder) || "", marks: [{ type: "bold" }] });
    } else if (strikeText !== undefined) {
      out.push({ type: "text", text: strikeText, marks: [{ type: "strike" }] });
    } else if (italicText !== undefined) {
      out.push({ type: "text", text: italicText, marks: [{ type: "italic" }] });
    } else {
      out.push({ type: "text", text: full });
    }
    lastIndex = index + full.length;
  }

  if (lastIndex < text.length) {
    out.push({ type: "text", text: text.slice(lastIndex) });
  }
  return out.length ? out : [{ type: "text", text }];
}

// Qué hace: transforma un bloque de texto Markdown pegado desde el portapapeles en nodos estructurados de TipTap.
// Para qué: que quien redacta en Markdown o pega borradores externos obtenga títulos, listas, citas y formato real al instante.
// Pasos: verifica si existen patrones Markdown, recorre líneas agrupando listas o citas y retorna el arreglo de bloques JSON.
// Cómo cambiarla: incorpora aquí otros patrones de bloque si agregas nuevos nodos compatibles en el esquema del blog.
function parseMarkdownToTipTap(raw: string): JSONContent[] | null {
  const normalized = raw.replace(/\r\n?/g, "\n");
  const hasMarkdownSyntax =
    /^#{1,4}\s+\S/m.test(normalized) ||
    /^[-*+]\s+\S/m.test(normalized) ||
    /^\d+\.\s+\S/m.test(normalized) ||
    /^>\s+\S/m.test(normalized) ||
    /^---+\s*$/m.test(normalized) ||
    /\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|\[[^\]\n]+\]\([^)\n]+\)|\*[^*\s][^*\n]*\*/.test(normalized);

  if (!hasMarkdownSyntax) return null;

  const lines = normalized.split("\n");
  const nodes: JSONContent[] = [];
  let bulletItems: JSONContent[] = [];
  let orderedItems: JSONContent[] = [];
  let quoteParagraphs: JSONContent[] = [];

  const flushOpenContainers = () => {
    if (bulletItems.length) {
      nodes.push({ type: "bulletList", content: bulletItems });
      bulletItems = [];
    }
    if (orderedItems.length) {
      nodes.push({ type: "orderedList", content: orderedItems });
      orderedItems = [];
    }
    if (quoteParagraphs.length) {
      nodes.push({ type: "blockquote", content: quoteParagraphs });
      quoteParagraphs = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushOpenContainers();
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushOpenContainers();
      const level = Math.min(4, Math.max(2, headingMatch[1].length));
      nodes.push({
        type: "heading",
        attrs: { level },
        content: parseInlineMarkdown(headingMatch[2].trim()),
      });
      continue;
    }

    if (/^---+\s*$/.test(trimmed)) {
      flushOpenContainers();
      nodes.push({ type: "horizontalRule" });
      continue;
    }

    const quoteMatch = /^>\s*(.*)$/.exec(trimmed);
    if (quoteMatch) {
      if (bulletItems.length) {
        nodes.push({ type: "bulletList", content: bulletItems });
        bulletItems = [];
      }
      if (orderedItems.length) {
        nodes.push({ type: "orderedList", content: orderedItems });
        orderedItems = [];
      }
      quoteParagraphs.push({
        type: "paragraph",
        ...(quoteMatch[1].trim() ? { content: parseInlineMarkdown(quoteMatch[1].trim()) } : {}),
      });
      continue;
    }

    const bulletMatch = /^[-*+]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      if (orderedItems.length) {
        nodes.push({ type: "orderedList", content: orderedItems });
        orderedItems = [];
      }
      if (quoteParagraphs.length) {
        nodes.push({ type: "blockquote", content: quoteParagraphs });
        quoteParagraphs = [];
      }
      bulletItems.push({
        type: "listItem",
        content: [{ type: "paragraph", content: parseInlineMarkdown(bulletMatch[1].trim()) }],
      });
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      if (bulletItems.length) {
        nodes.push({ type: "bulletList", content: bulletItems });
        bulletItems = [];
      }
      if (quoteParagraphs.length) {
        nodes.push({ type: "blockquote", content: quoteParagraphs });
        quoteParagraphs = [];
      }
      orderedItems.push({
        type: "listItem",
        content: [{ type: "paragraph", content: parseInlineMarkdown(orderedMatch[1].trim()) }],
      });
      continue;
    }

    flushOpenContainers();
    nodes.push({
      type: "paragraph",
      content: parseInlineMarkdown(line),
    });
  }

  flushOpenContainers();
  return nodes.length ? nodes : null;
}

// Qué hace: renderiza una imagen insertada dentro del artículo con controles ocultables para moverla, redimensionarla y alinearla.
// Para qué: mantener limpio el lienzo de escritura y mostrar el panel de edición solo cuando el usuario decide editar la imagen.
// Pasos: mantiene oculto el panel de opciones por defecto, expone un botón discreto en la esquina y cierra el panel con clic fuera o Escape.
// Cómo cambiarla: agrega nuevos botones en la barra desplegable del nodo si necesitas más estilos de marco.
function LibraryImageNodeView({ node, updateAttributes, deleteNode, selected, editor, getPos, extension }: NodeViewProps) {
  const [controlsOpen, setControlsOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!controlsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as globalThis.Node)) {
        setControlsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setControlsOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [controlsOpen]);

  const imageId = String(node.attrs.imageId ?? "");
  const usageId = String(node.attrs.usageId ?? "");
  const widthPct = typeof node.attrs.widthPct === "number" ? node.attrs.widthPct : 100;
  const heightPx = typeof node.attrs.heightPx === "number" ? node.attrs.heightPx : null;
  const align = (node.attrs.align as "left" | "center" | "right" | "full" | "float-left" | "float-right") || "center";
  const fit = (node.attrs.fit as "cover" | "contain") || "contain";
  const radius = typeof node.attrs.radius === "number" ? node.attrs.radius : 10;
  const caption = typeof node.attrs.caption === "string" ? node.attrs.caption : "";

  const isFloated = align === "float-left" || align === "float-right";
  const wrapperClass =
    align === "float-left"
      ? "cms-tiptap-float-left select-none"
      : align === "float-right"
        ? "cms-tiptap-float-right select-none"
        : "my-4 select-none";
  const alignClass =
    align === "left"
      ? "mr-auto ml-0"
      : align === "right"
        ? "ml-auto mr-0"
        : "mx-auto";

  function moveBlock(direction: "up" | "down") {
    moveRootDocBlock(editor, getPos, direction);
  }

  function startResize(event: React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const container = boxRef.current?.parentElement;
    if (!container) return;
    const containerWidth = Math.max(200, container.getBoundingClientRect().width);
    const startX = event.clientX;
    const startWidthPct = align === "full" ? 100 : widthPct;

    const onMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const next = Math.min(100, Math.max(20, Math.round(startWidthPct + (dx / containerWidth) * 100)));
      updateAttributes({ widthPct: next, ...(align === "full" && next < 100 ? { align: "center" } : {}) });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const onReplace = (extension.options as { getPickImage?: () => PickImageFn | undefined }).getPickImage?.();

  return (
    <NodeViewWrapper
      className={wrapperClass}
      style={isFloated ? { width: `${Math.min(65, widthPct)}%` } : undefined}
      contentEditable={false}
    >
      <div
        ref={boxRef}
        style={{ width: isFloated || align === "full" ? "100%" : `${widthPct}%`, maxWidth: "100%" }}
        className={`group relative rounded-xl transition ${isFloated ? "" : alignClass} ${
          controlsOpen
            ? "ring-2 ring-cms-action ring-offset-2"
            : selected
              ? "ring-2 ring-[#c99354]/80 ring-offset-2"
              : "hover:ring-2 hover:ring-[#c99354]/60"
        }`}
      >
        <div className="absolute inset-0 z-30 pointer-events-none overflow-clip" style={{containerType:"size"}}>
          <div className="sticky top-16 mx-auto flex max-w-full flex-col items-center pointer-events-auto overflow-auto" style={{maxHeight:"100cqh",width:controlsOpen ? "26rem" : "max-content"}} onMouseDown={event=>event.stopPropagation()}>
        <div className="flex max-w-full shrink-0 flex-wrap justify-center items-center gap-1 rounded-full border border-white/15 bg-[#201915]/95 p-1 text-[11px] text-[#fbf8f3] shadow-lg">
          <button type="button" title="Subir imagen" aria-label="Subir imagen" className="px-2 text-base" onClick={() => moveBlock("up")}>↑</button>
          <button type="button" title="Bajar imagen" aria-label="Bajar imagen" className="px-2 text-base" onClick={() => moveBlock("down")}>↓</button>
          <button
            type="button"
            aria-expanded={controlsOpen}
            onClick={(e) => {
              e.stopPropagation();
              setControlsOpen((prev) => !prev);
            }}
            className="inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 font-semibold transition hover:bg-[#690e13]"
          >
            {controlsOpen ? <X className="h-3 w-3" /> : <SlidersHorizontal className="h-3 w-3 text-[#c99354]" />}
            <span>{controlsOpen ? "Ocultar" : "Editar imagen"}</span>
          </button>
          {!controlsOpen && (
            <button
              type="button"
              title="Quitar imagen"
              aria-label="Quitar imagen"
              onClick={(e) => {
                e.stopPropagation();
                deleteNode();
              }}
              className="grid h-7 w-7 place-items-center rounded-full text-red-200 transition hover:bg-red-700 hover:text-white"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>

        {controlsOpen && (
          <div className="mt-1 max-h-[min(54dvh,430px)] overflow-y-auto flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-xs shadow-xl">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ["float-left", "Izquierda con texto al lado", AlignLeft, "Izq.+texto"],
                  ["float-right", "Derecha con texto al lado", AlignRight, "Der.+texto"],
                  ["left", "Bloque a la izquierda", AlignLeft, "Izq."],
                  ["center", "Bloque centrado", AlignCenter, "Centro"],
                  ["right", "Bloque a la derecha", AlignRight, "Der."],
                  ["full", "Ancho completo", Maximize2, "100%"],
                ] as const
              ).map(([val, title, Icon, shortLabel]) => (
                <button
                  key={val}
                  type="button"
                  title={title}
                  aria-label={`Alinear: ${title}`}
                  onClick={() => {
                    const isFloat = val === "float-left" || val === "float-right";
                    updateAttributes({
                      align: val,
                      ...(val === "full" ? { widthPct: 100 } : {}),
                      ...(isFloat && widthPct > 65 ? { widthPct: 45 } : {}),
                      ...((val === "left" || val === "right") && widthPct === 100 ? { widthPct: 65 } : {}),
                    });
                  }}
                  className={`inline-flex min-h-9 items-center gap-1 rounded-lg border px-2 font-semibold transition ${
                    align === val
                      ? "border-cms-action bg-cms-action text-white"
                      : "border-cms-border bg-white text-cms-text hover:border-cms-action"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{shortLabel}</span>
                </button>
              ))}

              <span className="mx-1 h-5 w-px bg-cms-border" />

              {[35, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => updateAttributes({ widthPct: pct, ...(pct < 100 && align === "full" ? { align: "center" } : {}) })}
                  className={`min-h-9 rounded-lg border px-2 font-semibold ${
                    widthPct === pct && align !== "full"
                      ? "border-cms-action bg-cms-action text-white"
                      : "border-cms-border bg-white text-cms-text hover:border-cms-action"
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                title="Subir imagen antes del bloque anterior"
                aria-label="Subir imagen"
                onClick={() => moveBlock("up")}
                className="grid h-9 w-9 place-items-center rounded-lg border border-cms-border bg-white text-cms-text hover:border-cms-action"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Bajar imagen después del siguiente bloque"
                aria-label="Bajar imagen"
                onClick={() => moveBlock("down")}
                className="grid h-9 w-9 place-items-center rounded-lg border border-cms-border bg-white text-cms-text hover:border-cms-action"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>

              {onReplace && usageId && (
                <button
                  type="button"
                  onClick={(e) =>
                    onReplace(`document.media.${usageId}`, (newMediaId) => {
                      updateAttributes({ imageId: newMediaId });
                    }, e.currentTarget)
                  }
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-cms-border bg-white px-2.5 font-semibold text-cms-text hover:border-cms-action"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Cambiar</span>
                </button>
              )}

              <button
                type="button"
                title="Quitar imagen"
                aria-label="Quitar imagen"
                onClick={() => deleteNode()}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 font-semibold text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Quitar</span>
              </button>

              <button
                type="button"
                onClick={() => setControlsOpen(false)}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#201915] px-2.5 font-semibold text-white hover:bg-[#3a2e27]"
              >
                <span>Listo</span>
              </button>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 border-t border-cms-border pt-2">
              <label className="flex items-center gap-1.5 font-semibold text-cms-muted">
                <span>Ancho ({widthPct}%)</span>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={widthPct}
                  onChange={(e) =>
                    updateAttributes({
                      widthPct: Number(e.target.value),
                      ...(align === "full" ? { align: "center" } : {}),
                    })
                  }
                  className="w-24"
                />
              </label>

              <label className="flex items-center gap-1 font-semibold text-cms-muted">
                <span>Alto (px)</span>
                <input
                  type="number"
                  min={120}
                  max={900}
                  placeholder="Auto"
                  value={heightPx ?? ""}
                  onChange={(e) => {
                    const val = e.target.value ? Math.min(900, Math.max(120, Number(e.target.value))) : null;
                    updateAttributes({ heightPx: val });
                  }}
                  className="min-h-8 w-20 rounded border border-cms-border bg-white px-2 py-0.5 text-xs text-cms-text"
                />
              </label>

              <select
                aria-label="Ajuste de imagen"
                value={fit}
                onChange={(e) => updateAttributes({ fit: e.target.value })}
                className="min-h-8 rounded border border-cms-border bg-white px-2 py-0.5 text-xs text-cms-text"
              >
                <option value="contain">Completa (sin recortar)</option>
                <option value="cover">Recortar para llenar</option>
              </select>

              <select
                aria-label="Bordes redondeados"
                value={radius}
                onChange={(e) => updateAttributes({ radius: Number(e.target.value) })}
                className="min-h-8 rounded border border-cms-border bg-white px-2 py-0.5 text-xs text-cms-text"
              >
                <option value={0}>Bordes rectos</option>
                <option value={10}>Bordes suaves</option>
                <option value={20}>Bordes redondos</option>
              </select>

              <input
                type="text"
                maxLength={240}
                placeholder="Pie de foto opcional…"
                value={caption}
                onChange={(e) => updateAttributes({ caption: e.target.value })}
                className="min-h-8 min-w-[160px] flex-1 rounded border border-cms-border bg-white px-2 py-0.5 text-xs text-cms-text"
              />
            </div>
          </div>
        )}
          </div>
        </div>
        <img
          src={`/api/admin/media/${encodeURIComponent(imageId)}/file`}
          alt={caption || "Imagen del artículo"}
          style={{
            width: "100%",
            height: heightPx ? `${heightPx}px` : "auto",
            maxHeight: heightPx ? undefined : "460px",
            objectFit: fit,
            borderRadius: `${radius}px`,
          }}
          data-drag-handle=""
          draggable
          onClick={() => setControlsOpen(true)}
          className="block cursor-grab border border-cms-border bg-cms-surface-alt active:cursor-grabbing"
        />

        {/* Tirador derecho para redimensionar */}
        <button
          type="button"
          title="Arrastra para cambiar el ancho"
          aria-label="Arrastrar para cambiar tamaño de la imagen"
          onPointerDown={startResize}
          className="absolute right-1 top-1/2 hidden h-10 w-3 -translate-y-1/2 cursor-ew-resize rounded-full border border-white bg-cms-action/90 shadow group-hover:block"
        />

        {caption && !controlsOpen && (
          <p className="mt-1.5 text-center text-xs text-cms-muted">{caption}</p>
        )}

      </div>
    </NodeViewWrapper>
  );
}

const LibraryImage = Node.create<{ getPickImage?: () => PickImageFn | undefined }>({
  name: "libraryImage",
  group: "block",
  atom: true,
  draggable: true,
  addOptions() {
    return { getPickImage: undefined };
  },
  addAttributes: () => ({
    imageId: { default: null },
    usageId: { default: null },
    widthPct: { default: 100 },
    heightPx: { default: null },
    align: { default: "center" },
    fit: { default: "contain" },
    radius: { default: 10 },
    caption: { default: "" },
  }),
  renderHTML({ node }) {
    return ["img", {
      src: `/api/admin/media/${encodeURIComponent(node.attrs.imageId)}/file`,
      alt: node.attrs.caption || "Imagen de la biblioteca",
      class: "max-h-56 max-w-full rounded-lg border border-cms-border object-contain my-2",
    }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(LibraryImageNodeView);
  },
});

// código nuevo edizon
// Qué hace: renderiza dentro del editor TipTap un video de YouTube incrustado con controles colapsables por defecto.
// Para qué: evitar que las opciones ocupen espacio fijo y mostrar edición de título/posición solo al solicitarlo.
// Pasos: lee videoId y title, superpone una píldora discreta en esquina y despliega controles hasta cerrar con clic fuera o Escape.
// Cómo cambiarla: agrega controles de tamaño si en el futuro deseas variantes de ancho distinto al 100%.
function YoutubeVideoNodeView({ node, updateAttributes, deleteNode, selected, editor, getPos }: NodeViewProps) {
  const [controlsOpen, setControlsOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!controlsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as globalThis.Node)) {
        setControlsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setControlsOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [controlsOpen]);

  const videoId = String(node.attrs.videoId ?? "");
  const title = typeof node.attrs.title === "string" ? node.attrs.title : "";

  return (
    <NodeViewWrapper className="my-4 select-none" contentEditable={false}>
      <div
        ref={boxRef}
        className={`group relative rounded-xl transition ${
          controlsOpen ? "border border-cms-action bg-cms-surface-alt p-2.5 ring-2 ring-cms-action/25" : selected ? "ring-2 ring-[#c99354]/80" : ""
        }`}
      >
        <div
          className={`absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full border border-white/15 bg-[#201915]/90 p-1 text-[11px] text-[#fbf8f3] shadow-lg backdrop-blur-sm transition ${
            selected || controlsOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            aria-expanded={controlsOpen}
            onClick={() => setControlsOpen((prev) => !prev)}
            className="inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 font-semibold transition hover:bg-[#690e13]"
          >
            {controlsOpen ? <X className="h-3 w-3" /> : <SlidersHorizontal className="h-3 w-3 text-[#c99354]" />}
            <span>{controlsOpen ? "Ocultar" : "Editar video"}</span>
          </button>
          {!controlsOpen && (
            <button
              type="button"
              title="Quitar video"
              aria-label="Quitar video"
              onClick={() => deleteNode()}
              className="grid h-7 w-7 place-items-center rounded-full text-red-200 transition hover:bg-red-700 hover:text-white"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0`}
            title={title || "Video de YouTube"}
            className="absolute inset-0 h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        {title && !controlsOpen && (
          <p className="mt-1.5 text-center text-xs text-cms-muted">{title}</p>
        )}
        {controlsOpen && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              type="text"
              maxLength={160}
              value={title}
              placeholder="Título o descripción opcional del video…"
              onChange={(e) => updateAttributes({ title: e.target.value })}
              className="min-h-8 min-w-[180px] flex-1 rounded border border-cms-border bg-white px-2.5 py-1 text-xs text-cms-text"
            />
            <button
              type="button"
              aria-label="Subir video"
              title="Subir antes del bloque anterior"
              onClick={() => moveRootDocBlock(editor, getPos, "up")}
              className="grid h-8 w-8 place-items-center rounded-lg border border-cms-border bg-white text-cms-text hover:border-cms-action"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Bajar video"
              title="Bajar después del siguiente bloque"
              onClick={() => moveRootDocBlock(editor, getPos, "down")}
              className="grid h-8 w-8 place-items-center rounded-lg border border-cms-border bg-white text-cms-text hover:border-cms-action"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Quitar video"
              onClick={() => deleteNode()}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Quitar</span>
            </button>
            <button
              type="button"
              onClick={() => setControlsOpen(false)}
              className="inline-flex min-h-8 items-center rounded-lg bg-[#201915] px-2.5 text-xs font-semibold text-white hover:bg-[#3a2e27]"
            >
              Listo
            </button>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

const YoutubeVideo = Node.create({
  name: "youtubeVideo",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({
    videoId: { default: "" },
    title: { default: "" },
  }),
  renderHTML({ node }) {
    return ["div", { "data-youtube-video": node.attrs.videoId }, node.attrs.title || "Video de YouTube"];
  },
  addNodeView() {
    return ReactNodeViewRenderer(YoutubeVideoNodeView);
  },
});

// código nuevo edizon
const EditorialTextAlign = Extension.create({
  name: "textAlign",
  addGlobalAttributes() {
    return [
      {
        types: ["heading", "paragraph"],
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => element.style.textAlign || null,
            renderHTML: (attributes) =>
              attributes.textAlign ? { style: `text-align: ${attributes.textAlign}` } : {},
          },
        },
      },
    ];
  },
});

const EditorialTextColor = Mark.create({
  name: "textColor",
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => element.style.color || null,
        renderHTML: (attributes) =>
          attributes.color ? { style: `color: ${attributes.color}` } : {},
      },
    };
  },
  parseHTML() {
    return [{ style: "color" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", HTMLAttributes, 0];
  },
});

const EditorialCallout = Node.create({
  name: "callout",
  group: "block",
  content: "(paragraph | bulletList | orderedList)+",
  defining: true,
  addAttributes() {
    return {
      tone: {
        default: "gold",
        parseHTML: (element) => element.getAttribute("data-callout-tone") || "gold",
        renderHTML: (attributes) => ({ "data-callout-tone": attributes.tone || "gold" }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "aside[data-callout-tone]" }];
  },
  renderHTML({ HTMLAttributes }) {
    const tone = String(HTMLAttributes["data-callout-tone"] || "gold");
    return ["aside", { ...HTMLAttributes, class: `cms-tiptap-callout cms-tiptap-callout-${tone}` }, 0];
  },
});

const EDITORIAL_TEXT_COLORS = [
  { hex: null, label: "Color por defecto", swatch: "#1c1917" },
  { hex: "#690e13", label: "Vino Bustos", swatch: "#690e13" },
  { hex: "#8c5e25", label: "Dorado editorial", swatch: "#8c5e25" },
  { hex: "#142947", label: "Azul editorial", swatch: "#142947" },
  { hex: "#57504b", label: "Gris suave", swatch: "#57504b" },
] as const;

const starter = StarterKit.configure({
  // código nuevo edizon
  heading: { levels: [2, 3, 4] }, code: false, codeBlock: false,
  hardBreak: { keepMarks: false },
  link: {
    autolink: false, openOnClick: false, linkOnPaste: false, isAllowedUri: permittedLink,
    HTMLAttributes: { target: null, rel: null, class: null },
  },
});

function paragraphs(text: string): JSONContent {
  return { type: "doc", content: text.split("\n").map((line) =>
    ({ type: "paragraph", ...(line && { content: [{ type: "text", text: line }] }) })) };
}

// código nuevo edizon
export function ArticleRichText({ document, plain, onChange, pickImage, variant = "default" }: {
  document: unknown;
  plain: string;
  pickImage?: (path: string, insert: (mediaId: string) => void, trigger: HTMLButtonElement) => void;
  onChange: (document: JSONContent, plain: string) => void;
  variant?: "default" | "blog";
}) {
  const [link, setLink] = useState<string>();
  const [colorOpen, setColorOpen] = useState(false);
  const [videoPrompt, setVideoPrompt] = useState<{ url: string; title: string }>();
  // código nuevo edizon
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [markdownHelpOpen, setMarkdownHelpOpen] = useState(false);
  const editorRef = useRef<Editor | null>(null);
  const pickImageRef = useRef<PickImageFn | undefined>(pickImage);
  pickImageRef.current = pickImage;
  const editor = useEditor({
    extensions: [
      starter,
      // código nuevo edizon
      EditorialMarkdownShortcuts,
      EditorialTextAlign,
      EditorialTextColor,
      EditorialCallout,
      LibraryImage.configure({ getPickImage: () => pickImageRef.current }),
      YoutubeVideo,
      TableKit.configure({ table: { renderWrapper: true } }),
    ],
    immediatelyRender: false,
    content: document as JSONContent ?? paragraphs(plain),
    editorProps: {
      attributes: {
        role: "textbox", "aria-label": "Cuerpo del texto", "aria-multiline": "true",
        class: variant === "blog" ? "cms-prosemirror cms-prosemirror-blog" : "cms-prosemirror",
      },
      // código nuevo edizon
      handlePaste(_view, event) {
        const plainText = event.clipboardData?.getData("text/plain") ?? "";
        const html = event.clipboardData?.getData("text/html") ?? "";
        if (!plainText.trim() || /<(h[1-6]|ul|ol|li|strong|em|blockquote|table|img)\b/i.test(html)) {
          return false;
        }
        const markdownNodes = parseMarkdownToTipTap(plainText);
        if (!markdownNodes || !editorRef.current) return false;
        event.preventDefault();
        editorRef.current.chain().focus().insertContent(markdownNodes).run();
        return true;
      },
    },
    onUpdate({ editor }) { onChange(editor.getJSON(), editor.getText({ blockSeparator: "\n" })); },
  });
  editorRef.current = editor;
  const selected = useEditorState({
    editor, selector: ({ editor }) => ({
      h2: editor?.isActive("heading", { level: 2 }),
      h3: editor?.isActive("heading", { level: 3 }),
      h4: editor?.isActive("heading", { level: 4 }),
      quote: editor?.isActive("blockquote"),
      callout: editor?.isActive("callout"),
      calloutTone: String(editor?.getAttributes("callout").tone ?? "gold"),
      textAlign: (editor?.isActive("heading")
        ? editor?.getAttributes("heading").textAlign
        : editor?.getAttributes("paragraph").textAlign) as string | null | undefined,
      textColor: editor?.getAttributes("textColor").color as string | undefined,
      bullets: editor?.isActive("bulletList"),
      table: editor?.isActive("table"),
      link: editor?.isActive("link"),
      ordered: editor?.isActive("orderedList"),
      bold: editor?.isActive("bold"),
      italic: editor?.isActive("italic"),
      underline: editor?.isActive("underline"),
      strike: editor?.isActive("strike"),
      canUndo: editor?.can().undo() ?? false,
      canRedo: editor?.can().redo() ?? false,
    }),
  });
  useEffect(() => {
    if (!editor) return;
    const next = document as JSONContent ?? paragraphs(plain);
    if (JSON.stringify(next) !== JSON.stringify(editor.getJSON())) editor.commands.setContent(next, { emitUpdate: false });
  }, [document, plain, editor]);
  if (!editor || !selected) return <p role="status" className="text-sm text-cms-muted">Cargando editor…</p>;

  const markActions = [
    { label: "Negrita", Icon: Bold, active: selected.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Cursiva", Icon: Italic, active: selected.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Subrayado", Icon: Underline, active: selected.underline, run: () => editor.chain().focus().toggleUnderline().run() },
    { label: "Tachado", Icon: Strikethrough, active: selected.strike, run: () => editor.chain().focus().toggleStrike().run() },
  ];

  const alignActions = [
    { value: "left", label: "Alinear a la izquierda", Icon: AlignLeft },
    { value: "center", label: "Centrar texto", Icon: AlignCenter },
    { value: "right", label: "Alinear a la derecha", Icon: AlignRight },
    { value: "justify", label: "Justificar texto", Icon: AlignJustify },
  ] as const;

  const blockActions = [
    { label: "Lista con viñetas", Icon: List, active: selected.bullets, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Lista numerada", Icon: ListOrdered, active: selected.ordered, run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Cita destacada", Icon: Quote, active: selected.quote, run: () => editor.chain().focus().toggleBlockquote().run() },
  ];

  const activeHeadingStyle = selected.h2 ? "h2" : selected.h3 ? "h3" : selected.h4 ? "h4" : "p";

  // Qué hace: aplica alineación al párrafo o encabezado donde está el cursor.
  // Para qué: dar control tipográfico editorial superior al editor clásico sin depender de bloques Canva.
  // Pasos: determina si el bloque activo es heading o paragraph y actualiza textAlign o lo limpia al repetir.
  // Cómo cambiarla: agrega más tipos de nodo si otros bloques soportan textAlign.
  function toggleAlignment(align: "left" | "center" | "right" | "justify") {
    if (!editor) return;
    const nodeType = editor.isActive("heading") ? "heading" : "paragraph";
    const nextAlign = selected?.textAlign === align ? null : align;
    editor.chain().focus().updateAttributes(nodeType, { textAlign: nextAlign }).run();
  }

  // Qué hace: alterna o inserta un recuadro editorial (callout) en la posición del cursor.
  // Para qué: destacar ideas clave, alertas legales o resúmenes de un vistazo dentro del artículo.
  // Pasos: si ya está en callout lo retira, si el bloque puede envolverse usa wrapIn y sino inserta uno nuevo.
  // Cómo cambiarla: cambia el tono por defecto ("gold", "burgundy", "neutral") si deseas otro énfasis inicial.
  function toggleCalloutBox() {
    if (!editor) return;
    if (editor.isActive("callout")) {
      editor.chain().focus().lift("callout").run();
      return;
    }
    if (editor.can().wrapIn("callout", { tone: "gold" })) {
      editor.chain().focus().wrapIn("callout", { tone: "gold" }).run();
      return;
    }
    editor.chain().focus().insertContent({
      type: "callout",
      attrs: { tone: "gold" },
      content: [{ type: "paragraph", content: [{ type: "text", text: "Idea clave:" }] }],
    }).run();
  }

  function applyLink() {
    const href = link?.trim();
    if (!editor || !href || !permittedLink(href)) return;
    if (editor.state.selection.empty && !editor.isActive("link")) {
      editor.chain().focus().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }
    setLink(undefined);
  }

  function insertYoutubeVideo() {
    if (!editor || !videoPrompt) return;
    const videoId = extractYoutubeId(videoPrompt.url);
    if (!videoId) return;
    editor.chain().focus().insertContent([
      { type: "youtubeVideo", attrs: { videoId, title: videoPrompt.title.trim().slice(0, 160) } },
      { type: "paragraph" },
    ]).run();
    setVideoPrompt(undefined);
  }

  const parsedVideoId = videoPrompt ? extractYoutubeId(videoPrompt.url) : null;
  // código nuevo edizon
  const isBlog = variant === "blog";
  const closePopovers = () => {
    setColorOpen(false);
    setLink(undefined);
    setVideoPrompt(undefined);
    setMarkdownHelpOpen(false);
  };
  const btnTone = isBlog
    ? {
        idle: "text-[#fbf8f3]/90 hover:bg-white/12 hover:text-white",
        active: "bg-[#690e13] text-white ring-1 ring-[#c99354]/60",
        softActive: "bg-white/15 text-[#c99354] ring-1 ring-[#c99354]/50",
        sep: "bg-white/15",
        select: "border-white/20 bg-white/10 text-[#fbf8f3] hover:border-[#c99354]",
        option: "bg-[#201915] text-[#fbf8f3]",
      }
    : {
        idle: "text-cms-text hover:bg-cms-surface",
        active: "bg-cms-action text-white",
        softActive: "bg-cms-action/10 text-cms-action ring-1 ring-cms-action/30",
        sep: "bg-cms-border",
        select: "border-cms-border bg-cms-surface text-cms-text hover:border-cms-action",
        option: "bg-white text-cms-text",
      };

  const toolbarButtons = (
    <div
      role="group"
      aria-label="Formato de texto"
      className={
        isBlog
          ? "flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#c99354]/35 bg-[#201915]/95 px-2.5 py-2 text-[#fbf8f3] shadow-[0_14px_34px_rgba(32,25,21,0.34)] backdrop-blur-md"
          : "flex flex-wrap items-center gap-1 rounded-t-lg border border-b-0 border-cms-border-strong bg-cms-surface-alt p-1.5"
      }
    >
      <button
        type="button"
        title="Deshacer"
        aria-label="Deshacer"
        disabled={!selected.canUndo}
        onClick={() => editor.chain().focus().undo().run()}
        className={`grid h-9 w-9 place-items-center rounded-lg text-xs transition disabled:opacity-35 ${btnTone.idle}`}
      >
        <Undo2 className="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Rehacer"
        aria-label="Rehacer"
        disabled={!selected.canRedo}
        onClick={() => editor.chain().focus().redo().run()}
        className={`grid h-9 w-9 place-items-center rounded-lg text-xs transition disabled:opacity-35 ${btnTone.idle}`}
      >
        <Redo2 className="h-4 w-4" />
      </button>

      <span className={`mx-0.5 h-5 w-px ${btnTone.sep}`} />

      <select
        aria-label="Estilo de texto"
        title="Estilo de texto"
        value={activeHeadingStyle}
        onChange={(e) => {
          const val = e.target.value;
          if (val === "h2") editor.chain().focus().setHeading({ level: 2 }).run();
          else if (val === "h3") editor.chain().focus().setHeading({ level: 3 }).run();
          else if (val === "h4") editor.chain().focus().setHeading({ level: 4 }).run();
          else editor.chain().focus().setParagraph().run();
        }}
        className={`h-9 rounded-lg border px-2 text-xs font-semibold transition ${btnTone.select}`}
      >
        <option value="p" className={btnTone.option}>Párrafo</option>
        <option value="h2" className={btnTone.option}>Título 2</option>
        <option value="h3" className={btnTone.option}>Título 3</option>
        <option value="h4" className={btnTone.option}>Título 4</option>
      </select>

      <span className={`mx-0.5 h-5 w-px ${btnTone.sep}`} />

      {markActions.map(({ label, Icon, active, run }) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={!!active}
          onClick={run}
          className={`grid h-9 w-9 place-items-center rounded-lg text-xs transition ${active ? btnTone.active : btnTone.idle}`}
        >
          <Icon className="h-4 w-4" />
        </button>
      ))}

      <button
        type="button"
        title="Color de texto"
        aria-label="Color de texto"
        aria-expanded={colorOpen}
        onClick={() => {
          const next = !colorOpen;
          closePopovers();
          setColorOpen(next);
        }}
        className={`inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold transition ${
          colorOpen || selected.textColor ? btnTone.softActive : btnTone.idle
        }`}
      >
        <Palette className="h-4 w-4" />
        {selected.textColor && (
          <span className="h-2.5 w-2.5 rounded-full border border-white/80" style={{ backgroundColor: selected.textColor }} />
        )}
      </button>

      <button
        type="button"
        title="Limpiar formato"
        aria-label="Limpiar formato"
        onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        className={`grid h-9 w-9 place-items-center rounded-lg text-xs transition ${btnTone.idle}`}
      >
        <RemoveFormatting className="h-4 w-4" />
      </button>

      <span className={`mx-0.5 h-5 w-px ${btnTone.sep}`} />

      {alignActions.map(({ value, label, Icon }) => {
        const isCurrent = selected.textAlign === value;
        return (
          <button
            key={value}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={isCurrent}
            onClick={() => toggleAlignment(value)}
            className={`grid h-9 w-9 place-items-center rounded-lg text-xs transition ${isCurrent ? btnTone.active : btnTone.idle}`}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}

      <span className={`mx-0.5 h-5 w-px ${btnTone.sep}`} />

      {blockActions.map(({ label, Icon, active, run }) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={!!active}
          onClick={run}
          className={`grid h-9 w-9 place-items-center rounded-lg text-xs transition ${active ? btnTone.active : btnTone.idle}`}
        >
          <Icon className="h-4 w-4" />
        </button>
      ))}

      <button
        type="button"
        title="Caja destacada (Punto clave)"
        aria-label="Caja destacada"
        aria-pressed={!!selected.callout}
        onClick={toggleCalloutBox}
        className={`inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium transition ${
          selected.callout ? btnTone.active : btnTone.idle
        }`}
      >
        <Sparkles className="h-4 w-4" />
        <span className="hidden sm:inline">Punto clave</span>
      </button>

      <button
        type="button"
        title="Línea separadora"
        aria-label="Línea separadora"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        className={`grid h-9 w-9 place-items-center rounded-lg text-xs transition ${btnTone.idle}`}
      >
        <Minus className="h-4 w-4" />
      </button>

      <span className={`mx-0.5 h-5 w-px ${btnTone.sep}`} />

      <button
        type="button"
        title="Enlace"
        aria-label="Enlace"
        aria-pressed={!!selected.link}
        onClick={() => {
          closePopovers();
          setLink(String(editor.getAttributes("link").href ?? ""));
        }}
        className={`grid h-9 w-9 place-items-center rounded-lg text-xs transition ${selected.link ? btnTone.active : btnTone.idle}`}
      >
        <Link2 className="h-4 w-4" />
      </button>

      {pickImage && (
        <button
          type="button"
          title="Insertar imagen"
          aria-label="Insertar imagen"
          disabled={!!(selected.table || selected.quote || selected.bullets || selected.ordered)}
          onClick={(event) => {
            closePopovers();
            const usageId = crypto.randomUUID();
            pickImage(`document.media.${usageId}`, (imageId) => {
              editor.chain().focus().insertContent([{ type: "libraryImage", attrs: { imageId, usageId } }, { type: "paragraph" }]).run();
            }, event.currentTarget);
          }}
          className={`inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition disabled:opacity-40 ${btnTone.idle}`}
        >
          <ImagePlus className="h-4 w-4" />
          <span>Imagen</span>
        </button>
      )}

      <button
        type="button"
        title="Insertar video de YouTube"
        aria-label="Insertar video de YouTube"
        disabled={!!(selected.table || selected.quote || selected.bullets || selected.ordered)}
        onClick={() => {
          closePopovers();
          setVideoPrompt({ url: "", title: "" });
        }}
        className={`inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition disabled:opacity-40 ${
          videoPrompt ? btnTone.active : btnTone.idle
        }`}
      >
        <PlaySquare className="h-4 w-4" />
        <span>Video</span>
      </button>

      <button
        type="button"
        title="Insertar tabla"
        aria-label="Insertar tabla"
        disabled={!!(selected.table || selected.quote || selected.bullets || selected.ordered)}
        onClick={() => {
          closePopovers();
          editor.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run();
        }}
        className={`inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition disabled:opacity-40 ${btnTone.idle}`}
      >
        <Table2 className="h-4 w-4" />
        <span className="hidden sm:inline">Tabla</span>
      </button>

      {isBlog && (
        <>
          <span className={`mx-0.5 h-5 w-px ${btnTone.sep}`} />
          <button
            type="button"
            title="Atajos Markdown"
            aria-label="Atajos Markdown"
            aria-expanded={markdownHelpOpen}
            onClick={() => {
              const next = !markdownHelpOpen;
              closePopovers();
              setMarkdownHelpOpen(next);
            }}
            className={`inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold transition ${
              markdownHelpOpen ? btnTone.active : btnTone.idle
            }`}
          >
            <Hash className="h-3.5 w-3.5 text-[#c99354]" />
            <span className="hidden md:inline">Markdown</span>
          </button>
          <button
            type="button"
            title="Ocultar barra de herramientas"
            aria-label="Ocultar barra de herramientas"
            onClick={() => {
              closePopovers();
              setToolbarOpen(false);
            }}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-[#fbf8f3] transition hover:bg-[#690e13]"
          >
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Ocultar</span>
          </button>
        </>
      )}
    </div>
  );

  const popoverClass = isBlog
    ? "mt-2 w-full max-w-[700px] rounded-2xl border border-[#201915]/15 bg-white p-3 text-xs text-cms-text shadow-2xl ring-1 ring-black/10"
    : "border-x border-cms-border-strong bg-cms-surface-alt px-3 py-2 text-xs";

  const toolbarPanels = (
    <>
      {colorOpen && (
        <div role="group" aria-label="Paleta de color de texto" className={`flex flex-wrap items-center gap-2 ${popoverClass}`}>
          <span className="font-semibold text-cms-muted">Color:</span>
          {EDITORIAL_TEXT_COLORS.map((item) => {
            const active = (!item.hex && !selected.textColor) || selected.textColor === item.hex;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (!item.hex) editor.chain().focus().unsetMark("textColor").run();
                  else editor.chain().focus().setMark("textColor", { color: item.hex }).run();
                  setColorOpen(false);
                }}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 font-medium transition ${
                  active ? "border-cms-action bg-white text-cms-action shadow-xs" : "border-cms-border bg-white text-cms-text hover:border-cms-action"
                }`}
              >
                <span className="h-3 w-3 rounded-full border border-black/15" style={{ backgroundColor: item.swatch }} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button type="button" onClick={() => setColorOpen(false)} className="ml-auto text-xs font-semibold text-cms-muted underline">
            Cerrar
          </button>
        </div>
      )}

      {selected.callout && (
        <div role="group" aria-label="Estilo de caja destacada" className={`flex flex-wrap items-center gap-2 ${isBlog ? popoverClass : "border-x border-cms-border-strong bg-[#fbf8f3] px-3 py-2 text-xs"}`}>
          <span className="font-semibold text-[#201915]">Estilo de punto clave:</span>
          {([["gold", "Dorado"], ["burgundy", "Vino Bustos"], ["neutral", "Neutro"]] as const).map(([tone, label]) => (
            <button
              key={tone}
              type="button"
              onClick={() => editor.chain().focus().updateAttributes("callout", { tone }).run()}
              className={`min-h-8 rounded-lg border px-2.5 font-semibold ${
                selected.calloutTone === tone ? "border-cms-action bg-cms-action text-white" : "border-cms-border bg-white text-cms-text"
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => editor.chain().focus().lift("callout").run()}
            className="ml-auto rounded-lg border border-cms-border bg-white px-2.5 py-1 font-semibold text-cms-text hover:border-cms-action"
          >
            Sacar del recuadro
          </button>
        </div>
      )}

      {link !== undefined && (
        <div className={`flex flex-wrap items-end gap-2 ${popoverClass}`}>
          <label className="grid min-w-0 flex-1 gap-1 text-xs font-medium text-cms-text">
            Destino del enlace
            <input className="cms-input" placeholder="/contacto o https://..." value={link} maxLength={1800}
              onChange={(event) => setLink(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } }} />
          </label>
          <button type="button" className="cms-btn-primary text-xs" disabled={!permittedLink(link.trim())}
            onClick={applyLink}>Aplicar</button>
          {selected.link && <button type="button" className="cms-btn-secondary text-xs" onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            setLink(undefined);
          }}>Quitar</button>}
          <button type="button" className="cms-btn-secondary text-xs" onClick={() => setLink(undefined)}>Cancelar</button>
        </div>
      )}

      {videoPrompt !== undefined && (
        <div className={`flex flex-wrap items-end gap-2 ${popoverClass}`}>
          <label className="grid min-w-[210px] flex-1 gap-1 text-xs font-medium text-cms-text">
            Enlace de YouTube
            <input
              className="cms-input"
              placeholder="https://www.youtube.com/watch?v=... o https://youtu.be/..."
              value={videoPrompt.url}
              maxLength={300}
              onChange={(event) => setVideoPrompt((prev) => prev ? { ...prev, url: event.target.value } : prev)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); insertYoutubeVideo(); } }}
            />
          </label>
          <label className="grid min-w-[160px] flex-1 gap-1 text-xs font-medium text-cms-text">
            Título opcional
            <input
              className="cms-input"
              placeholder="Pie o descripción breve…"
              value={videoPrompt.title}
              maxLength={160}
              onChange={(event) => setVideoPrompt((prev) => prev ? { ...prev, title: event.target.value } : prev)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); insertYoutubeVideo(); } }}
            />
          </label>
          <button
            type="button"
            className="cms-btn-primary text-xs"
            disabled={!parsedVideoId}
            onClick={insertYoutubeVideo}
          >
            Insertar video
          </button>
          <button type="button" className="cms-btn-secondary text-xs" onClick={() => setVideoPrompt(undefined)}>Cancelar</button>
        </div>
      )}

      {selected.table && (
        <div role="group" aria-label="Edición de tabla" className={`flex flex-wrap gap-1.5 ${popoverClass}`}>
          <button type="button" className="cms-btn-secondary min-h-8 px-2 text-xs" onClick={() => editor.chain().focus().addRowAfter().run()}>+ Fila</button>
          <button type="button" className="cms-btn-secondary min-h-8 px-2 text-xs" onClick={() => editor.chain().focus().deleteRow().run()}>- Fila</button>
          <button type="button" className="cms-btn-secondary min-h-8 px-2 text-xs" onClick={() => editor.chain().focus().addColumnAfter().run()}>+ Columna</button>
          <button type="button" className="cms-btn-secondary min-h-8 px-2 text-xs" onClick={() => editor.chain().focus().deleteColumn().run()}>- Columna</button>
          <button type="button" className="cms-btn-secondary min-h-8 px-2 text-xs text-cms-error" onClick={() => editor.chain().focus().deleteTable().run()}>Quitar tabla</button>
        </div>
      )}

      {markdownHelpOpen && (
        <div role="dialog" aria-label="Atajos Markdown" className={popoverClass}>
          <div className="mb-2 flex items-center justify-between border-b border-cms-border pb-1.5">
            <span className="font-bold text-[#201915]">Atajos rápidos en Markdown (al escribir o pegar texto)</span>
            <button type="button" onClick={() => setMarkdownHelpOpen(false)} className="font-semibold text-cms-action underline">
              Cerrar
            </button>
          </div>
          <div className="grid gap-1.5 text-[11px] sm:grid-cols-2">
            <div><code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono"># texto</code> o <code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">## texto</code> — Título 2</div>
            <div><code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">### texto</code> — Título 3</div>
            <div><code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">**texto**</code> — Negrita · <code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">*texto*</code> — Cursiva</div>
            <div><code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">~~texto~~</code> — Tachado · <code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">[texto](url)</code> — Enlace</div>
            <div><code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">- texto</code> — Viñetas · <code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">1. texto</code> — Numerada</div>
            <div><code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">&gt; texto</code> — Cita · <code className="rounded bg-cms-surface-alt px-1.5 py-0.5 font-mono">---</code> — Separador</div>
          </div>
        </div>
      )}
    </>
  );

  if (isBlog) {
    return (
      <div className="grid min-w-0">
        {/* código nuevo edizon: isla flotante arriba del lienzo con paneles desplegables hacia abajo */}
        <div className={`pointer-events-none sticky top-16 z-30 h-0 -translate-y-14 flex flex-col ${toolbarOpen ? "items-center" : "items-end"}`}>
          <div className={`pointer-events-auto flex w-full max-w-full shrink-0 flex-col ${toolbarOpen ? "items-center" : "items-end"}`}>
            {toolbarOpen ? (
              <>
                {toolbarButtons}
                {toolbarPanels}
              </>
            ) : (
              <button
                type="button"
                aria-label="Mostrar barra de herramientas"
                onClick={() => setToolbarOpen(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#c99354]/45 bg-[#201915]/95 px-4 py-2 text-xs font-semibold text-[#fbf8f3] shadow-xl backdrop-blur-md transition hover:bg-[#690e13]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#c99354]" />
                <span>Herramientas</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <EditorContent editor={editor} />
      </div>
    );
  }

  return (
    <div className="grid min-w-0">
      {toolbarButtons}
      {toolbarPanels}
      <EditorContent editor={editor} />
    </div>
  );
}
