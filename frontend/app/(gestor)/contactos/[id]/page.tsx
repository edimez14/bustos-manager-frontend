// código nuevo edizon
import { ContactPrivacy } from "../../../../features/contacts/contact-privacy";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { adminGet } from "../../../../lib/admin-api";
import { getAdminSession } from "../../../../lib/admin-session";
import { draftDate } from "../../../../lib/drafts";
import { contactStates, type ContactState } from "../../../../features/contacts/contact-labels";
import { ContactStatus } from "../../../../features/contacts/contact-status";

type Contact = {
  id: string; name: string; email: string; phone?: string; country?: string; topic?: string;
  message: string; noticeVersion: string; retentionHold: boolean; createdAt: string; status: ContactState; version: string;
  events: { id: string; status: ContactState; createdAt: string; actor: string | null }[];
};

export default async function ContactPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ volver?: string }>;
}) {
  const { id } = await params;
  const { volver } = await searchParams;
  const back = typeof volver === "string" && /^\/contactos(?:\?[a-zA-Z0-9_%&=+.-]*)?$/.test(volver) ? volver : "/contactos";
  const response = await adminGet(`/api/admin/contacts/${encodeURIComponent(id)}`, "contacts.read");
  if (response.status === 400) notFound();
  if (!response.ok) throw new Error("No se pudo consultar el contacto");
  const item = await response.json() as Contact;
  const { user } = await getAdminSession();
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-8 lg:px-8 [overflow-wrap:anywhere]">
      <Link href={back} className="cms-btn-secondary w-fit text-xs">
        <ArrowLeft className="h-4 w-4" />
        <span>Volver a Contactos</span>
      </Link>
      <div className="cms-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cms-border pb-4">
          <div>
            <h1 className="text-2xl font-bold text-cms-text">{item.name}</h1>
            <p className="text-sm text-cms-muted">{item.email}</p>
          </div>
          <span className="rounded-full bg-cms-surface-alt px-3 py-1 text-xs font-semibold text-cms-action ring-1 ring-cms-border">
            {contactStates[item.status]}
          </span>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {item.phone && <div><dt className="text-xs font-semibold text-cms-muted">Teléfono</dt><dd>{item.phone}</dd></div>}
          {item.country && <div><dt className="text-xs font-semibold text-cms-muted">País</dt><dd>{item.country}</dd></div>}
          {item.topic && <div><dt className="text-xs font-semibold text-cms-muted">Tema</dt><dd>{item.topic}</dd></div>}
          <div><dt className="text-xs font-semibold text-cms-muted">Recibido</dt><dd><time dateTime={item.createdAt}>{draftDate.format(new Date(item.createdAt))}</time></dd></div>
          <div><dt className="text-xs font-semibold text-cms-muted">Aviso aceptado</dt><dd>{item.noticeVersion}</dd></div>
        </dl>
        <section className="space-y-2 rounded-xl bg-cms-surface-alt p-4 ring-1 ring-cms-border" aria-labelledby="contact-message">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cms-muted" id="contact-message">Mensaje</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-cms-text">{item.message}</p>
        </section>
      </div>

      {user.permissions.includes("contacts.write") && (
        <div className="cms-card p-5">
          <ContactStatus id={id} current={item.status} version={item.version} />
        </div>
      )}

      <section className="cms-card space-y-3 p-5" aria-labelledby="contact-history">
        <h2 id="contact-history" className="text-base font-bold text-cms-text">Historial de seguimiento</h2>
        {item.events.length ? (
          <ol className="divide-y divide-cms-border text-sm">
            {item.events.map((event) => (
              <li className="flex flex-wrap items-center justify-between gap-2 py-2.5" key={event.id}>
                <span className="font-medium text-cms-text">{contactStates[event.status]} · {event.actor ?? "Formulario"}</span>
                <time className="text-xs text-cms-muted" dateTime={event.createdAt}>{draftDate.format(new Date(event.createdAt))}</time>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm text-cms-muted">Aún no hay cambios registrados.</p>}
      </section>

      {user.permissions.includes("contacts.remove") && (
        <div className="cms-card p-5">
          <ContactPrivacy id={id} hold={item.retentionHold} />
        </div>
      )}
    </main>
  );
}
