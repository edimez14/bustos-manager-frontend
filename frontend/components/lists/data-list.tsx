"use client";

import { useId, useState, type ReactNode } from "react";
import { Feedback } from "../feedback/feedback";

type ListFilter<T> = {
  label: string;
  options: readonly { value: string; label: string }[];
  match: (item: T, value: string) => boolean;
};

type DataListProps<T> = {
  items: readonly T[];
  keyOf: (item: T) => string;
  searchLabel: string;
  searchText: (item: T) => string;
  filter?: ListFilter<T>;
  pageSize?: number;
  render: (item: T) => ReactNode;
};

export function DataList<T>({
  items, keyOf, searchLabel, searchText, filter, pageSize = 10, render,
}: DataListProps<T>) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(1);
  const normalized = query.trim().toLocaleLowerCase("es");
  const matching = items.filter((item) => (
    searchText(item).toLocaleLowerCase("es").includes(normalized)
    && (!filter || !selected || filter.match(item, selected))
  ));
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  const current = Math.min(page, pages);
  const visible = matching.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1" htmlFor={`${id}-search`}>
          {searchLabel}
          <input id={`${id}-search`} type="search" value={query}
            className="min-h-touch w-full rounded border border-cms-border bg-cms-surface px-3"
            onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
        </label>
        {filter && (
          <label className="grid min-w-0 gap-1" htmlFor={`${id}-filter`}>
            {filter.label}
            <select id={`${id}-filter`} value={selected}
              className="min-h-touch w-full rounded border border-cms-border bg-cms-surface px-3"
              onChange={(event) => { setSelected(event.target.value); setPage(1); }}>
              <option value="">Todos</option>
              {filter.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        )}
      </div>
      {visible.length === 0 ? (
        <Feedback state="empty" message={items.length ? "No hay resultados para estos filtros." : "No hay registros para mostrar."} />
      ) : (
        <>
          <p role="status" aria-atomic="true">{matching.length} {matching.length === 1 ? "resultado" : "resultados"}</p>
          <ul className="grid min-w-0 gap-4">
            {visible.map((item) => <li className="min-w-0" key={keyOf(item)}>{render(item)}</li>)}
          </ul>
        </>
      )}
      {pages > 1 && (
        <nav aria-label="Paginación de resultados" className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)}
            className="min-h-touch rounded border border-cms-border px-3 disabled:opacity-60">Anterior</button>
          <span aria-live="polite">Página {current} de {pages}</span>
          <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)}
            className="min-h-touch rounded border border-cms-border px-3 disabled:opacity-60">Siguiente</button>
        </nav>
      )}
    </div>
  );
}
