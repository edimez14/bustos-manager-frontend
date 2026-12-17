"use client";

import { useEffect, useState } from "react";

type ArticleOption = { id: string; title: string };

export function ArticleReferences({ locale, ids, change }: {
  locale: string; ids: string[]; change: (ids: string[]) => void;
}) {
  const [articles, setArticles] = useState<ArticleOption[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/posts/reference-options?" + new URLSearchParams({ locale }), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Consulta de artículos");
        return response.json() as Promise<{ items: ArticleOption[] }>;
      })
      .then(({ items }) => setArticles(items))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [locale]);

  function move(index: number, direction: number) {
    const next = [...ids];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    change(next);
  }

  const available = articles?.filter(item => !ids.includes(item.id)) ?? [];
  return <fieldset className="grid min-w-0 gap-3 rounded border border-cms-border p-3">
    <legend>Artículos seleccionados</legend>
    {failed ? <p role="alert">No se pudieron cargar los artículos publicados.</p> :
      !articles && <p role="status">Cargando artículos…</p>}
    {!!ids.length && <ol className="grid gap-2">
      {ids.map((id, index) => {
        const name = articles?.find(item => item.id === id)?.title ?? (articles ? "Artículo no disponible" : "Artículo seleccionado");
        return <li key={id} className="grid min-w-0 gap-1">
          <span className="[overflow-wrap:anywhere]">{name}</span>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="min-h-touch underline" disabled={index === 0}
              aria-label={`Subir ${name}`} onClick={() => move(index, -1)}>Subir</button>
            <button type="button" className="min-h-touch underline" disabled={index === ids.length - 1}
              aria-label={`Bajar ${name}`} onClick={() => move(index, 1)}>Bajar</button>
            <button type="button" className="min-h-touch underline" aria-label={`Quitar ${name}`}
              onClick={() => change(ids.filter(item => item !== id))}>Quitar</button>
          </div>
        </li>;
      })}
    </ol>}
    <label className="grid min-w-0 gap-1">Añadir artículo publicado
      <select className="min-h-touch min-w-0 w-full rounded border border-cms-border bg-cms-surface px-3"
        value="" disabled={!available.length || ids.length >= 30} onChange={event => {
          if (event.target.value) change([...ids, event.target.value]);
        }}>
        <option value="">Selecciona un artículo</option>
        {available.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
    </label>
  </fieldset>;
}
