// código nuevo edizon
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { Feedback } from "../../../components/feedback/feedback";
import { RestoreContent } from "../../../features/content/restore-content";
import { PurgeContentButton } from "../../../features/content/purge-content-button";
import { adminGet } from "../../../lib/admin-api";
import { getAdminSession } from "../../../lib/admin-session";
import { draftDate, draftKinds } from "../../../lib/drafts";

type Item = {
  contentId: string;
  title: string;
  lockVersion: number;
  content: { kind: string; locale: string; archivedAt: string };
};

// código nuevo edizon
export default async function TrashPage({ searchParams }: { searchParams: Promise<{ pagina?: string; q?: string }> }) {
  const sp = await searchParams;
  const requested = sp.pagina;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const page = typeof requested === "string" && /^[1-9]\d{0,3}$/.test(requested) ? Number(requested) : 1;
  const qs = new URLSearchParams({ page: String(page) });
  if (q) qs.set("q", q);
  const response = await adminGet(`/api/admin/catalog/trash?${qs}`, "content.read");
  if (!response.ok) throw new Error("No se pudo cargar la papelera");
  const { items, next } = await response.json() as { items: Item[]; next: boolean };
  const { user } = await getAdminSession();
  const restore = user.permissions.includes("content.restore") && user.permissions.includes("content.write");
  const canPurge = user.permissions.includes("content.publish") && user.permissions.includes("content.write");

  const trashHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (targetPage > 1) params.set("pagina", String(targetPage));
    if (q) params.set("q", q);
    const out = params.toString();
    return out ? `/papelera?${out}` : "/papelera";
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-cms-text">Papelera de contenido</h1>
          <p className="mt-1 text-sm text-cms-muted">Páginas y artículos archivados que pueden recuperarse o eliminarse definitivamente.</p>
        </div>
        <Link href="/paginas" className="cms-btn-secondary min-h-11 text-xs">
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a Páginas</span>
        </Link>
      </div>
      <form key={q} action="/papelera" className="cms-card flex flex-wrap items-end gap-3 p-4">
        <label className="grid min-w-[220px] flex-1 gap-1 text-xs font-medium text-cms-muted">
          Buscar en papelera por título
          <input type="search" name="q" maxLength={100} defaultValue={q} placeholder="Nombre de la página o artículo…" className="cms-input" />
        </label>
        <button type="submit" className="cms-btn-secondary min-h-11 text-xs">
          <Search className="h-4 w-4" />
          <span>Buscar</span>
        </button>
        {q && <Link href="/papelera" className="inline-flex min-h-11 items-center text-xs font-semibold text-cms-action underline">Limpiar</Link>}
      </form>
      {items.length ? (
        <ul className="grid gap-3">
          {items.map(({ content, contentId, lockVersion, title }) => (
            <li key={contentId} className="cms-card flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-0 flex-1">
                <h2 className="break-words [overflow-wrap:anywhere] text-sm font-bold text-cms-text">{title}</h2>
                <p className="mt-0.5 text-xs text-cms-muted">
                  {draftKinds[content.kind]} · {content.locale.toUpperCase()} ·{" "}
                  <time dateTime={content.archivedAt}>{draftDate.format(new Date(content.archivedAt))}</time>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {restore && <RestoreContent id={contentId} title={title} lockVersion={lockVersion} />}
                {canPurge && <PurgeContentButton id={contentId} title={title} />}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="cms-card p-8 text-center">
          <Feedback state="empty" message={q ? `No hay resultados para "${q}" en la papelera.` : "No hay contenido archivado en la papelera."} />
        </div>
      )}
      <nav aria-label="Páginas de la papelera" className="flex flex-wrap gap-3">
        {page > 1 && <Link className="cms-btn-secondary min-h-11" href={trashHref(page - 1)}>Anterior</Link>}
        {next && <Link className="cms-btn-secondary min-h-11" href={trashHref(page + 1)}>Siguiente</Link>}
      </nav>
    </main>
  );
}
