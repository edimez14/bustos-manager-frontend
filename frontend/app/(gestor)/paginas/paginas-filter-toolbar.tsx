/*
Por qué te di este código: ofrece una barra de búsqueda, filtros por idioma, estado, tipo de página y ordenamiento para organizar todas las páginas del sitio en /paginas.
Qué lógica usé: sincroniza los controles de búsqueda y selectores con los query params de la URL para que el servidor cargue el listado filtrado y paginado desde el backend.
Por qué este enfoque: mantiene la URL compartible y evita cargar todas las páginas en el navegador cuando el sitio crece.
Qué hace paso a paso: recibe los filtros actuales desde la URL, permite buscar por texto o cambiar idioma/estado/orden y navega a /paginas con los parámetros limpios.
*/
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";

type ToolbarProps = {
  kind: string;
  locale: string;
  status: string;
  q: string;
  sort: string;
};

// Qué hace: renderiza el buscador y los selectores de idioma, estado y orden para /paginas.
// Para qué: encontrar rápidamente cualquier página del sitio o agruparlas por idioma y estado.
// Pasos: arma la URL con los parámetros activos cada vez que cambia un filtro o se envía la búsqueda.
// Cómo cambiarla: agrega más opciones de filtro o cambia los valores permitidos del backend aquí.
export function PaginasFilterToolbar({ kind, locale, status, q, sort }: ToolbarProps) {
  const router = useRouter();
  const [queryText, setQueryText] = useState(q);

  function applyFilters(overrides: Partial<ToolbarProps>) {
    const next = {
      kind,
      locale,
      status,
      q: queryText.trim(),
      sort,
      ...overrides,
    };
    const params = new URLSearchParams();
    if (next.kind) params.set("kind", next.kind);
    if (next.locale) params.set("locale", next.locale);
    if (next.status) params.set("status", next.status);
    if (next.q) params.set("q", next.q);
    if (next.sort && next.sort !== "path") params.set("sort", next.sort);
    const qs = params.toString();
    router.push(qs ? `/paginas?${qs}` : "/paginas");
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters({ q: queryText.trim() });
  }

  const hasFilters = Boolean(kind || locale === "en" || status || q || (sort && sort !== "path"));

  return (
    <div className="cms-card grid gap-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearch} className="flex min-w-[220px] flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cms-muted" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Buscar página por nombre o ruta (/contacto, /firma…)"
              aria-label="Buscar página por nombre o ruta"
              className="min-h-touch w-full rounded-lg border border-cms-border bg-cms-surface py-2 pl-9 pr-3 text-sm text-cms-text focus:border-cms-action focus:outline-none"
            />
          </div>
          <button type="submit" className="cms-btn-secondary shrink-0">
            Buscar
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-cms-muted">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filtros:
          </span>

          <select
            aria-label="Filtrar por idioma"
            value={locale}
            onChange={(e) => applyFilters({ locale: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-cms-surface px-3 py-2 text-xs font-semibold text-cms-text"
          >
            
            <option value="all">Todos los idiomas</option>
            <option value="es">Español (ES)</option>
            <option value="en">Inglés (EN)</option>
          </select>

          <select
            aria-label="Filtrar por estado"
            value={status}
            onChange={(e) => applyFilters({ status: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-cms-surface px-3 py-2 text-xs font-semibold text-cms-text"
          >
            <option value="">Todos los estados</option>
            <option value="published">Publicadas</option>
            <option value="draft">Solo borrador</option>
          </select>

          <select
            aria-label="Ordenar páginas"
            value={sort}
            onChange={(e) => applyFilters({ sort: e.target.value })}
            className="min-h-touch rounded-lg border border-cms-border bg-cms-surface px-3 py-2 text-xs font-semibold text-cms-text"
          >
            <option value="recent">Más recientes</option>
            <option value="title">Nombre A–Z</option>
            <option value="path">Por ruta (/…)</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQueryText("");
                router.push("/paginas");
              }}
              className="cms-btn-secondary text-xs text-cms-action"
            >
              <X className="h-3.5 w-3.5" />
              <span>Limpiar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
