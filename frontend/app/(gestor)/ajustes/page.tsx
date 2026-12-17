// código nuevo edizon
import Link from "next/link";
import { NavigationEditor, type NavigationDraft } from "../../../features/settings/navigation-editor";
import { adminGet } from "../../../lib/admin-api";
import { getAdminSession } from "../../../lib/admin-session";

export default async function SettingsPage({ searchParams }: {
  searchParams: Promise<{ idioma?: string }>;
}) {
  const locale = (await searchParams).idioma === "en" ? "en" : "es";
  const response = await adminGet(`/api/admin/settings/${locale}/navigation`, "settings.manage");
  if (!response.ok) throw new Error("No se pudo cargar la navegación");
  const { settings } = await response.json() as { settings: NavigationDraft | null };
  const { user } = await getAdminSession();
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-cms-text">Ajustes del sitio</h1>
          <p className="mt-1 text-sm text-cms-muted">Configura menús, marca, canales de contacto, redes y sedes por idioma.</p>
        </div>
        <nav aria-label="Idioma de los ajustes" className="flex gap-1.5 rounded-lg bg-cms-surface p-1 ring-1 ring-cms-border">
          <Link
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${locale === "es" ? "bg-cms-action text-white" : "text-cms-muted hover:text-cms-text"}`}
            aria-current={locale === "es" ? "page" : undefined}
            href="/ajustes"
          >
            Español
          </Link>
          <Link
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${locale === "en" ? "bg-cms-action text-white" : "text-cms-muted hover:text-cms-text"}`}
            aria-current={locale === "en" ? "page" : undefined}
            href="/ajustes?idioma=en"
          >
            Inglés
          </Link>
        </nav>
      </div>
      {/* código nuevo edizon */}
      <div className="cms-card flex flex-wrap items-center justify-between gap-4 border-amber-300/80 bg-amber-50/40 p-5">
        <div>
          <h2 className="text-base font-bold text-cms-text">¿Buscas editar el Header, Footer, Anuncios o Formulario visualmente?</h2>
          <p className="mt-0.5 text-xs text-cms-muted">
            Usa el nuevo Estudio de Partes Globales para cambiar colores, menú móvil, columnas del pie y anuncios con vista previa.
          </p>
        </div>
        <Link href={`/partes-globales${locale === "en" ? "?idioma=en" : ""}`} className="cms-btn-primary min-h-touch text-xs">
          Ir a Partes globales →
        </Link>
      </div>
      <div className="cms-card p-6">
        <NavigationEditor key={locale} locale={locale} initial={settings} canPublish={user.permissions.includes("content.publish")} canReadMedia={user.permissions.includes("media.read")} />
      </div>
    </main>
  );
}
