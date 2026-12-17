// código nuevo edizon
import { Feedback } from "../../../components/feedback/feedback";
import { redirect } from "next/navigation";
import { adminGet } from "../../../lib/admin-api";

type ActivityPage = {
  items: { id: string; action: string; actor: string; createdAt: string; result: string }[];
  before: string | null;
};

const actions: Record<string, string> = {
  "user.invite": "Invitación creada",
  "user.update": "Cuenta actualizada",
  "session.login": "Inicio de sesión",
  "password.reset": "Contraseña restablecida",
  // código nuevo edizon
  "contacts.status": "Estado de consulta actualizado",
  "contacts.delete": "Consulta eliminada",
  "contacts.retention.hold": "Retención de consulta activada",
  "contacts.retention.release": "Retención de consulta liberada",
  "contacts.retention.expire": "Consulta expirada por retención",
  "contacts.export": "Consultas exportadas (CSV)",
  "contacts.report": "Reporte de consultas generado",
  "content.draft.create": "Borrador creado",
  "content.meta.update": "Título o notas actualizados",
  "content.publish": "Revisión publicada",
  "content.schedule": "Publicación programada",
  "content.schedule.cancel": "Programación cancelada",
  "content.schedule.publish": "Publicación programada ejecutada",
  "content.schedule.publish-late": "Publicación programada completada con retraso",
  "content.schedule.retry": "Reintento de publicación programada",
  "content.schedule.failed": "Error en publicación programada",
  "content.seo.basic": "SEO básico actualizado",
  "content.seo.advanced": "SEO avanzado actualizado",
  "content.archive": "Contenido enviado a papelera",
  "content.restore": "Contenido restaurado",
  "content.purge": "Contenido eliminado definitivamente",
  "content.restore-draft": "Versión anterior restaurada",
  "content.route.reserve": "Ruta URL reservada",
  "content.article.slug": "Enlace del artículo actualizado",
  "content.article.duplicate": "Artículo duplicado",
  "content.author.assign": "Autor asignado",
  "content.taxonomy.assign": "Categorías y etiquetas actualizadas",
  "taxonomy.create": "Categoría o etiqueta creada",
  "taxonomy.update": "Categoría o etiqueta actualizada",
  "taxonomy.delete": "Categoría o etiqueta eliminada",
  "content.import.wordpress": "Artículos importados desde WordPress",
  "content.preset.create": "Plantilla propia guardada",
  "content.preset.apply": "Plantilla aplicada",
  "content.preset.rename": "Plantilla renombrada",
  "content.preset.remove": "Plantilla eliminada",
  "content.block.update": "Bloque actualizado",
  "content.block.add": "Bloque añadido",
  "content.block.duplicate": "Bloque duplicado",
  "content.block.move": "Bloque movido",
  "content.block.visibility": "Visibilidad de bloque cambiada",
  "content.block.remove": "Bloque retirado del borrador",
  "media.upload": "Carga de archivo",
  "media.archive": "Archivo enviado a papelera",
  "media.restore": "Archivo restaurado",
  "media.purge.request": "Eliminación definitiva programada",
  "media.purge.complete": "Archivo eliminado definitivamente",
  "seo.redirect.save": "Redirección SEO creada",
  "seo.redirect.update": "Redirección SEO actualizada",
  "seo.redirect.delete": "Redirección SEO eliminada",
  "settings.navigation.save": "Menú de navegación guardado",
  "settings.globalParts.save": "Partes globales guardadas",
};
const results: Record<string, string> = { success: "Completada", denied: "Denegada", failed: "Fallida" };
const formatDate = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota",
});

export default async function Activity({ searchParams }: { searchParams: Promise<{ before?: string }> }) {
  const { before } = await searchParams;
  const query = before ? `?before=${encodeURIComponent(before)}` : "";
  const response = await adminGet(`/api/admin/activity${query}`, "audit.read");
  if (response.status === 400) redirect("/actividad");
  if (!response.ok) throw new Error("No se pudo consultar la actividad");

  const { items, before: next } = await response.json() as ActivityPage;
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-cms-text">Registro de actividad</h1>
        <p className="mt-1 text-sm text-cms-muted">Historial reciente de cambios realizados en el gestor.</p>
      </div>
      {items.length === 0 ? (
        <div className="cms-card p-8 text-center">
          <Feedback state="empty" message="No hay actividad para mostrar." />
        </div>
      ) : (
        <ul className="cms-card divide-y divide-cms-border px-5">
          {items.map((item) => (
            <li className="grid gap-1 py-3.5 text-sm md:grid-cols-2" key={item.id}>
              <strong className="text-cms-text">{actions[item.action] ?? item.action}</strong>
              <time className="text-xs text-cms-muted md:text-right" dateTime={item.createdAt}>{formatDate.format(new Date(item.createdAt))}</time>
              <p className="text-xs text-cms-muted">{item.actor}</p>
              <p className="text-xs font-medium text-cms-text md:text-right">{results[item.result] ?? item.result}</p>
            </li>
          ))}
        </ul>
      )}
      {next && <a className="cms-btn-secondary w-fit" href={`/actividad?before=${next}`}>Ver actividad anterior</a>}
    </main>
  );
}
