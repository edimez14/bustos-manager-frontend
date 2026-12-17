// código nuevo edizon
import { ContactExports } from "../../../features/contacts/contact-exports";
import { getAdminSession } from "../../../lib/admin-session";
import Link from "next/link";
import { Eye, Search } from "lucide-react";
import { adminGet } from "../../../lib/admin-api";
import { draftDate } from "../../../lib/drafts";
import { contactStates, type ContactState } from "../../../features/contacts/contact-labels";
import { Feedback } from "../../../components/feedback/feedback";

const statusBadge: Record<ContactState, string> = {
  NEW: "bg-amber-50 text-amber-900 ring-amber-200",
  IN_PROGRESS: "bg-sky-50 text-sky-900 ring-sky-200",
  CLOSED: "bg-emerald-50 text-emerald-900 ring-emerald-200",
};

type Listing = {
  items: { id: string; name: string; topic: string | null; status: ContactState; createdAt: string }[];
  topics: string[];
  page: number;
  pageSize: number;
  total: number;
};

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const request = await searchParams;
  const filters = new URLSearchParams();
  for (const key of ["q", "topic", "status", "from", "through"]) {
    const value = request[key];
    if (typeof value === "string" && value) filters.set(key, value);
  }
  const query = new URLSearchParams(filters);
  if (typeof request.page === "string" && /^[1-9]\d{0,5}$/.test(request.page)) query.set("page", request.page);
  const response = await adminGet(`/api/admin/contacts?${query}`, "contacts.read");
  if (response.status === 400) return (
    <main className="mx-auto max-w-6xl space-y-4 px-5 py-8 lg:px-8">
      <h1 className="text-2xl font-bold text-cms-text">Contactos</h1>
      <Feedback state="error" message="Revisa los filtros de la bandeja." />
      <Link href="/contactos" className="cms-btn-secondary">Limpiar filtros</Link>
    </main>
  );
  if (!response.ok) throw new Error("No se pudieron consultar los contactos");
  const { items, topics, page, pageSize, total } = await response.json() as Listing;
  const { user } = await getAdminSession();
  const canExport = user.permissions.includes("contacts.export");
  function url(target: number) {
    const next = new URLSearchParams(filters);
    if (target > 1) next.set("page", String(target));
    return next.size ? `/contactos?${next}` : "/contactos";
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-cms-text">Bandeja de contactos</h1>
          <p className="mt-1 text-sm text-cms-muted">
            Consultas enviadas desde los formularios del sitio web ({total} {total === 1 ? "registro" : "registros"}).
          </p>
        </div>
        {canExport && <ContactExports filters={Object.fromEntries(filters)} />}
      </div>

      <form action="/contactos" className="cms-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <label className="grid min-w-0 gap-1 text-xs font-medium text-cms-muted lg:col-span-2">
          Nombre o correo
          <input name="q" type="search" maxLength={120} placeholder="Buscar…" defaultValue={filters.get("q") ?? ""} className="cms-input" />
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-medium text-cms-muted">
          Estado
          <select name="status" defaultValue={filters.get("status") ?? ""} className="cms-input">
            <option value="">Todos</option>
            {Object.entries(contactStates).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-medium text-cms-muted">
          Tema
          <select name="topic" defaultValue={filters.get("topic") ?? ""} className="cms-input">
            <option value="">Todos</option>
            {topics.map((topic) => <option value={topic} key={topic}>{topic}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-medium text-cms-muted">
          Desde
          <input type="date" name="from" defaultValue={filters.get("from") ?? ""} className="cms-input" />
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-medium text-cms-muted">
          Hasta
          <input type="date" name="through" defaultValue={filters.get("through") ?? ""} className="cms-input" />
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-6">
          <button type="submit" className="cms-btn-secondary">
            <Search className="h-4 w-4" />
            <span>Filtrar contactos</span>
          </button>
          {filters.size > 0 && <Link href="/contactos" className="text-xs font-semibold text-cms-action underline">Limpiar filtros</Link>}
        </div>
      </form>

      {items.length ? (
        <ul className="grid gap-3">
          {items.map((item) => (
            <li className="cms-card flex flex-wrap items-center justify-between gap-4 p-4 transition hover:border-cms-action/60" key={item.id}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {canExport && (
                  <label className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-cms-border bg-cms-surface-alt">
                    <input type="checkbox" form="contact-export" name="contact-id" value={item.id} aria-label={`Seleccionar consulta de ${item.name}`} />
                  </label>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${statusBadge[item.status]}`}>
                      {contactStates[item.status]}
                    </span>
                    {item.topic && (
                      <span className="rounded-md bg-cms-surface-alt px-2 py-0.5 text-[11px] font-medium text-cms-text ring-1 ring-cms-border [overflow-wrap:anywhere]">
                        {item.topic}
                      </span>
                    )}
                    <span className="text-xs text-cms-muted">
                      <time dateTime={item.createdAt}>{draftDate.format(new Date(item.createdAt))}</time>
                    </span>
                  </div>
                  <Link href={`/contactos/${encodeURIComponent(item.id)}?volver=${encodeURIComponent(url(page))}`}
                    className="mt-1.5 block truncate text-sm font-bold text-cms-text hover:text-cms-action">
                    {item.name}
                  </Link>
                </div>
              </div>
              <Link href={`/contactos/${encodeURIComponent(item.id)}?volver=${encodeURIComponent(url(page))}`}
                className="cms-btn-secondary shrink-0 text-xs">
                <Eye className="h-3.5 w-3.5" />
                <span>Ver consulta</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="cms-card p-8 text-center">
          <Feedback state="empty" message="No hay consultas que coincidan con los filtros." />
        </div>
      )}

      {(page > 1 || page * pageSize < total) && (
        <nav aria-label="Páginas de contactos" className="flex items-center justify-between pt-2">
          {page > 1 ? <Link className="cms-btn-secondary" href={url(page - 1)}>Anterior</Link> : <span />}
          <p className="text-sm text-cms-muted">Página {page}</p>
          {page * pageSize < total ? <Link className="cms-btn-secondary" href={url(page + 1)}>Siguiente</Link> : <span />}
        </nav>
      )}
    </main>
  );
}
