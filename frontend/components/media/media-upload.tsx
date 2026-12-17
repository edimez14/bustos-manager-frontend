// código nuevo edizon
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Upload } from "lucide-react";
import { Feedback } from "../feedback/feedback";

export type UploadedMedia = { id: string; name: string; mime: string };

export function MediaUpload({
  imagesOnly = false,
  onUploaded,
}: {
  imagesOnly?: boolean;
  onUploaded?: (media: UploadedMedia) => void;
}) {
  const router = useRouter();
  const request = useRef<XMLHttpRequest | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [selectedName, setSelectedName] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();

  useEffect(() => () => {
    if (request.current) {
      request.current.onload = null;
      request.current.onerror = null;
      request.current.ontimeout = null;
      request.current.upload.onprogress = null;
      request.current.abort();
      request.current = null;
    }
  }, []);

  function startUpload(file: File, form?: HTMLFormElement) {
    if (request.current) return;
    if (file.size === 0) {
      setMessage({ error: true, text: "Selecciona un archivo que no esté vacío." });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setMessage({ error: true, text: "El archivo supera el límite de 20 MiB." });
      return;
    }

    setProgress(0);
    setMessage(undefined);
    const body = new FormData();
    body.append("file", file);
    const xhr = new XMLHttpRequest();
    request.current = xhr;
    xhr.open("POST", "/api/admin/media");
    xhr.responseType = "json";
    xhr.timeout = 120_000;

    function finish(feedback: { error: boolean; text: string }) {
      request.current = null;
      setProgress(null);
      setMessage(feedback);
    }

    xhr.upload.onprogress = ({ loaded, total, lengthComputable }) => {
      if (lengthComputable && total > 0) setProgress(Math.floor((loaded / total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status === 201 && xhr.response?.id) {
        finish({ error: false, text: "Archivo cargado correctamente." });
        form?.reset();
        setSelectedName(undefined);
        if (onUploaded) {
          onUploaded({ id: xhr.response.id, name: xhr.response.name ?? file.name, mime: xhr.response.mime ?? file.type });
        } else {
          router.push("/multimedia");
          router.refresh();
        }
      } else if (xhr.status === 401) {
        finish({ error: true, text: "Tu sesión venció." });
        router.push("/acceso");
      } else {
        const reason = xhr.response?.message;
        finish({ error: true, text: typeof reason === "string" && xhr.status < 500 ? reason : "No se pudo cargar el archivo." });
      }
    };
    xhr.onerror = () => finish({ error: true, text: "No pudimos conectarnos para cargar el archivo." });
    xhr.ontimeout = () => finish({ error: true, text: "La carga tardó demasiado. Revisa la biblioteca antes de reintentar." });
    xhr.send(body);
  }

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || file.size === 0) {
      setMessage({ error: true, text: "Selecciona un archivo para subir." });
      return;
    }
    startUpload(file, form);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (progress !== null) return;
    const file = event.dataTransfer.files?.[0];
    if (file) startUpload(file);
  }

  const accept = imagesOnly ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,application/pdf";

  return (
    <form method="post" encType="multipart/form-data" onSubmit={upload} className="grid min-w-0 gap-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition ${
          dragging ? "border-cms-action bg-cms-action/5" : "border-cms-border-strong bg-cms-surface-alt"
        }`}
      >
        <div className="grid h-10 w-10 place-items-center rounded-full bg-cms-surface text-cms-action shadow-xs ring-1 ring-cms-border">
          <Upload className="h-5 w-5" />
        </div>
        <div>
          <label htmlFor="media-file" className="cursor-pointer text-sm font-semibold text-cms-action underline">
            Haz clic para elegir {imagesOnly ? "una imagen" : "un archivo"}
          </label>
          <span className="text-sm text-cms-muted"> o arrástralo aquí</span>
        </div>
        <p id="media-formats" className="text-xs text-cms-muted">
          {imagesOnly ? "JPG, PNG o WebP hasta 10 MB." : "JPG, PNG o WebP hasta 10 MB · PDF hasta 20 MB."}
        </p>
        {selectedName && <p className="text-xs font-medium text-cms-text">Seleccionado: {selectedName}</p>}
        <input
          ref={inputRef}
          id="media-file"
          name="file"
          type="file"
          aria-describedby="media-formats"
          className="sr-only"
          accept={accept}
          disabled={progress !== null}
          onChange={(e) => {
            const file = e.target.files?.[0];
            setSelectedName(file?.name);
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="cms-btn-primary" disabled={progress !== null || !selectedName}>
          <Upload className="h-4 w-4" />
          <span>{progress !== null ? "Subiendo…" : "Subir archivo"}</span>
        </button>
      </div>
      {progress !== null && (
        <div className="grid gap-1">
          <progress className="h-2 w-full overflow-hidden rounded-full accent-cms-action" aria-label="Progreso de carga" max={100} value={progress} />
        </div>
      )}
      <Feedback
        state={progress !== null ? "loading" : message?.error ? "error" : message ? "saved" : undefined}
        message={progress === 100 ? "Validando archivo…" : progress !== null ? `Subiendo archivo (${progress}%)…` : message?.text}
      />
    </form>
  );
}
