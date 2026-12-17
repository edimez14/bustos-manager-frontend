// código nuevo edizon
import type { ReactNode } from "react";
import { StudioSidebarShell, type StudioDestination } from "../../components/nav/studio-sidebar-shell";
import { previewRenderer } from "../../features/preview/renderer-origin";
import { getAdminSession } from "../../lib/admin-session";

const destinations: (StudioDestination & { permission?: string })[] = [
  { href: "/", label: "Escritorio", group: "primary" },
  { href: "/estadisticas", label: "Estadísticas", group: "primary", permission: "content.read" },
  {
    href: "/articulos",
    label: "Blog y Artículos",
    group: "primary",
    permission: "content.read",
    subItems: [
      { href: "/articulos", label: "Todos los artículos" },
      { href: "/papelera", label: "Papelera" },
    ],
  },
  {
    href: "/paginas",
    label: "Páginas",
    group: "primary",
    permission: "content.read",
    subItems: [
      { href: "/paginas", label: "Todas las páginas" },
      { href: "/papelera", label: "Papelera" },
    ],
  },
  // código nuevo edizon
  {
    href: "/partes-globales",
    label: "Partes globales",
    group: "primary",
    permission: "settings.manage",
    subItems: [
      { href: "/partes-globales?tab=header", label: "Encabezado (Header)" },
      { href: "/partes-globales?tab=footer", label: "Pie de página (Footer)" },
      { href: "/partes-globales?tab=anuncios", label: "Anuncios" },
      { href: "/partes-globales?tab=formulario", label: "Formulario de contacto" },
    ],
  },
  {
    href: "/multimedia",
    label: "Imágenes",
    group: "primary",
    permission: "media.read",
    subItems: [
      { href: "/multimedia", label: "Biblioteca" },
      { href: "/multimedia/papelera", label: "Papelera" },
    ],
  },
  { href: "/contactos", label: "Contactos", group: "primary", permission: "contacts.read" },
  { href: "/ajustes", label: "Ajustes", group: "system", permission: "settings.manage" },
  { href: "/redirecciones", label: "Redirecciones", group: "system", permission: "seo.manage" },
  { href: "/usuarios", label: "Usuarios", group: "system", permission: "users.manage" },
  { href: "/actividad", label: "Actividad", group: "system", permission: "audit.read" },
  { href: "/papelera", label: "Papelera", group: "system", permission: "content.read" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { user } = await getAdminSession();
  const allowed: StudioDestination[] = destinations
    .filter(({ permission }) => !permission || user.permissions.includes(permission))
    .map(({ href, label, group, subItems }) => ({ href, label, group, subItems }));
  const siteOrigin = previewRenderer() ?? "http://127.0.0.1:3431";
  return (
    <>
      <a href="#contenido-gestor"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cms-surface focus:px-4 focus:py-3 focus:shadow-lg">
        Saltar al contenido
      </a>
      <StudioSidebarShell destinations={allowed} userName={user.displayName} siteOrigin={siteOrigin}>
        {children}
      </StudioSidebarShell>
    </>
  );
}
