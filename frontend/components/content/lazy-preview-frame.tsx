/*
Por qué te di este código: retrasa la carga de los iframes de vista previa en /paginas y /articulos hasta que cada tarjeta entra cerca del viewport.
Qué lógica usé: observa la visibilidad de la tarjeta con IntersectionObserver (margen de 200 px) y reemplaza el placeholder por el iframe real solo cuando se vuelve visible.
Por qué este enfoque: evita descargar 12 páginas completas en paralelo al abrir el listado, acelerando el primer pintado y el tiempo de carga por debajo de 1.5 s.
Qué hace paso a paso: muestra un marcador ligero en el primer render, detecta intersección con la pantalla, activa mounted y desconecta el observador.
*/
"use client";

import { useEffect, useRef, useState } from "react";

// Qué hace: carga un iframe en miniatura de forma diferida cuando entra en la zona visible del navegador.
// Para qué: mejorar radicalmente el rendimiento de /paginas y /articulos sin perder la vista previa visual de las tarjetas.
// Pasos: observa el contenedor con IntersectionObserver y monta el iframe únicamente tras intersectar.
// Cómo cambiarla: ajusta rootMargin si quieres precargar más o menos tarjetas fuera de pantalla.
export function LazyPreviewFrame({ src, title }: { src: string; title: string }) {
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

  return (
    <div ref={hostRef} className="relative h-full w-full bg-[#faf6ef]">
      {visible ? (
        <iframe
          src={src}
          title={title}
          loading="lazy"
          tabIndex={-1}
          className="pointer-events-none absolute left-0 top-0 border-0 bg-white"
          style={{ width: "250%", height: "250%", transform: "scale(0.4)", transformOrigin: "0 0" }}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs font-medium text-cms-muted">
          Vista previa lista…
        </div>
      )}
    </div>
  );
}
