// código nuevo edizon
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Feedback } from "../../../../components/feedback/feedback";
import { PurgeMedia } from "../../../../components/media/purge-media";
import { RestoreMedia } from "../../../../components/media/restore-media";
import { adminGet } from "../../../../lib/admin-api";
import { getAdminSession } from "../../../../lib/admin-session";
import { draftDate } from "../../../../lib/drafts";

type Trash = {
  items: { id: string; name: string; mime: string; archivedAt: string | null; canRestore: boolean; canPurge: boolean; status: string }[];
  page: number; pageSize: number; total: number;
};

export default async function MediaTrash({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { user } = await getAdminSession();
  const { page: rawPage } = await searchParams;
  const page = typeof rawPage === "string" && /^[1-9]\d{0,7}$/.test(rawPage) ? rawPage : "1";
  const response = await adminGet(`/api/admin/media/trash?page=${page}`, "media.read");
  if (!response.ok) throw new Error("No se pudo cargar la papelera");
  const trash = await response.json() as Trash;
  const pages = Math.ceil(trash.total / trash.pageSize);

  return (
    <main className="w-full grid min-w-0 grid-cols-1 gap-6 px-5 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 id="trash-library-heading" tabIndex={-1} className="text-2xl font-bold text-cms-text">Papelera de archivos</h1>
          <p className="mt-1 text-sm text-cms-muted">Archivos multimedia archivados que pueden restaurarse o eliminarse.</p>
        </div>
        <Link href="/multimedia" className="cms-btn-secondary text-xs">
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a Multimedia</span>
        </Link>
      </div>
      {!trash.items.length ? (
        <div className="cms-card p-8 text-center">
          <Feedback state="empty" message="La papelera está vacía." />
        </div>
      ) : (
        <ul className="grid gap-3">
          {trash.items.map((item) => (
            <li key={item.id} className="cms-card grid gap-2 p-4">
              <p className="text-sm font-bold text-cms-text [overflow-wrap:anywhere]">{item.name}</p>
              <p className="text-xs text-cms-muted">
                {item.mime === "application/pdf" ? "PDF" : "Imagen"}
                {item.archivedAt && <> · <time dateTime={item.archivedAt}>{draftDate.format(new Date(item.archivedAt))}</time></>}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {item.status === "PURGING" ? <p className="text-xs text-cms-muted">Eliminación programada.</p> : item.canRestore
                  ? user.permissions.includes("media.write") && <RestoreMedia id={item.id} />
                  : <p className="text-xs text-cms-muted">Plazo de restauración vencido.</p>}
                {item.canPurge && user.permissions.includes("media.purge") && <PurgeMedia id={item.id} name={item.name} />}
              </div>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Páginas de papelera" className="flex items-center justify-between">
          {trash.page > 1 ? <Link className="cms-btn-secondary" href={`?page=${trash.page - 1}`}>Anterior</Link> : <span />}
          <p className="text-sm text-cms-muted">Página {trash.page} de {pages}</p>
          {trash.page < pages ? <Link className="cms-btn-secondary" href={`?page=${trash.page + 1}`}>Siguiente</Link> : <span />}
        </nav>
      )}
    </main>
  );
}
