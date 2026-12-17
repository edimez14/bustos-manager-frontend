/*
Por qué te di este código: centraliza un historial profundo de deshacer y rehacer (hasta 100 pasos) junto con los atajos de teclado estilo Canva (Ctrl+Z, Ctrl+Y, copiar, pegar, duplicar y eliminar).
Qué lógica usé: mantiene dos pilas inmutables de instantáneas completas de la sección activa y agrupa cambios consecutivos rápidos (debounced push) para que cada Ctrl+Z deshaga una edición lógica coherente.
Por qué este enfoque: supera el límite corto anterior (15 pasos) sin sobrecargar la memoria ni perder cambios al arrastrar deslizadores o escribir texto rápido.
Qué hace paso a paso: expone pushSnapshot, undo, redo, resetHistory y registra listeners globales seguros que respetan inputs y textos en edición directa.
*/
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BlockElement, BlockStyle, NativeBoxOverride, NativeImageOverride, TextSlotStyle } from "./section-builder-types";

export type SectionSnapshot = {
  blockId: string;
  sectionName?: string;
  notes?: string;
  locked?: boolean;
  variant: string;
  data: Record<string, unknown>;
  style?: BlockStyle;
  edits: Record<string, string>;
  elements: BlockElement[];
  textStyles: Record<string, TextSlotStyle>;
  iconOverrides: Record<string, string>;
  imageOverrides: Record<string, NativeImageOverride>;
  boxOverrides: Record<string, NativeBoxOverride>;
};

const MAX_HISTORY_STEPS = 100;

// Qué hace: clona de forma segura una instantánea completa de sección para aislarla de mutaciones futuras.
// Para qué: garantizar que deshacer y rehacer restauren exactamente el estado guardado en cada paso.
// Pasos: serializa mediante structuredClone y devuelve una copia independiente.
// Cómo cambiarla: agrega aquí nuevos campos de la sección si amplías SectionSnapshot.
function cloneSnapshot(snap: SectionSnapshot): SectionSnapshot {
  return structuredClone(snap);
}

// Qué hace: provee historial Undo/Redo de hasta 100 pasos y atajos de teclado globales estilo Canva.
// Para qué: que Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+V, Ctrl+D y Supr funcionen de forma confiable en todo el estudio.
// Pasos: administra undoStack/redoStack, permite registrar pasos con o sin agrupación temporal y enlaza los eventos keydown.
// Cómo cambiarla: ajusta MAX_HISTORY_STEPS o las teclas de atajo en el manejador onKeyDown.
export function useCanvaEditorHistory({
  onRestore,
  onCopy,
  onPaste,
  onDuplicate,
  onDeleteSelected,
  onOpenLink,
  onEscape,
}: {
  onRestore: (snapshot: SectionSnapshot) => void;
  onCopy?: () => void;
  onPaste?: () => void;
  onDuplicate?: () => void;
  onDeleteSelected?: () => void;
  onOpenLink?: () => void;
  onEscape?: () => void;
}) {
  const [undoStack, setUndoStack] = useState<SectionSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<SectionSnapshot[]>([]);
  // código nuevo edizon: espejos por referencia para evitar cierres obsoletos al presionar Ctrl+Z/Y varias veces seguidas
  const undoRef = useRef<SectionSnapshot[]>([]);
  const redoRef = useRef<SectionSnapshot[]>([]);
  const lastMergeAtRef = useRef<number>(0);

  const pushSnapshot = useCallback((snapshot: SectionSnapshot, mergeWindowMs = 0) => {
    const now = Date.now();
    const prev = undoRef.current;
    if (mergeWindowMs > 0 && prev.length > 0 && now - lastMergeAtRef.current < mergeWindowMs) {
      lastMergeAtRef.current = now;
      return;
    }
    lastMergeAtRef.current = now;
    const copy = cloneSnapshot(snapshot);
    const nextUndo = [...prev.slice(-(MAX_HISTORY_STEPS - 1)), copy];
    undoRef.current = nextUndo;
    redoRef.current = [];
    setUndoStack(nextUndo);
    setRedoStack([]);
  }, []);

  const resetHistory = useCallback(() => {
    undoRef.current = [];
    redoRef.current = [];
    setUndoStack([]);
    setRedoStack([]);
    lastMergeAtRef.current = 0;
  }, []);

  const undo = useCallback((currentSnapshot: SectionSnapshot | null) => {
    const curUndo = undoRef.current;
    if (!currentSnapshot || curUndo.length === 0) return;
    const previous = curUndo[curUndo.length - 1];
    const nextUndo = curUndo.slice(0, -1);
    const nextRedo = [...redoRef.current.slice(-(MAX_HISTORY_STEPS - 1)), cloneSnapshot(currentSnapshot)];
    undoRef.current = nextUndo;
    redoRef.current = nextRedo;
    setUndoStack(nextUndo);
    setRedoStack(nextRedo);
    onRestore(cloneSnapshot(previous));
  }, [onRestore]);

  const redo = useCallback((currentSnapshot: SectionSnapshot | null) => {
    const curRedo = redoRef.current;
    if (!currentSnapshot || curRedo.length === 0) return;
    const next = curRedo[curRedo.length - 1];
    const nextRedo = curRedo.slice(0, -1);
    const nextUndo = [...undoRef.current.slice(-(MAX_HISTORY_STEPS - 1)), cloneSnapshot(currentSnapshot)];
    undoRef.current = nextUndo;
    redoRef.current = nextRedo;
    setUndoStack(nextUndo);
    setRedoStack(nextRedo);
    onRestore(cloneSnapshot(next));
  }, [onRestore]);

  return {
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undoCount: undoStack.length,
    redoCount: redoStack.length,
    pushSnapshot,
    resetHistory,
    undo,
    redo,
    bindKeyboardShortcuts: useCallback((getCurrent: () => SectionSnapshot | null) => {
      function onKeyDown(event: KeyboardEvent) {
        const target = event.target as HTMLElement | null;
        const isTyping = target && (
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable
        );

        const mod = event.ctrlKey || event.metaKey;
        if (mod && event.key.toLowerCase() === "z" && !event.shiftKey) {
          if (isTyping) return;
          event.preventDefault();
          undo(getCurrent());
          return;
        }
        if ((mod && event.key.toLowerCase() === "y") || (mod && event.shiftKey && event.key.toLowerCase() === "z")) {
          if (isTyping) return;
          event.preventDefault();
          redo(getCurrent());
          return;
        }
        if (mod && event.key.toLowerCase() === "c" && !isTyping) {
          onCopy?.();
          return;
        }
        if (mod && event.key.toLowerCase() === "v" && !isTyping) {
          onPaste?.();
          return;
        }
        if (mod && event.key.toLowerCase() === "d" && !isTyping) {
          event.preventDefault();
          onDuplicate?.();
          return;
        }
        if (mod && event.key.toLowerCase() === "k") {
          event.preventDefault();
          onOpenLink?.();
          return;
        }
        if ((event.key === "Delete" || event.key === "Backspace") && !isTyping) {
          onDeleteSelected?.();
          return;
        }
        if (event.key === "Escape" && !isTyping) {
          onEscape?.();
        }
      }
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [undo, redo, onCopy, onPaste, onDuplicate, onDeleteSelected, onOpenLink, onEscape]),
  };
}

// Re-export helper for external consumers using keyboard effect hook
export function useGlobalCanvaShortcuts(
  bindKeyboardShortcuts: (getCurrent: () => SectionSnapshot | null) => () => void,
  getCurrent: () => SectionSnapshot | null,
) {
  useEffect(() => bindKeyboardShortcuts(getCurrent), [bindKeyboardShortcuts, getCurrent]);
}
