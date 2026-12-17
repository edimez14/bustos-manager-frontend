// código nuevo edizon
import Link from "next/link";
import { DraftPreview } from "../../../../../features/preview/draft-preview";
import { previewRenderer } from "../../../../../features/preview/renderer-origin";
import { draftDate } from "../../../../../lib/drafts";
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
  const originalId = history.originalId ?? history.entries.find(entry => entry.sequence === history.original)?.id;
  const alternatives = history.entries.filter(entry => entry.id !== history.current?.id);
  const { user } = await getAdminSession();
  const global=history.kind==="SITE_SETTINGS";
  const returnTo=global?"/partes-globales?idioma="+history.locale:base;
  let restoreVersion: number | undefined;
  if ((history.current || history.originalId) && user.permissions.includes("content.restore") && user.permissions.includes("content.write")) {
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
    <main className="w-full space-y-6 px-5 py-8 lg:px-8">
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
      {history.original && <div className="cms-card flex flex-wrap items-start gap-3 p-4">
        <div>
          <strong>Original protegido · Revisión {history.original}</strong>
          <p className="text-sm text-cms-muted">Solo lectura. Al restaurarlo, se crea una copia editable en el borrador.</p>
        </div>
        <div className="ml-auto flex flex-wrap items-start justify-end gap-2">
        {selected && !compare && history.current?.sequence === history.original ? (
          <a className="cms-btn-secondary" href="#version">Ir a la vista del original</a>
        ) : (
          <Link className="cms-btn-secondary" href={base + "/historial?selected=" + history.original + "#version"}>Ver original</Link>
        )}
        {originalId && restoreVersion !== undefined && <RestoreRevision
          original returnTo={returnTo} id={id} revisionId={originalId}
          sequence={history.original} lockVersion={restoreVersion}
        />}
        </div>
      </div>}
      {!history.original && (
        <p className="cms-card p-4 text-sm text-cms-muted">Todavía no hay una revisión original protegida para este contenido.</p>
      )}
      {history.current && history.current.id !== originalId && restoreVersion !== undefined && <RestoreRevision
        returnTo={returnTo} key={history.current.id} id={id} revisionId={history.current.id}
        sequence={history.current.sequence} lockVersion={restoreVersion}
      />}
      <h2 className="font-bold">{before ? "Más versiones" : "Versiones guardadas"}</h2>
      {history.entries.length ? (
        <ol className="cms-card divide-y divide-cms-border px-5">
          {history.entries.map((revision) => (
            <li key={revision.id} className="space-y-2 py-3">
              {selected && !compare && history.current?.id === revision.id ? (
                <button type="button" disabled className="cms-btn-secondary cursor-not-allowed opacity-60">
                  Revisión {revision.sequence} abierta
                </button>
              ) : (
              <Link
                href={`${base}/historial?selected=${revision.sequence}${cursor}#version`}
                className="cms-btn-secondary"
              >Ver revisión {revision.sequence}</Link>
              )}
              <RevisionSummary revision={revision} />
            </li>
          ))}
        </ol>
      ) : <div className="cms-card p-6 text-sm text-cms-muted">Aún no hay revisiones en esta página del historial.</div>}
      <nav aria-label="Páginas del historial" className="flex flex-wrap gap-3">
        {cursor && <Link className="cms-btn-secondary text-xs" href={`${base}/historial`}>Ver las más recientes</Link>}
        {history.next && <Link className="cms-btn-secondary text-xs" href={`${base}/historial?before=${history.next}`}>Ver revisiones anteriores</Link>}
      </nav>
      {selected && history.current && !compare && (
        <section id="version" className="cms-card scroll-mt-20 p-4">
          <h2 className="font-bold">Revisión {history.current.sequence} · {history.current.title}</h2>
          <DraftPreview key={history.current.id} draftId={id} revisionId={history.current.id} renderer={previewRenderer() ?? undefined} />
        </section>
      )}
      {history.current && alternatives.length > 0 && (
        <form action={`${base}/historial#comparacion`} className="cms-card flex flex-wrap items-end gap-3 p-4">
          <input type="hidden" name="selected" value={history.current.sequence} />
          {typeof before === "string" && before && <input type="hidden" name="before" value={before} />}
          <label className="grid gap-1 text-xs font-medium text-cms-muted">
            Comparar la revisión {history.current.sequence} con
            <select name="compare" key={history.current.id} defaultValue={history.baseline?.sequence} className="cms-input">
              {alternatives.map(entry => <option key={entry.id} value={entry.sequence}>
                {entry.title} · {draftDate.format(new Date(entry.createdAt))} · Revisión {entry.sequence}
              </option>)}
            </select>
          </label>
          <button type="submit" className="cms-btn-secondary text-xs">Comparar</button>
        </form>
      )}
      {compare && history.baseline && <div id="comparacion" className="scroll-mt-20"><RevisionComparison history={history} /></div>}
    </main>
  );
}
