// código nuevo edizon
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { RevisionComparison, RevisionSummary, type HistoryData } from "../../../../../features/history/revision-comparison";
import { RestoreRevision } from "../../../../../features/history/restore-revision";
import { getAdminSession } from "../../../../../lib/admin-session";
import { adminGet } from "../../../../../lib/admin-api";

export default async function DraftHistoryPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const { before, selected, compare } = await searchParams;
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries({ before, selected, compare })) {
    if (typeof value === "string" && value) query.set(name, value);
  }

  const base = `/borradores/${encodeURIComponent(id)}`;
  const response = await adminGet(`/api/admin/drafts/${encodeURIComponent(id)}/revisions?${query}`, "content.read");
  if (response.status === 400) notFound();
  if (!response.ok) throw new Error("No se pudo cargar el historial");
  const history = await response.json() as HistoryData;
  const { user } = await getAdminSession();
  const global=history.kind==="SITE_SETTINGS";
  const returnTo=global?"/partes-globales?idioma="+history.locale:base;
  let restoreVersion: number | undefined;
  if (history.current && user.permissions.includes("content.restore") && user.permissions.includes("content.write")) {
    if(global){
      if(user.permissions.includes("settings.manage")){
        const result=await adminGet(`/api/admin/settings/${history.locale}/navigation`,"settings.manage");
        if(result.ok) restoreVersion=(await result.json()).settings?.lockVersion;
      }
    }else{
    const draft = await adminGet(`/api/admin/dashboard/drafts/${encodeURIComponent(id)}`, "content.read");
    if (!draft.ok) throw new Error("No se pudo comprobar la versión del borrador");
    restoreVersion = (await draft.json() as { lockVersion: number }).lockVersion;
    }
  }
  const cursor = typeof before === "string" && before ? `&before=${encodeURIComponent(before)}` : "";
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-cms-text">Historial de revisiones</h1>
          <p className="mt-1 text-sm text-cms-muted">Compara versiones publicadas y restaura una copia al borrador.</p>
        </div>
        <Link className="cms-btn-secondary text-xs" href={returnTo}>
          <ArrowLeft className="h-4 w-4" />
          <span>Volver al estudio</span>
        </Link>
      </div>
      {history.original && <div className="cms-card flex flex-wrap items-center justify-between gap-3 p-4">
        <strong>Original conservado · Revisión {history.original}</strong>
        <Link className="cms-btn-secondary" href={base + "/historial?selected=" + history.original}>Volver al original</Link>
      </div>}
      {history.current && restoreVersion !== undefined && <RestoreRevision
        returnTo={returnTo} key={history.current.id} id={id} revisionId={history.current.id}
        sequence={history.current.sequence} lockVersion={restoreVersion}
      />}
      <h2 className="font-bold">{before ? "Más versiones" : "Última publicación y cinco anteriores"}</h2>
      {history.entries.length ? (
        <ol className="cms-card divide-y divide-cms-border px-5">
          {history.entries.map((revision) => (
            <li key={revision.id} className="py-3">
              <Link
                href={`${base}/historial?selected=${revision.sequence}${cursor}`}
                aria-current={history.current?.id === revision.id ? "true" : undefined}
                className="inline-flex min-h-touch items-center text-sm font-bold text-cms-action underline"
              >Ver revisión {revision.sequence}</Link>
              <RevisionSummary revision={revision} />
            </li>
          ))}
        </ol>
      ) : <div className="cms-card p-6 text-sm text-cms-muted">Aún no hay revisiones en esta página del historial.</div>}
      <nav aria-label="Páginas del historial" className="flex flex-wrap gap-3">
        {cursor && <Link className="cms-btn-secondary text-xs" href={`${base}/historial`}>Ver las más recientes</Link>}
        {history.next && <Link className="cms-btn-secondary text-xs" href={`${base}/historial?before=${history.next}`}>Ver revisiones anteriores</Link>}
      </nav>
      {history.current && (
        <form action={`${base}/historial`} className="cms-card flex flex-wrap items-end gap-3 p-4">
          <input type="hidden" name="selected" value={history.current.sequence} />
          {typeof before === "string" && before && <input type="hidden" name="before" value={before} />}
          <label className="grid gap-1 text-xs font-medium text-cms-muted">
            Comparar con el número de revisión
            <input name="compare" type="number" min={1} max={2147483647} required defaultValue={history.baseline?.sequence}
              key={history.current.id} className="cms-input w-36" />
          </label>
          <button type="submit" className="cms-btn-secondary text-xs">Comparar</button>
        </form>
      )}
      <RevisionComparison history={history} />
    </main>
  );
}
