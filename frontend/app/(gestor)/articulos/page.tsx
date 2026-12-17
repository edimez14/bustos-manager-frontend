import { contentLocale } from "../../../lib/content-locale";
// código nuevo edizon
import Link from "next/link";
import { Search, Trash2 } from "lucide-react";
import { Feedback } from "../../../components/feedback/feedback";
import { ContentVisualPreviewCard } from "../../../components/content/content-visual-preview-card";
import { previewRenderer } from "../../../features/preview/renderer-origin";
import { adminGet } from "../../../lib/admin-api";
import { getAdminSession } from "../../../lib/admin-session";
import { draftDate } from "../../../lib/drafts";
import { CatalogForm } from "../paginas/catalog-form";
import { DeleteContentRowButton } from "../../../features/content/delete-content-row-button";

const states = { DRAFT: "Borrador", SCHEDULED: "Programado", PUBLISHED: "Publicado" } as const;
const stateBadge: Record<keyof typeof states, string> = {
  DRAFT: "bg-amber-50 text-amber-900 ring-amber-200",
  SCHEDULED: "bg-sky-50 text-sky-900 ring-sky-200",
  PUBLISHED: "bg-emerald-50 text-emerald-900 ring-emerald-200",
};
type EditorState = keyof typeof states;
type Option = { id: string; name: string; locale: string };

type ArticlePage = {
  items: {
    contentId: string;
    title: string;
    lockVersion: number;
    state: EditorState;
    updatedAt: string;
    previewPath?: string;
    previewImageId?: string;
    previewSnippet?: string;
    content: { locale: string };
  }[];
  categories: Option[];
  authors: Option[];
  page: number;
  pageSize: number;
  total: number;
};

// código nuevo edizon
export default async function Articles({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale: language, pagina, archivado, crear, q, state, author, category } = await searchParams;
  const requested = typeof pagina === "string" && /^[1-9]\d{0,7}$/.test(pagina) ? pagina : "1";
  const locale = await contentLocale(language);
  const filters = new URLSearchParams({locale});
  if (typeof q === "string" && q.trim()) filters.set("q", q.trim().slice(0, 120));
  if (typeof state === "string" && Object.hasOwn(states, state)) filters.set("state", state);
  for (const [key, value] of [["author", author], ["category", category]] as const) {
    if (typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) filters.set(key, value);
  }
  const query = new URLSearchParams(filters);
  query.set("page", requested);
  const response = await adminGet(`/api/admin/posts?${query}`, "content.read");
  if (!response.ok) throw new Error("No se pudieron consultar los artículos");
  const { items, page, pageSize, total, categories, authors } = await response.json() as ArticlePage;
  const { user } = await getAdminSession();
  const siteOrigin = previewRenderer() ?? "http://127.0.0.1:3431";
  const articlePage = (target: number) => {
    const params = new URLSearchParams(filters);
    if (target > 1) params.set("pagina", String(target));
    return params.size ? `/articulos?${params}` : "/articulos";
  };

  return (
    <main className="w-full grid grid-cols-1 gap-6 px-5 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-cms-text">Blog y artículos (AutorIA)</h1>
          <p className="mt-1 text-sm text-cms-muted">
            Crea, redacta, asigna portada, programa o publica artículos que aparecen en /recursos.
          </p>
        </div>
        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
          {user.permissions.includes("content.write") && <CatalogForm locale={locale} key={locale} article autoFocusTitle={crear === "1"} />}
          {user.permissions.includes("settings.manage") && <Link href={"/partes-globales?tab=blog&idioma="+locale} className="cms-btn-secondary">Editar plantilla del blog</Link>}
          <Link href="/papelera" className="cms-btn-secondary">
            <Trash2 className="h-4 w-4" />
            <span>Papelera</span>
          </Link>
        </div>
      </div>

      {archivado === "1" && <Feedback state="saved" message="Artículo archivado." />}
      {/* código nuevo edizon */}


      <section aria-labelledby="entries" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">{["es","en"].map(lang=><Link key={lang} className={locale===lang?"cms-btn-primary":"cms-btn-secondary"} href={"/articulos?locale="+lang}>{lang.toUpperCase()}</Link>)}</div>
          <h2 id="entries" className="text-lg font-bold text-cms-text">Artículos ({total})</h2>
        </div>

        {/* código nuevo edizon */}
        <form key={filters.toString()} className="cms-card grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5 [&>label]:min-w-0" action="/articulos"><input type="hidden" name="locale" value={locale}/>
          <label className="grid gap-1 text-xs font-medium text-cms-muted">
            Buscar por título
            <input type="search" name="q" maxLength={120} placeholder="Palabra clave…" defaultValue={filters.get("q") ?? ""} className="cms-input" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-cms-muted">
            Estado
            <select name="state" defaultValue={filters.get("state") ?? ""} className="cms-input">
              <option value="">Todos los estados</option>
              {Object.entries(states).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {([["author", "Autor", authors], ["category", "Categoría", categories]] as const).map(([name, label, options]) => (
            <label key={name} className="grid gap-1 text-xs font-medium text-cms-muted">
              {label}
              <select name={name} defaultValue={filters.get(name) ?? ""} className="cms-input">
                <option value="">Todos</option>
                {options.filter(row=>row.locale===locale).map((option) => <option value={option.id} key={option.id}>{option.name} · {option.locale.toUpperCase()}</option>)}
              </select>
            </label>
          ))}
          <div className="flex items-center gap-2 self-end">
            <button type="submit" className="cms-btn-secondary flex-1">
              <Search className="h-4 w-4" />
              <span>Filtrar</span>
            </button>
            {filters.size > 0 && (
              <Link className="text-xs font-semibold text-cms-action underline" href="/articulos">Limpiar</Link>
            )}
          </div>
        </form>

        {items.length ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <ContentVisualPreviewCard
                key={item.contentId}
                title={item.title}
                snippet={item.previewSnippet}
                draftId={item.contentId}
                previewPath={item.previewPath}
                previewImageId={item.previewImageId}
                published={item.state === "PUBLISHED"}
                siteOrigin={siteOrigin}
                badgeText={states[item.state]}
                badgeClass={`rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${stateBadge[item.state]}`}
                locale={item.content.locale}
                dateIso={item.updatedAt}
                dateLabel={draftDate.format(new Date(item.updatedAt))}
                editHref={`/borradores/${encodeURIComponent(item.contentId)}?volver=${encodeURIComponent(articlePage(page))}`}
                editLabel="Editar"
                deleteSlot={
                  user.permissions.includes("content.write") && user.permissions.includes("content.publish") ? (
                    <DeleteContentRowButton
                      id={item.contentId}
                      title={item.title}
                      lockVersion={item.lockVersion}
                      published={item.state === "PUBLISHED"}
                      article
                    />
                  ) : undefined
                }
              />
            ))}
          </ul>
        ) : (
          <div className="cms-card p-8 text-center">
            <Feedback state="empty" message={filters.size ? "No hay artículos que coincidan con los filtros." : "Aún no hay artículos en edición."} />
          </div>
        )}
      </section>

      {(page > 1 || page * pageSize < total) && (
        <nav aria-label="Páginas de artículos" className="flex items-center justify-between pt-2">
          {page > 1 ? <Link className="cms-btn-secondary" href={articlePage(page - 1)}>Anterior</Link> : <span />}
          <p className="text-sm text-cms-muted">Página {page}</p>
          {page * pageSize < total ? <Link className="cms-btn-secondary" href={articlePage(page + 1)}>Siguiente</Link> : <span />}
        </nav>
      )}
    </main>
  );
}
