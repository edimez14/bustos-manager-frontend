import { contentLocale } from "../../../lib/content-locale";
/*
Por qué te di este código: página de servidor del CMS que carga las partes globales del sitio y el catálogo de páginas reales para editar Header, Footer, Anuncios y Formulario de contacto.
Qué lógica usé: lee los parámetros tab e idioma de la URL, consulta en paralelo los ajustes de navegación/globales y el listado completo de páginas del idioma activo en NestJS y pasa todo al espacio cliente.
Por qué este enfoque: evita que el navegador tenga que autenticar llamadas extra al cargar y entrega la lista real de rutas disponibles para asignar anuncios y menús.
Qué hace paso a paso: valida idioma y pestaña inicial, solicita ajustes y catálogo con permisos de lectura, construye las opciones de página y renderiza GlobalPartsStudioWorkspace.
*/

import { GlobalPartsStudioWorkspace, type GlobalPartsTab, type GlobalSettingsInitial } from "../../../features/global-parts/global-parts-studio-workspace";
import { previewRenderer } from "../../../features/preview/renderer-origin";
import { adminGet } from "../../../lib/admin-api";
import { getAdminSession } from "../../../lib/admin-session";

const VALID_TABS = new Set<GlobalPartsTab>(["header", "footer", "anuncios", "formulario", "blog"]);

type CatalogSummary = {
  items: { contentId:string; title: string; previewPath?: string }[];
};

export default async function GlobalPartsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; idioma?: string }>;
}) {
  const params = await searchParams;
  const locale = await contentLocale(params.idioma);
  const initialTab: GlobalPartsTab =
    typeof params.tab === "string" && VALID_TABS.has(params.tab as GlobalPartsTab)
      ? (params.tab as GlobalPartsTab)
      : "header";

  const { user } = await getAdminSession();
  const [settingsRes, catalogRes] = await Promise.all([
    adminGet(`/api/admin/settings/${locale}/navigation`, "settings.manage"),
    adminGet(`/api/admin/catalog?locale=${locale}&pageSize=100`, "content.read"),
  ]);
  if (!settingsRes.ok) throw new Error("No se pudieron cargar los ajustes globales");
  const { settings } = (await settingsRes.json()) as { settings: GlobalSettingsInitial | null };

  const catalog = catalogRes.ok ? ((await catalogRes.json()) as CatalogSummary) : { items: [] };
  const pageOptions = catalog.items
    .filter((item): item is { contentId:string; title: string; previewPath: string } => Boolean(item.previewPath))
    .map((item) => ({ contentId:item.contentId,title: item.title, path: item.previewPath }));

  const siteOrigin = previewRenderer() ?? "http://127.0.0.1:3431";

  return (
    <GlobalPartsStudioWorkspace
      key={`${locale}-${initialTab}`}
      locale={locale}
      initialTab={initialTab}
      initial={settings}
      pageOptions={pageOptions}
      siteOrigin={siteOrigin}
      canPublish={user.permissions.includes("content.publish")}
      canReadMedia={user.permissions.includes("media.read")}
    />
  );
}
