// código nuevo edizon
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Image as ImageIcon, Search, Upload } from "lucide-react";
import { Feedback } from "../feedback/feedback";
import { Field } from "../forms/field";
import { MediaUpload } from "./media-upload";

export type ImageSelection = {
  mediaId: string;
  mode: "inherit" | "text" | "decorative";
  alt?: string;
};

type Choice = { id: string; name: string; alt: string | null };

export function ImagePicker({ onSave }: { onSave: (selection: ImageSelection) => Promise<void> }) {
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [filters, setFilters] = useState({ search: "", page: 1 });
  const [results, setResults] = useState<{ items: Choice[]; page: number; total: number; pageSize: number }>();
  const [listState, setListState] = useState<"loading" | "error">("loading");
  const [selected, setSelected] = useState<Choice>();
  const [mode, setMode] = useState<ImageSelection["mode"]>("inherit");
  const [saveState, setSaveState] = useState<"saving" | "error">();
  // código nuevo edizon
  const [altOpen, setAltOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ q: filters.search, page: String(filters.page), type: "image" });

    fetch(`/api/admin/media?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudieron consultar las imágenes");
        setResults(await response.json());
      })
      .catch(() => {
        if (!controller.signal.aborted) setListState("error");
      });
    return () => controller.abort();
  }, [filters]);

  function load(search: string, page = 1) {
    setListState("loading");
    setResults(undefined);
    setFilters({ search, page });
  }

  // código nuevo edizon
  // Qué hace: quita la imagen elegida actualmente y cierra los ajustes de texto alternativo.
  // Para qué: permitir deseleccionar la imagen volviendo a hacer clic sobre ella.
  // Pasos: limpia selected, oculta altOpen y restablece saveState.
  // Cómo cambiarla: agrega aquí otros reinicios si añades nuevos controles por imagen en la barra.
  function clearSelection() {
    setSelected(undefined);
    setAltOpen(false);
    setSaveState(undefined);
  }

  // código nuevo edizon
  // Qué hace: confirma y guarda la imagen elegida por el usuario evitando duplicar lógica entre clic en botón y doble clic.
  // Para qué: permitir elegir y guardar la portada o imagen del artículo sin desplazarse hasta el final del modal.
  // Pasos: valida que no esté guardando, cambia el estado a saving, ejecuta onSave y maneja posibles errores.
  // Cómo cambiarla: agrega validaciones previas si más adelante exiges descripción alternativa obligatoria.
  async function confirmSelection(item: Choice, alt = "") {
    if (saveState === "saving") return;
    setSaveState("saving");
    try {
      await onSave({ mediaId: item.id, mode, ...(mode === "text" && { alt }) });
      setSaveState(undefined);
    } catch {
      setSaveState("error");
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const alt = String(new FormData(event.currentTarget).get("alt") ?? "").trim();
    await confirmSelection(selected, alt);
  }

  return (
    <div className="grid gap-4">
      <div className="flex gap-1 rounded-lg bg-cms-surface-alt p-1 ring-1 ring-cms-border" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "library"}
          onClick={() => setTab("library")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition ${
            tab === "library" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span>Biblioteca</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "upload"}
          onClick={() => setTab("upload")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition ${
            tab === "upload" ? "bg-cms-surface text-cms-action shadow-xs" : "text-cms-muted hover:text-cms-text"
          }`}
        >
          <Upload className="h-4 w-4" />
          <span>Subir imagen nueva</span>
        </button>
      </div>

      {tab === "upload" ? (
        <MediaUpload
          imagesOnly
          onUploaded={(uploaded) => {
            setSelected({ id: uploaded.id, name: uploaded.name, alt: null });
            setTab("library");
            load("", 1);
          }}
        />
      ) : (
        <>
          <form method="get" className="flex items-end gap-2" onSubmit={(event) => {
            event.preventDefault();
            load(String(new FormData(event.currentTarget).get("q") ?? "").trim());
          }}>
            <div className="min-w-0 flex-1">
              <Field id="picker-search" name="q" label="Buscar imagen" placeholder="Ej. retrato, firma, marca…" type="search" maxLength={100} />
            </div>
            <button type="submit" className="cms-btn-secondary shrink-0">
              <Search className="h-4 w-4" />
              <span>Buscar</span>
            </button>
          </form>

          {!results ? <Feedback state={listState} onRetry={() => load(filters.search, filters.page)} /> : results.items.length === 0 ? (
            <Feedback state="empty" message="No se encontraron imágenes con ese nombre." />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {results.items.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        if (isSelected) clearSelection();
                        else {
                          setSaveState(undefined);
                          setSelected(item);
                        }
                      }}
                      className={`group relative flex w-full flex-col overflow-hidden rounded-lg border text-left transition ${
                        isSelected
                          ? "border-cms-action ring-2 ring-cms-action/30"
                          : "border-cms-border hover:border-cms-action/60"
                      }`}
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-cms-surface-alt">
                        <img
                          src={`/api/admin/media/${encodeURIComponent(item.id)}/file`}
                          alt={item.alt ?? item.name}
                          /* código nuevo edizon */
                          className="h-full w-full object-contain p-1.5 transition duration-200 group-hover:scale-105"
                          loading="lazy"
                        />
                        {isSelected && (
                          <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-cms-action text-white shadow">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                      <span className="truncate bg-cms-surface px-2.5 py-2 text-xs font-medium text-cms-text">
                        {item.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {results && results.total > results.pageSize && (
            <nav className="flex items-center justify-between text-sm" aria-label="Páginas del selector">
              <button className="cms-btn-secondary" type="button" disabled={results.page <= 1}
                onClick={() => load(filters.search, results.page - 1)}>Anterior</button>
              <span className="text-xs text-cms-muted">Página {results.page} de {Math.ceil(results.total / results.pageSize)}</span>
              <button className="cms-btn-secondary" type="button" disabled={results.page >= Math.ceil(results.total / results.pageSize)}
                onClick={() => load(filters.search, results.page + 1)}>Siguiente</button>
            </nav>
          )}
        </>
      )}

      {/* código nuevo edizon: barra fija inferior para confirmar la imagen sin hacer scroll */}
      {selected && (
        <form
          method="post"
          onSubmit={save}
          className="sticky bottom-0 z-10 -mx-5 -mb-5 grid gap-3 border-t border-cms-border-strong bg-cms-surface/95 px-5 py-3.5 shadow-[0_-10px_28px_rgba(32,25,21,0.14)] backdrop-blur-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <img
                src={`/api/admin/media/${encodeURIComponent(selected.id)}/file`}
                alt=""
                /* código nuevo edizon */
                className="h-11 w-11 shrink-0 rounded-md border border-cms-border bg-white object-contain p-0.5"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-cms-text">{selected.name}</p>
                <p className="text-xs text-cms-muted">Imagen lista para usar</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-expanded={altOpen || mode === "text"}
                onClick={() => setAltOpen((v) => !v)}
                className="cms-btn-secondary min-h-9 px-3 text-xs"
              >
                <span>Texto alternativo</span>
              </button>
              <button className="cms-btn-primary min-h-10 px-4 text-xs sm:text-sm" disabled={saveState === "saving"}>
                <Check className="h-4 w-4" />
                <span>{saveState === "saving" ? "Aplicando…" : "Usar esta imagen"}</span>
              </button>
            </div>
          </div>

          {(altOpen || mode === "text") && (
            <div className="grid gap-2 border-t border-cms-border pt-2.5">
              <label className="grid gap-1 text-xs font-medium text-cms-text">
                Texto alternativo (accesibilidad)
                <select className="cms-input" value={mode}
                  onChange={(event) => setMode(event.target.value as ImageSelection["mode"])}>
                  <option value="inherit">Usar descripción predeterminada</option>
                  <option value="text">Escribir descripción específica aquí</option>
                  <option value="decorative">Marcar como imagen decorativa</option>
                </select>
              </label>
              {mode === "inherit" && <p className="text-xs text-cms-muted">{selected.alt ?? "Sin descripción predeterminada."}</p>}
              {mode === "text" && <Field id="image-contextual-alt" name="alt" label="Descripción para esta ubicación" maxLength={250} required />}
            </div>
          )}

          <Feedback state={saveState} message={saveState === "error" ? "No se pudo guardar el uso de la imagen." : undefined} />
        </form>
      )}
    </div>
  );
}
