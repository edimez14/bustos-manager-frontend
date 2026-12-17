"use client";

import { useEffect, useRef, useState } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { EditorialDocument, type PreviewDocument } from "./editorial-document";

type Grant = { token: string; revisionId: string; expiresAt: string };

export function DraftPreview({ draftId, revisions = [], renderer, revisionId }: { draftId: string; renderer?: string; revisionId?: string; revisions?: { id: string; sequence: number; published: boolean }[] }) {
  const [choice, setRevision] = useState("");
  const revision = revisionId ?? choice;
  const [state, setState] = useState<"loading" | "error">();
  const [message, setMessage] = useState<string>();
  const [document, setDocument] = useState<PreviewDocument>();
  const [images, setImages] = useState<Record<string, string>>({});
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const frame = useRef<HTMLIFrameElement>(null);
  const [frameGrant, setFrameGrant] = useState<Grant>();
  const [frameOpen, setFrameOpen] = useState(false);
  const pending = useRef<AbortController>(null);
  const objectUrls = useRef<string[]>([]);
  const deadline = useRef<ReturnType<typeof setTimeout>>(undefined);

  function dispose() {
    clearTimeout(deadline.current);
    pending.current?.abort();
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrls.current = [];
  }

  useEffect(() => () => dispose(), []);

  useEffect(() => {
    if (!revisionId) return;
    const timer = window.setTimeout(() => {
      if (window.location.hash === "#version") {
        window.document.getElementById("version")?.scrollIntoView({ block: "start" });
      }
      void open();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [revisionId, renderer, draftId]);

  useEffect(() => {
    if (!renderer || !frameGrant || !frame.current) return;
    const form = window.document.createElement("form");
    form.method = "POST";
    form.action = renderer + "/preview/session";
    form.target = frame.current.name;
    for (const [name, value] of Object.entries({ token: frameGrant.token, snapshot: frameGrant.revisionId, mode: "readonly" })) {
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
      setFrameGrant(undefined);
    }
  }, [frameGrant, renderer]);

  async function open() {
    dispose();
    setDocument(undefined);
    setFrameOpen(false);
    setFrameGrant(undefined);
    setImages({});
    setState("loading");
    setMessage(undefined);
    const controller = new AbortController();
    pending.current = controller;
    const origin = renderer ?? window.location.origin;

    try {
      const params = new URLSearchParams({ revisionId: revision || draftId, source: revision ? "revision" : "draft" });
      if (renderer) params.set("origin", renderer);
      const issued = await fetch(`/api/admin/v1/preview?${params}`, {
        method: "POST", signal: controller.signal,
      });
      if (!issued.ok) {
        const error = await issued.json().catch(() => null);
        throw new Error(typeof error?.message === "string" ? error.message : "No se pudo iniciar la vista previa.");
      }
      const grant = await issued.json() as Grant;
      if (controller.signal.aborted) return;
      const remaining = Date.parse(grant.expiresAt) - Date.now();
      if (!Number.isFinite(remaining) || remaining <= 0) {
        throw new Error("Esta vista previa venció. Puedes abrir otra.");
      }
      deadline.current = setTimeout(() => {
        dispose();
        setDocument(undefined);
        setFrameOpen(false);
        setFrameGrant(undefined);
        setImages({});
        setState("error");
        setMessage("Esta vista previa venció. Puedes abrir otra.");
      }, remaining);
      if (renderer) {
        setFrameOpen(true);
        setFrameGrant(grant);
        setState(undefined);
        return;
      }
      const headers = { Authorization: `Bearer ${grant.token}`, "X-Bustos-Preview-Origin": origin };
      const response = await fetch("/api/v1/preview/document", { cache: "no-store", headers, signal: controller.signal });
      if (!response.ok) throw new Error("No se pudo obtener la vista previa privada.");
      const editorial = await response.json() as PreviewDocument;
      if (controller.signal.aborted) return;
      setDocument(editorial);
      setState(undefined);
      const assets = [...new Set(Object.values(editorial.metadata.media ?? {}).map((asset) => asset.id))];
      await Promise.all(assets.map(async (id) => {
        try {
          const asset = await fetch(`/api/v1/preview/media/${encodeURIComponent(id)}`, { cache: "no-store", headers, signal: controller.signal });
          if (!asset.ok || !asset.headers.get("Content-Type")?.startsWith("image/")) return;
          const data = await asset.blob();
          if (controller.signal.aborted) return;
          const url = URL.createObjectURL(data);
          objectUrls.current.push(url);
          setImages((previous) => ({ ...previous, [id]: url }));
        } catch {
          // La composición sigue disponible aunque falle un archivo.
        }
      }));
    } catch (error) {
      if (controller.signal.aborted) return;
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo abrir la vista previa.");
    }
  }

  return (
    <section aria-labelledby="preview-heading" className="mt-8 grid min-w-0 gap-3">
      <h2 id="preview-heading" className="text-xl font-semibold">Vista previa privada</h2>
      {!revisionId && <p className="text-sm">Muestra una copia del último guardado. Vence en cinco minutos.</p>}
      {revisions.length > 0 && <label className="grid max-w-sm gap-1">
        Contenido que se previsualizará
        <select className="min-h-touch rounded-lg border px-3" value={revision} disabled={state === "loading"}
          onChange={(event) => setRevision(event.target.value)}>
          <option value="">Borrador guardado</option>
          {revisions.map(({ id, sequence, published }) => (
            <option key={id} value={id}>Revisión {sequence}{published ? " · Publicada" : ""}</option>
          ))}
        </select>
      </label>}
      <button type="button" className="min-h-touch w-fit rounded border border-cms-border px-3"
        disabled={state === "loading"} onClick={() => void open()}>
        {document || frameOpen ? "Actualizar vista previa" : "Abrir vista previa"}
      </button>
      <Feedback state={state} message={message} />
      {(document || frameOpen) && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tamaño de vista previa">
            <button type="button" aria-pressed={width === "desktop"} onClick={() => setWidth("desktop")}
              className="min-h-touch rounded border border-cms-border px-3 aria-pressed:bg-cms-action aria-pressed:text-white">Escritorio</button>
            <button type="button" aria-pressed={width === "mobile"} onClick={() => setWidth("mobile")}
              className="min-h-touch rounded border border-cms-border px-3 aria-pressed:bg-cms-action aria-pressed:text-white">Móvil</button>
          </div>
          <div className="max-w-full overflow-x-auto rounded border border-cms-border" aria-label="Composición privada" tabIndex={0}>
            <div className={`@container ${width === "desktop" ? "w-[960px]" : "w-full max-w-[390px]"}`}>
              {frameOpen ? <iframe ref={frame} name={`vista-previa-${draftId}`}
                title="Vista previa de la landing" className="h-[70vh] w-full border-0"
                sandbox="allow-same-origin allow-scripts" referrerPolicy="no-referrer"/> :
                document && <EditorialDocument document={document} images={images} />}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
