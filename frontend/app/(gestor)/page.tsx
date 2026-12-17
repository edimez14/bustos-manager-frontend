// código nuevo edizon
import { contentLocale } from "../../lib/content-locale";
import { GLOBAL_PART_CARDS } from "./paginas/global-parts";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, BookOpen, ExternalLink, FileText, Pencil, Plus } from "lucide-react";
import { Feedback } from "../../components/feedback/feedback";
import { HomeMiniTrafficChart } from "../../features/analytics/home-mini-traffic-chart";
import type { AnalyticsSummary } from "../../features/analytics/analytics-dashboard-charts";
import { previewRenderer } from "../../features/preview/renderer-origin";
import { getAdminSession } from "../../lib/admin-session";
import { draftDate, draftKinds } from "../../lib/drafts";

type DashboardDraft = {
  contentId: string;
  title: string;
  updatedAt: string;
  content: { kind: string };
};

async function dashboardDrafts(origin: string, headers: { Cookie: string }, recent: boolean, locale: string) {
  const path = recent ? "/api/admin/dashboard/drafts" : `/api/admin/catalog?locale=${locale}&sort=path&includeArticles=1&pageSize=48`;
  const response = await fetch(new URL(path, origin), {
    cache: "no-store", headers,
  });
  if (response.status === 401) redirect("/acceso");
  if (response.status === 403) return null;
  if (!response.ok) throw new Error("No se pudieron cargar los borradores");
  const data = await response.json();
  return (recent ? data : data.items) as DashboardDraft[];
}

async function weeklySummary(origin: string, headers: { Cookie: string }) {
  try {
    const response = await fetch(new URL("/api/admin/analytics/summary?range=7d", origin), {
      cache: "no-store", headers,
    });
    if (!response.ok) return null;
    return await response.json() as AnalyticsSummary;
  } catch {
    return null;
  }
}

export default async function Home({ searchParams }: { searchParams: Promise<{ vista?: string; locale?: string }> }) {
  const query = await searchParams;
  const recent = query.vista === "recientes";
  const locale = await contentLocale(query.locale);
  const { user, origin, headers } = await getAdminSession();
  const canReadContent = user.permissions.includes("content.read");
  const [drafts, traffic] = await Promise.all([
    canReadContent ? dashboardDrafts(origin, headers, recent, locale) : null,
    canReadContent ? weeklySummary(origin, headers) : null,
  ]);
  const globalParts = !recent && user.permissions.includes("settings.manage") ? GLOBAL_PART_CARDS : [];
  const siteOrigin = previewRenderer() ?? "http://127.0.0.1:3431";

  return (
    <main className="w-full space-y-6 xl:flex xl:min-h-[calc(100dvh-5.25rem)] xl:flex-col px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-cms-text sm:text-3xl">Escritorio</h1>
          <p className="mt-1 text-sm xl:text-base text-cms-muted">
            Resumen del sitio y accesos rápidos de edición para {user.displayName}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user.permissions.includes("content.write") && (
            <>
              {/* código nuevo edizon */}
              <Link href="/paginas?crear=1#catalog-title" className="cms-btn-secondary min-h-11 text-xs xl:text-sm">
                <Plus className="h-4 w-4 text-cms-action" />
                <span>Nueva página</span>
              </Link>
              <Link href="/articulos?crear=1#catalog-title" className="cms-btn-primary min-h-11 text-xs xl:text-sm">
                <BookOpen className="h-4 w-4" />
                <span>Nueva entrada</span>
              </Link>
            </>
          )}
          <a href={siteOrigin} target="_blank" rel="noopener noreferrer" className="cms-btn-secondary min-h-11 text-xs xl:text-sm">
            <span>Abrir sitio</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:flex-1 lg:grid-cols-12">
        {/* Traffic Snapshot Widget */}
        {traffic && (
          <section className="cms-card flex min-w-0 flex-col p-5 2xl:p-7 lg:col-span-5" aria-labelledby="home-traffic-heading">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 id="home-traffic-heading" className="text-base xl:text-lg font-bold text-cms-text">Actividad últimos 7 días</h2>
                <Link href="/estadisticas" className="inline-flex items-center gap-1 text-xs xl:text-sm font-semibold text-cms-action hover:underline">
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Ver gráficas</span>
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-cms-surface-alt p-3">
                  <p className="text-[11px] xl:text-sm font-medium text-cms-muted">Visitas</p>
                  <p className="mt-0.5 text-lg xl:text-2xl font-bold text-cms-text">{traffic.totals.views}</p>
                </div>
                <div className="rounded-xl bg-cms-surface-alt p-3">
                  <p className="text-[11px] xl:text-sm font-medium text-cms-muted">Visitantes</p>
                  <p className="mt-0.5 text-lg xl:text-2xl font-bold text-cms-text">{traffic.totals.uniqueSessions}</p>
                </div>
                <div className="rounded-xl bg-cms-surface-alt p-3">
                  <p className="text-[11px] xl:text-sm font-medium text-cms-muted">Consultas</p>
                  <p className="mt-0.5 text-lg xl:text-2xl font-bold text-cms-text">{traffic.totals.contacts}</p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-1 flex-col">
              <HomeMiniTrafficChart series={traffic.dailySeries} />
            </div>
          </section>
        )}

        {/* Recent Drafts */}
        {drafts && (
          <section className={`cms-card flex min-w-0 flex-col p-5 2xl:p-7 ${traffic ? "lg:col-span-7" : "lg:col-span-12"}`} aria-labelledby="recent-drafts">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 id="recent-drafts" className="text-base xl:text-lg font-bold text-cms-text">{recent ? "Contenido reciente" : `Contenido del sitio (${drafts.length + globalParts.length})`}</h2>
              <div className="flex items-center gap-3 text-xs xl:text-sm font-semibold text-cms-action">
                <Link href={recent ? `/?locale=${locale}` : `/?vista=recientes&locale=${locale}`} className="hover:underline">{recent ? "Páginas" : "Recientes"}</Link>
                <Link href={`/paginas?locale=${locale}`} className="hover:underline">Todas las páginas</Link>
                <Link href={`/articulos?locale=${locale}`} className="hover:underline">Blog</Link>
              </div>
            </div>
            {drafts.length === 0 && globalParts.length === 0 ? (
              <div className="grid flex-1 items-center py-8 text-center">
                <Feedback state="empty" message="Todavía no hay borradores para editar." />
              </div>
            ) : (
              <ul className="divide-y divide-cms-border xl:max-h-[calc(100dvh-17rem)] xl:overflow-y-auto xl:pr-2">
                {drafts.map((draft) => (
                  <li key={draft.contentId} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link href={`/borradores/${draft.contentId}`} className="block truncate text-sm font-semibold text-cms-text hover:text-cms-action">
                        {draft.title || "Borrador sin título"}
                      </Link>
                      <p className="mt-0.5 flex items-center gap-2 text-xs xl:text-sm text-cms-muted">
                        <span className="inline-flex items-center gap-1 font-medium text-cms-action">
                          <FileText className="h-3 w-3" />
                          {draftKinds[draft.content.kind] ?? draft.content.kind}
                        </span>
                        <span>·</span>
                        <time dateTime={draft.updatedAt}>{draftDate.format(new Date(draft.updatedAt))}</time>
                      </p>
                    </div>
                    <Link href={`/borradores/${draft.contentId}`} className="cms-btn-secondary min-h-11 shrink-0 px-3 text-xs xl:text-sm">
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Editar</span>
                    </Link>
                  </li>
                ))}
                {globalParts.map(({ href, title, Icon }) => (
                  <li key={href} className="flex items-center justify-between gap-3 py-3">
                    <Link href={href + "&idioma=" + locale} className="flex items-center gap-2 text-sm font-semibold hover:underline">
                      <Icon className="h-4 w-4" />{title}
                    </Link>
                    <span className="text-xs text-cms-muted">Parte global</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
