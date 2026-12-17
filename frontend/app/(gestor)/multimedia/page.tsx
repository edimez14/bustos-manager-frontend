// código nuevo edizon
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Search, Trash2 } from "lucide-react";
import { ArchiveMedia } from "../../../components/media/archive-media";
// código nuevo edizon
import { MediaUsesButton } from "../../../components/media/media-uses-button";
import { DefaultAltForm } from "../../../components/media/default-alt-form";
import { Feedback } from "../../../components/feedback/feedback";
import { MediaUpload } from "../../../components/media/media-upload";
import { adminGet } from "../../../lib/admin-api";
import { getAdminSession } from "../../../lib/admin-session";
import { draftDate } from "../../../lib/drafts";

type MediaPage = {
  items: { id: string; name: string; mime: string; sizeBytes: number; createdAt: string; alt: string | null }[];
  page: number;
  pageSize: number;
  total: number;
};

export default async function Multimedia({ searchParams }: {
  searchParams: Promise<{ q?: string; type?: string; page?: string }>;
}) {
  const { user } = await getAdminSession();
  const filters = await searchParams;
  const query = typeof filters.q === "string" ? filters.q.trim().slice(0, 100) : "";
  const type = filters.type === "image" || filters.type === "pdf" ? filters.type : "";
  const page = typeof filters.page === "string" && /^[1-9]\d{0,7}$/.test(filters.page) ? filters.page : "1";
  const params = new URLSearchParams({ page });
  if (query) params.set("q", query);
  if (type) params.set("type", type);
  const response = await adminGet(`/api/admin/media?${params}`, "media.read");
  if (response.status === 400) notFound();
  if (!response.ok) throw new Error("No se pudo cargar la biblioteca");
  const result = await response.json() as MediaPage;
  const totalPages = Math.ceil(result.total / result.pageSize);

  function pageUrl(target: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(target));
    return `/multimedia?${next}`;
  }

  return (
    <main className="w-full grid min-w-0 grid-cols-1 gap-6 px-5 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-cms-text">Biblioteca multimedia</h1>
          <p className="mt-1 text-sm text-cms-muted">Sube imágenes y documentos PDF para usarlos en tus páginas y artículos.</p>
        </div>
        <Link href="/multimedia/papelera" className="cms-btn-secondary">
          <Trash2 className="h-4 w-4" />
          <span>Papelera de archivos</span>
        </Link>
      </div>

      {user.permissions.includes("media.write") && (
        <section className="cms-card p-5" aria-label="Subir archivo">
          <MediaUpload />
        </section>
      )}

      <section aria-labelledby="library-heading" className="grid min-w-0 gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="library-heading" tabIndex={-1} className="text-lg font-semibold text-cms-text">
              Archivos disponibles ({result.total})
            </h2>
          </div>
          <form action="/multimedia" method="get" className="flex flex-wrap items-end gap-2.5">
            <label className="grid min-w-48 gap-1 text-xs font-medium text-cms-muted">
              Buscar por nombre
              <input type="search" name="q" defaultValue={query} maxLength={100} placeholder="Nombre del archivo…" className="cms-input" />
            </label>
            <label className="grid gap-1 text-xs font-medium text-cms-muted">
              Tipo
              <select name="type" defaultValue={type} className="cms-input">
                <option value="">Todos</option>
                <option value="image">Imágenes</option>
                <option value="pdf">PDF</option>
              </select>
            </label>
            <button type="submit" className="cms-btn-secondary">
              <Search className="h-4 w-4" />
              <span>Buscar</span>
            </button>
          </form>
        </div>

        {result.items.length === 0 ? (
          <div className="cms-card p-8 text-center">
            <Feedback state="empty" message={query || type ? "No se encontraron archivos con esos filtros." : "Todavía no hay archivos en tu biblioteca."} />
          </div>
        ) : (
          <ul className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item) => {
              const isImage = item.mime.startsWith("image/");
              return (
                <li key={item.id} className="cms-card flex min-w-0 flex-col overflow-hidden">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-cms-surface-alt border-b border-cms-border">
                    {isImage ? (
                      <img
                        src={`/api/admin/media/${item.id}/file`}
                        alt={item.alt ?? item.name}
                        /* código nuevo edizon */
                        className="h-full w-full object-contain p-2"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-cms-muted">
                        <FileText className="h-10 w-10 text-cms-action" />
                        <span className="text-xs font-semibold uppercase tracking-wide">Documento PDF</span>
                      </div>
                    )}
                  </div>
                  <div className="grid flex-1 gap-3 p-4">
                    <div className="min-w-0">
                      <a
                        className="block truncate text-sm font-semibold text-cms-text hover:text-cms-action hover:underline"
                        href={`/api/admin/media/${item.id}/file`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={item.name}
                      >
                        {item.name}
                      </a>
                      <p className="mt-0.5 text-xs text-cms-muted">
                        {isImage ? "Imagen" : "PDF"} · <time dateTime={item.createdAt}>{draftDate.format(new Date(item.createdAt))}</time>
                      </p>
                    </div>
                    {isImage && user.permissions.includes("media.write") && <DefaultAltForm id={item.id} alt={item.alt} />}
                    {user.permissions.includes("media.write") ? (
                      <div className="mt-auto space-y-2 border-t border-cms-border pt-2">
                        {/* código nuevo edizon */}
                        <MediaUsesButton id={item.id} />
                        <ArchiveMedia id={item.id} name={item.name} />
                      </div>
                    ) : (
                      <div className="mt-auto border-t border-cms-border pt-2">
                        <MediaUsesButton id={item.id} />
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {totalPages > 1 && (
          <nav aria-label="Páginas de archivos" className="flex items-center justify-between pt-2">
            {result.page > 1 ? <Link className="cms-btn-secondary" href={pageUrl(result.page - 1)}>Anterior</Link> : <span />}
            <p className="text-sm text-cms-muted">Página {result.page} de {totalPages}</p>
            {result.page < totalPages ? <Link className="cms-btn-secondary" href={pageUrl(result.page + 1)}>Siguiente</Link> : <span />}
          </nav>
        )}
      </section>
    </main>
  );
}
