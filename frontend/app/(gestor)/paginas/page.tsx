import { contentLocale } from "../../../lib/content-locale";
// código nuevo edizon
import Link from "next/link";
import { LayoutPanelTop, Mail, Megaphone, PanelBottom, Trash2 } from "lucide-react";
import { Feedback } from "../../../components/feedback/feedback";
import { ContentVisualPreviewCard } from "../../../components/content/content-visual-preview-card";
import { previewRenderer } from "../../../features/preview/renderer-origin";
import { adminGet } from "../../../lib/admin-api";
import { getAdminSession } from "../../../lib/admin-session";
import { catalogLabels, draftDate, draftKinds } from "../../../lib/drafts";
import { CatalogForm } from "./catalog-form";
import { PaginasFilterToolbar } from "./paginas-filter-toolbar";
import { DeleteContentRowButton } from "../../../features/content/delete-content-row-button";

type CatalogPage = {
  items: {
    contentId: string;
    title: string;
    lockVersion: number;
    updatedAt: string;
    previewPath?: string;
    previewImageId?: string;
    previewSnippet?: string;
    sectionCount?: number;
    content: { kind: string; locale: string; publishedRevisionId?: string | null };
  }[];
  total: number;
  page: number;
  pageSize: number;
};

const GLOBAL_PART_CARDS = [
  {href:"/partes-globales?tab=blog",title:"Plantilla del blog",desc:"Diseño de artículos, contacto y secciones relacionadas.",Icon:LayoutPanelTop},
  {
    href: "/partes-globales?tab=header",
    title: "Encabezado (Header)",
    desc: "Barra superior, logo, menú, desplegables y vista móvil.",
    Icon: LayoutPanelTop,
  },
  {
    href: "/partes-globales?tab=footer",
    title: "Pie de página (Footer)",
    desc: "Columnas, enlaces, redes, sedes y textos legales.",
    Icon: PanelBottom,
  },
  {
    href: "/partes-globales?tab=anuncios",
    title: "Anuncios del sitio",
    desc: "Banners o avisos con imagen y enlace en las páginas que elijas.",
    Icon: Megaphone,
  },
  {
    href: "/partes-globales?tab=formulario",
    title: "Formulario de contacto",
    desc: "Campos, textos, WhatsApp, correo destino y envíos.",
    Icon: Mail,
  },
];

export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<{
    kind?: string;
    page?: string;
    locale?: string;
    status?: string;
    q?: string;
    sort?: string;
    archivado?: string;
    // código nuevo edizon
    crear?: string;
  }>;
}) {
  const { user } = await getAdminSession();
  const search = await searchParams;
  const kind = typeof search.kind === "string" && Object.hasOwn(catalogLabels, search.kind) ? search.kind : "";
  const locale = await contentLocale(search.locale);
  const status = search.status === "published" || search.status === "draft" ? search.status : "";
  const q = typeof search.q === "string" ? search.q.trim().slice(0, 100) : "";
  const sort = search.sort === "title" || search.sort === "path" ? search.sort : "recent";
  const page = typeof search.page === "string" && /^[1-9]\d{0,7}$/.test(search.page) ? search.page : "1";

  const params = new URLSearchParams({ page });
  if (kind) params.set("kind", kind);
  if (locale) params.set("locale", locale);
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  if (sort !== "recent") params.set("sort", sort);

  const response = await adminGet(`/api/admin/catalog?${params}`, "content.read");
  if (!response.ok) throw new Error("No se pudieron consultar los borradores");
  const result = await response.json() as CatalogPage;
  const pages = Math.ceil(result.total / result.pageSize);
  const siteOrigin = previewRenderer() ?? "http://127.0.0.1:3431";

  function filterHref(nextKind: string) {
    const next = new URLSearchParams();
    if (nextKind) next.set("kind", nextKind);
    if (locale) next.set("locale", locale);
    if (status) next.set("status", status);
    if (q) next.set("q", q);
    if (sort !== "recent") next.set("sort", sort);
    const qs = next.toString();
    return qs ? `/paginas?${qs}` : "/paginas";
  }

  function pageHref(target: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(target));
    return `/paginas?${next}`;
  }

  return (
    <main className="w-full grid min-w-0 grid-cols-1 gap-6 px-5 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-cms-text">Páginas y partes globales</h1>
          <p className="mt-1 text-sm text-cms-muted">
            Edita partes comunes de todo el sitio o entra en cualquier página para editar cada sección por separado.
          </p>
        </div>
        <Link href="/papelera" className="cms-btn-secondary ml-auto">
          <Trash2 className="h-4 w-4" />
          <span>Papelera</span>
        </Link>
      </div>

      {user.permissions.includes("settings.manage") && (
        <section aria-labelledby="global-parts-strip" className="grid gap-3">
          <div className="flex items-center justify-between">
            <h2 id="global-parts-strip" className="text-sm font-bold uppercase tracking-wider text-cms-muted">
              Partes globales de todo el sitio
            </h2>
            <Link href={"/partes-globales?idioma="+locale} className="text-xs font-semibold text-cms-action hover:underline">
              Abrir estudio global →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {GLOBAL_PART_CARDS.map(({ href, title, desc, Icon }) => (
              <Link
                key={href}
                href={href+"&idioma="+locale}
                className="cms-card flex min-h-touch items-start gap-3 p-4 transition hover:border-cms-action hover:shadow-sm"
              >
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-cms-surface-alt text-cms-action ring-1 ring-cms-border">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <strong className="block text-sm font-bold text-cms-text">{title}</strong>
                  <span className="mt-0.5 block text-xs leading-snug text-cms-muted">{desc}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {search.archivado === "1" && <Feedback state="saved" message="Contenido archivado." />}
      {/* código nuevo edizon */}
      {user.permissions.includes("content.write") && <CatalogForm key={locale} locale={locale} autoFocusTitle={search.crear === "1"} />}

      <section aria-labelledby="catalog-drafts" className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="catalog-drafts" className="text-lg font-bold text-cms-text">
            Páginas del sitio ({result.total})
          </h2>
          <div className="flex flex-wrap gap-1.5" role="navigation" aria-label="Filtrar por tipo">
            <Link
              href={filterHref("")}
              className={`min-h-touch inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                !kind ? "border-cms-action bg-cms-action text-white" : "border-cms-border bg-cms-surface text-cms-text hover:border-cms-action"
              }`}
            >
              Todos
            </Link>
            {Object.entries(catalogLabels).map(([value, label]) => (
              <Link
                key={value}
                href={filterHref(value)}
                className={`min-h-touch inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  kind === value ? "border-cms-action bg-cms-action text-white" : "border-cms-border bg-cms-surface text-cms-text hover:border-cms-action"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <PaginasFilterToolbar kind={kind} locale={locale} status={status} q={q} sort={sort} />

        {result.items.length ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {result.items.map((item) => (
              <ContentVisualPreviewCard
                key={item.contentId}
                title={item.title}
                snippet={item.previewSnippet}
                draftId={item.contentId}
                previewPath={item.previewPath}
                previewImageId={item.previewImageId}
                published={!!item.content.publishedRevisionId}
                siteOrigin={siteOrigin}
                badgeText={draftKinds[item.content.kind]}
                metaLabel={typeof item.sectionCount === "number" ? `${item.sectionCount} secciones` : undefined}
                locale={item.content.locale}
                dateIso={item.updatedAt}
                dateLabel={draftDate.format(new Date(item.updatedAt))}
                editHref={`/borradores/${item.contentId}`}
                editLabel="Editar secciones"
                deleteSlot={
                  user.permissions.includes("content.write") && user.permissions.includes("content.publish") ? (
                    <DeleteContentRowButton
                      id={item.contentId}
                      title={item.title}
                      lockVersion={item.lockVersion}
                      published={!!item.content.publishedRevisionId}
                    />
                  ) : undefined
                }
              />
            ))}
          </ul>
        ) : (
          <div className="cms-card p-8 text-center">
            <Feedback state="empty" message="No hay páginas que coincidan con los filtros seleccionados." />
          </div>
        )}

        {pages > 1 && (
          <nav aria-label="Páginas de borradores" className="flex items-center justify-between pt-2">
            {result.page > 1 ? <Link href={pageHref(result.page - 1)} className="cms-btn-secondary">Anterior</Link> : <span />}
            <p className="text-sm text-cms-muted">Página {result.page} de {pages}</p>
            {result.page < pages ? <Link href={pageHref(result.page + 1)} className="cms-btn-secondary">Siguiente</Link> : <span />}
          </nav>
        )}
      </section>
    </main>
  );
}
