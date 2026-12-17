// código nuevo edizon
import { adminGet } from "../../../lib/admin-api";
import { RedirectForm } from "../../../features/seo/redirect-form";
import { RedirectListItem } from "../../../features/seo/redirect-list-item";

export default async function RedirectsPage() {
  const response = await adminGet("/api/admin/redirects", "seo.manage");
  if (!response.ok) throw new Error("No se pudieron consultar las redirecciones");
  const items = await response.json() as { sourceId: string; source: { path: string }; target: { path: string } }[];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-cms-text">Redirecciones 301</h1>
        <p className="mt-1 text-sm text-cms-muted">Redirige rutas antiguas hacia las nuevas URLs sin perder posicionamiento.</p>
      </div>
      <div className="cms-card p-5">
        <RedirectForm />
      </div>
      <section aria-labelledby="recent-redirects" className="cms-card space-y-3 p-5">
        <h2 id="recent-redirects" className="text-base font-bold text-cms-text">Reglas activas ({items.length})</h2>
        {items.length ? (
          <ul className="divide-y divide-cms-border">
            {items.map(({ sourceId, source, target }) => (
              <RedirectListItem
                key={sourceId}
                sourceId={sourceId}
                initialSource={source.path}
                initialTarget={target.path}
              />
            ))}
          </ul>
        ) : <p className="text-sm text-cms-muted">Aún no hay redirecciones configuradas.</p>}
      </section>
    </main>
  );
}
