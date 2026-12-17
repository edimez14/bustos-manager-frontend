/*
Por qué te di este código: construye la barra inferior estilo Canva sin elementos sobrantes (con Notas para diseñador/editor, tira horizontal de secciones renombrables con botón +, Zoom con deslizador y Ayuda directa).
Qué lógica usé: sincroniza el arreglo ordenado de bloques de la página o artículo con miniaturas compactas en una fila desplazable, permitiendo doble clic para renombrar cada sección, acciones rápidas de duplicar/ocultar/borrar y un popover de notas y modal de soporte.
Por qué este enfoque: permite moverse entre secciones igual que en las diapositivas inferiores de Canva y reduce por completo la saturación de pantallas o formularios largos.
Qué hace paso a paso: muestra el botón Notas a la izquierda, la cinta de secciones y botón + en el centro, y el control de Zoom + Vista aislada/completa + Ayuda a la derecha.
*/
"use client";

// código nuevo edizon
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  LayoutGrid,
  Maximize2,
  Plus,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { friendlySectionTitle, type StudioBlock } from "./section-builder-types";

// Qué hace: renderiza la barra inferior completa del estudio Canva para navegar secciones, dejar notas, hacer zoom y pedir ayuda.
// Para qué: replicar exactamente los controles útiles de la barra inferior mostrados por el cliente sin temporizador ni presentación.
// Pasos: gestiona el popover de Notas, el renombrado inline de secciones al doble clic y el diálogo de soporte técnico.
// Cómo cambiarla: agrega acciones de orden o vista rápida dentro de cada tarjeta de sección en la cinta.
export function CanvaBottomFilmstripBar({
  blocks,
  selectedBlockId,
  schemaLabels,
  isHome = false,
  documentNotes,
  sectionNotes,
  zoomPct,
  isolatedView,
  canWrite,
  onSelectBlock,
  onRenameSection,
  onSaveDocumentNotes,
  onSaveSectionNotes,
  onDuplicateBlock,
  onToggleBlockVisibility,
  onMoveBlock,
  onRemoveBlock,
  onAddSection,
  onZoomChange,
  onToggleIsolatedView,
}: {
  blocks: StudioBlock[];
  selectedBlockId: string;
  schemaLabels?: Record<string, string>;
  isHome?: boolean;
  documentNotes: string;
  sectionNotes: string;
  zoomPct: number;
  isolatedView: boolean;
  canWrite: boolean;
  onSelectBlock: (blockId: string) => void;
  onRenameSection: (blockId: string, name: string) => void;
  onSaveDocumentNotes: (notes: string) => Promise<void>;
  onSaveSectionNotes: (notes: string) => void;
  onDuplicateBlock: (blockId: string) => void;
  onToggleBlockVisibility: (blockId: string) => void;
  // código nuevo edizon
  onMoveBlock?: (blockId: string, direction: "up" | "down") => void;
  onRemoveBlock: (blockId: string) => void;
  onAddSection: () => void;
  onZoomChange: (zoom: number) => void;
  onToggleIsolatedView: () => void;
}) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [docNoteDraft, setDocNoteDraft] = useState(documentNotes);
  const [savingNotes, setSavingNotes] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpProblem, setHelpProblem] = useState("");
  const [helpSent, setHelpSent] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  // código nuevo edizon
  const notesBtnRef = useRef<HTMLButtonElement>(null);
  const helpBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!notesOpen && !helpOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (notesOpen) {
        setNotesOpen(false);
        notesBtnRef.current?.focus();
      }
      if (helpOpen) {
        setHelpOpen(false);
        helpBtnRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [notesOpen, helpOpen]);

  const hasAnyNotes = Boolean(documentNotes.trim() || sectionNotes.trim());

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-cms-border bg-cms-surface px-3 py-2">
      {/* Izquierda: Notas */}
      <div className="relative flex items-center gap-1.5">
        <button
          ref={notesBtnRef}
          type="button"
          onClick={() => {
            setDocNoteDraft(documentNotes);
            setNotesOpen((v) => !v);
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
            hasAnyNotes
              ? "border-cms-action/40 bg-cms-action/10 text-cms-action"
              : "border-cms-border bg-cms-surface-alt text-cms-text hover:border-cms-action"
          }`}
        >
          <StickyNote className="h-3.5 w-3.5" />
          <span>Notas</span>
        </button>

        {notesOpen && (
          <div
            className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-sm rounded-xl border border-cms-border-strong bg-cms-surface p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-full sm:left-0 sm:mb-2 sm:w-80"
            role="dialog"
            aria-label="Notas para diseño y edición"
          >
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-cms-text">Notas del equipo / diseñador</h3>
              <button
                type="button"
                aria-label="Cerrar notas"
                onClick={() => { setNotesOpen(false); notesBtnRef.current?.focus(); }}
                className="rounded p-1 text-cms-muted hover:bg-cms-surface-alt"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-2.5 text-xs">
              <label className="grid gap-1">
                <span className="font-semibold text-cms-muted">Nota de esta sección</span>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={sectionNotes}
                  onChange={(e) => onSaveSectionNotes(e.target.value)}
                  placeholder="Ej. Cambiar fondo o ajustar orden de tarjetas..."
                  className="w-full rounded-lg border border-cms-border bg-cms-surface-alt p-2 text-xs text-cms-text"
                />
              </label>
              <label className="grid gap-1">
                <span className="font-semibold text-cms-muted">Notas generales de la página o artículo</span>
                <textarea
                  rows={3}
                  disabled={!canWrite}
                  value={docNoteDraft}
                  onChange={(e) => setDocNoteDraft(e.target.value)}
                  placeholder="Indicaciones generales para quien edita o revisa..."
                  className="w-full rounded-lg border border-cms-border bg-cms-surface-alt p-2 text-xs text-cms-text"
                />
              </label>
              <button
                type="button"
                disabled={!canWrite || savingNotes}
                onClick={async () => {
                  setSavingNotes(true);
                  await onSaveDocumentNotes(docNoteDraft);
                  setSavingNotes(false);
                  setNotesOpen(false);
                }}
                className="rounded-lg bg-cms-action py-1.5 text-xs font-semibold text-white disabled:opacity-45"
              >
                {savingNotes ? "Guardando..." : "Guardar notas"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Centro: Tira horizontal de secciones estilo Canva */}
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-1 py-0.5">
        {blocks.map((block, index) => {
          const isSelected = block.id === selectedBlockId;
          const isFirst = index === 0;
          const title = block.sectionName?.trim() || friendlySectionTitle(block, schemaLabels?.[block.type], isHome);
          const isHidden = block.visible === false;
          const bgPreview = block.style?.background || (isFirst ? "#690e13" : "#fbf8f3");
          const fgPreview = block.style?.textColor || (isFirst ? "#ffffff" : "#201915");

          return (
            <div
              key={block.id}
              className={`group relative flex w-36 shrink-0 flex-col rounded-lg border p-1.5 transition ${
                isSelected
                  ? "border-cms-action bg-cms-action/10 ring-2 ring-cms-action/30"
                  : "border-cms-border bg-cms-surface-alt hover:border-cms-action/60"
              } ${isHidden ? "opacity-55" : ""}`}
            >
              <button
                type="button"
                onClick={() => onSelectBlock(block.id)}
                onDoubleClick={() => {
                  setRenamingId(block.id);
                  setRenameText(title);
                }}
                className="flex h-10 w-full flex-col justify-between rounded px-2 py-1 text-left"
                style={{ backgroundColor: bgPreview, color: fgPreview }}
                title="Clic para ir a esta sección · Doble clic en el nombre para renombrar"
              >
                <span className="text-[10px] font-bold opacity-80">{String(index + 1).padStart(2, "0")}</span>{" "}
                <span className="truncate text-[10px] font-semibold leading-tight">{title}</span>
              </button>

              {renamingId === block.id ? (
                <input
                  type="text"
                  autoFocus
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                  onBlur={() => {
                    if (renameText.trim()) onRenameSection(block.id, renameText.trim());
                    setRenamingId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (renameText.trim()) onRenameSection(block.id, renameText.trim());
                      setRenamingId(null);
                    }
                    if (e.key === "Escape") setRenamingId(null);
                  }}
                  className="mt-1 w-full rounded border border-cms-action bg-cms-surface px-1.5 py-0.5 text-[11px] font-semibold"
                />
              ) : (
                <div className="mt-1 flex items-center justify-between gap-1 px-0.5">
                  <span
                    onDoubleClick={() => {
                      setRenamingId(block.id);
                      setRenameText(title);
                    }}
                    className="truncate text-[11px] font-semibold text-cms-text"
                  >
                    {index + 1} - {title}
                  </span>
                  {!isFirst && (
                    <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex group-focus-within:flex">
                      {onMoveBlock && index > 1 && (
                        <button type="button" aria-label={`Subir sección ${title}`} title="Subir sección" onClick={() => onMoveBlock(block.id, "up")} className="rounded p-0.5 text-cms-muted hover:text-cms-text">
                          <ArrowUp className="h-3 w-3" />
                        </button>
                      )}
                      {onMoveBlock && index < blocks.length - 1 && (
                        <button type="button" aria-label={`Bajar sección ${title}`} title="Bajar sección" onClick={() => onMoveBlock(block.id, "down")} className="rounded p-0.5 text-cms-muted hover:text-cms-text">
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      )}
                      <button type="button" aria-label={isHidden ? "Mostrar sección" : "Ocultar sección"} title={isHidden ? "Mostrar" : "Ocultar"} onClick={() => onToggleBlockVisibility(block.id)} className="rounded p-0.5 text-cms-muted hover:text-cms-text">
                        {isHidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      </button>
                      <button type="button" aria-label="Duplicar sección" title="Duplicar sección" onClick={() => onDuplicateBlock(block.id)} className="rounded p-0.5 text-cms-muted hover:text-cms-text">
                        <Copy className="h-3 w-3" />
                      </button>
                      <button type="button" aria-label="Eliminar sección" title="Eliminar sección" onClick={() => onRemoveBlock(block.id)} className="rounded p-0.5 text-red-700 hover:bg-red-50">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {canWrite && (
          <button
            type="button"
            onClick={onAddSection}
            className="flex h-[68px] w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-cms-border-strong bg-cms-surface-alt text-[11px] font-bold text-cms-action hover:border-cms-action"
            title="Agregar nueva sección"
          >
            <Plus className="h-4 w-4" />
            <span>Sección</span>
          </button>
        )}
      </div>

      {/* Derecha: Zoom + Vista (Solo sección / Página completa) + Obtener ayuda */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface-alt px-2 py-1">
          <input
            type="range"
            aria-label="Zoom del lienzo"
            min={35}
            max={125}
            value={zoomPct}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="w-20 accent-cms-action"
          />
          <button
            type="button"
            onClick={() => onZoomChange(zoomPct === 100 ? 75 : 100)}
            className="w-10 text-center text-xs font-bold tabular-nums text-cms-text"
            title="Clic para alternar zoom 100% / 75%"
          >
            {zoomPct}%
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleIsolatedView}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
            isolatedView ? "border-cms-action bg-cms-action/10 text-cms-action" : "border-cms-border bg-cms-surface-alt text-cms-text"
          }`}
          title="Alternar entre editar solo esta sección o ver toda la página completa"
        >
          {isolatedView ? <Maximize2 className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />}
          <span className="hidden md:inline">{isolatedView ? "Solo sección" : "Página completa"}</span>
        </button>

        <button
          ref={helpBtnRef}
          type="button"
          onClick={() => { setHelpSent(false); setHelpOpen(true); }}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-cms-border bg-cms-surface-alt text-cms-text hover:border-cms-action hover:text-cms-action"
          aria-label="Obtener ayuda o reportar fallo"
          title="Obtener ayuda"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>

      {/* Modal simple de Obtener ayuda / Reportar problema */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Soporte del editor">
          <div className="w-full max-w-md rounded-2xl border border-cms-border bg-cms-surface p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-cms-text">Obtener ayuda directa</h3>
              <button
                type="button"
                aria-label="Cerrar ayuda"
                onClick={() => { setHelpOpen(false); helpBtnRef.current?.focus(); }}
                className="rounded p-1 text-cms-muted hover:bg-cms-surface-alt"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs leading-relaxed text-cms-muted">
              ¿Algo está fallando o necesitas un cambio especial en una sección? Describe brevemente lo que ocurre para enviárnoslo directo.
            </p>
            {helpSent ? (
              <div className="grid gap-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                <p className="font-semibold">Mensaje preparado para soporte.</p>
                <a
                  href={`mailto:soporte@bustosabogados.com?subject=${encodeURIComponent("Reporte desde editor Bustos CMS")}&body=${encodeURIComponent(helpProblem)}`}
                  className="inline-flex justify-center rounded-lg bg-cms-action px-3 py-2 font-semibold text-white"
                >
                  Abrir correo ahora
                </a>
              </div>
            ) : (
              <div className="grid gap-3">
                <textarea
                  rows={4}
                  value={helpProblem}
                  onChange={(e) => setHelpProblem(e.target.value)}
                  placeholder="Cuéntanos en qué sección o elemento ocurrió el inconveniente..."
                  className="w-full rounded-xl border border-cms-border bg-cms-surface-alt p-2.5 text-xs text-cms-text"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setHelpOpen(false)} className="rounded-lg border border-cms-border px-3 py-1.5 text-xs font-semibold">Cancelar</button>
                  <button
                    type="button"
                    disabled={!helpProblem.trim()}
                    onClick={() => setHelpSent(true)}
                    className="rounded-lg bg-cms-action px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-45"
                  >
                    Enviar reporte
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
