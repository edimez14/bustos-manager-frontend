"use client";

import { useEffect, useId, useRef, useState } from "react";

// Qué hace: carga un iframe en miniatura de forma diferida cuando entra en la zona visible del navegador.
// Para qué: mejorar radicalmente el rendimiento de /paginas y /articulos sin perder la vista previa visual de las tarjetas.
// Pasos: observa el contenedor con IntersectionObserver y monta el iframe únicamente tras intersectar.
// Cómo cambiarla: ajusta rootMargin si quieres precargar más o menos tarjetas fuera de pantalla.
type PreviewProps = { origin: string; draftId?: string; path?: string; title: string };

export function LazyPreviewFrame({ origin, draftId, path, title }: PreviewProps) {
  const frameName = "thumbnail-" + useId();
  const [failed, setFailed] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = hostRef.current;
    if (!node || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible || !draftId) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ revisionId: draftId, source: "draft", origin });
    async function loadDraft() {
      const response = await fetch("/api/admin/v1/preview?" + params, {
        method: "POST", signal: controller.signal,
      });
      if (!response.ok) throw new Error("Vista previa no disponible");
      const { token, revisionId } = await response.json();
      if (controller.signal.aborted) return;
      const form = document.createElement("form");
      form.method = "POST";
      form.action = origin + "/preview/session";
      form.target = frameName;
      for (const [name, value] of Object.entries({ token, snapshot: revisionId, mode: "readonly" })) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.append(input);
      }
      document.body.append(form);
      try {
        form.submit();
      } finally {
        form.remove();
      }
    }
    loadDraft().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [visible, draftId, origin, frameName]);

  return (
    <div ref={hostRef} className="relative h-full w-full bg-[#faf6ef]">
      {visible && !failed ? (
        <iframe
          name={frameName}
          src={draftId ? undefined : origin + path}
          title={title}
          loading="lazy"
          tabIndex={-1}
          className="pointer-events-none absolute left-0 top-0 border-0 bg-white"
          style={{ width: "250%", height: "250%", transform: "scale(0.4)", transformOrigin: "0 0" }}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs font-medium text-cms-muted">
          {failed ? "Vista previa no disponible" : "Cargando vista previa…"}
        </div>
      )}
    </div>
  );
}
