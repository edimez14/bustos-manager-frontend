/*
Por qué te di este código: implementa una interfaz administrativa clara con ergonomía tipo WordPress (barra superior y menú lateral) aplicando reglas de diseño, contraste, tamaño táctil y adaptabilidad en los colores de Bustos Abogados.
Qué lógica usé: combina una barra superior sólida (+ Añadir, Ver sitio, usuario), un menú lateral espresso colapsable con submenús en escritorio y una barra de pestañas inferior accesible en móvil.
Por qué este enfoque: ofrece navegación rápida en computador sin saturar la vista y asegura botones cómodos de al menos 44px y textos legibles en celular, ocultando el marco en el editor visual en vivo.
Qué hace paso a paso: evalúa la ruta actual, muestra la barra superior y lateral o la hoja móvil "Más", y permite moverse entre Escritorio, Estadísticas, Entradas, Medios, Páginas, Contactos y Ajustes.
*/
"use client";

import Image from "next/image";
import Link from "next/link";
import favicon from "../../app/icon.png";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "next/navigation";
// código nuevo edizon
import { ContentLanguage, rememberLanguage } from "../../features/editor/content-language";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowRightLeft,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Home,
  Image as ImageIcon,
  Inbox,
  // código nuevo edizon
  LayoutTemplate,
  LogOut,
  MoreHorizontal,
  Pencil,
  Plus,
  Settings,
  Trash2,
  Users,
  X,
} from "lucide-react";

export type StudioDestination = {
  href: string;
  label: string;
  group: "primary" | "system";
  subItems?: { href: string; label: string }[];
};

const ICONS: Record<string, typeof Home> = {
  "/": Home,
  "/estadisticas": BarChart3,
  "/articulos": BookOpen,
  "/multimedia": ImageIcon,
  "/paginas": FileText,
  // código nuevo edizon
  "/partes-globales": LayoutTemplate,
  "/contactos": Inbox,
  "/ajustes": Settings,
  "/redirecciones": ArrowRightLeft,
  "/usuarios": Users,
  "/actividad": Activity,
  "/papelera": Trash2,
};

export function StudioSidebarShell({
  destinations,
  userName,
  siteOrigin,
  children,
}: {
  destinations: StudioDestination[];
  userName: string;
  siteOrigin: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [lang,setLang]=useState("");
  const params = useSearchParams();
  useEffect(()=>{
    const query=new URLSearchParams(location.search);
    const pref=query.get("locale")||query.get("idioma")||document.cookie.match(/(?:^|; )bustos_locale=(en|es)/)?.[1];
    setLang(pref==="en"?"en":"es");
  },[pathname,params]);
  const localized=(href:string)=>lang&&["/paginas","/articulos","/partes-globales"].includes(href)
    ? href+(href==="/partes-globales"?"?idioma=":"?locale=")+lang : href;
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  // código nuevo edizon
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const mobileShortLabels: Record<string, string> = {
    "/": "Inicio",
    "/estadisticas": "Métricas",
    "/paginas": "Páginas",
    "/articulos": "Blog",
  };

  useEffect(() => {
    if (!addMenuOpen && !mobileSheetOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (addMenuOpen) {
        setAddMenuOpen(false);
        addBtnRef.current?.focus();
      }
      if (mobileSheetOpen) {
        setMobileSheetOpen(false);
        moreBtnRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [addMenuOpen, mobileSheetOpen]);

  // código nuevo edizon
  const isVisualEditor = /^\/borradores\/[^/]+$/.test(pathname) || pathname === "/partes-globales";
  if (isVisualEditor) {
    // código nuevo edizon
    return <div id="contenido-gestor" tabIndex={-1} className="fixed inset-0 z-30 flex flex-col overflow-clip bg-cms-background">{children}</div>;
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch("/api/admin/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      router.replace("/acceso");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  const primaryItems = destinations.filter((d) => d.group === "primary");
  const systemItems = destinations.filter((d) => d.group === "system");

  const mobileTabHrefs = ["/", "/estadisticas", "/paginas", "/articulos"];
  const mobileTabs = mobileTabHrefs
    .map((href) => destinations.find((d) => d.href === href))
    .filter((item): item is StudioDestination => Boolean(item));
  const sheetItems = destinations.filter((d) => !mobileTabHrefs.includes(d.href));

  // código nuevo edizon
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-cms-background">
      {/* Slim WordPress-style Solid Top Admin Bar with 44px mobile targets */}
      <header className="sticky top-0 z-40 flex min-h-12 items-center justify-between border-b border-white/10 bg-cms-obsidian px-2 sm:px-3 text-[#ece7e2] lg:min-h-11">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 text-xs font-semibold text-white transition hover:bg-white/10 lg:min-h-8 lg:min-w-0"
          >
            <Image src={favicon} alt="" width={24} height={24} unoptimized className="size-5 shrink-0 rounded object-contain" />
            <span className="sr-only sm:not-sr-only">Bustos Abogados</span>
          </Link>

          {lang && <ContentLanguage locale={lang} onSwitch={async()=>{
            const next=lang==="en"?"es":"en";
            rememberLanguage(next);
            setLang(next);
            if(["/paginas","/articulos"].includes(pathname)) location.assign(pathname+"?locale="+next);
          }}/>}
          <a
            href={lang==="en"?new URL("/en",siteOrigin).href:siteOrigin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Ver sitio público"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#e6dfd9] transition hover:bg-white/10 hover:text-white lg:min-h-8 lg:min-w-0"
          >
            <ExternalLink className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
            <span className="hidden md:inline">Ver sitio</span>
          </a>

          <div className="relative">
            <button
              ref={addBtnRef}
              type="button"
              onClick={() => setAddMenuOpen((prev) => !prev)}
              aria-expanded={addMenuOpen}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[#e6dfd9] transition hover:bg-white/10 hover:text-white lg:min-h-8 lg:min-w-0"
            >
              <Plus className="h-4 w-4 text-cms-gold lg:h-3.5 lg:w-3.5" />
              <span>Añadir</span>
            </button>
            {addMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setAddMenuOpen(false)} />
                <div role="menu" aria-label="Crear contenido" className="absolute left-0 top-full z-50 mt-1 w-52 rounded-xl border border-white/10 bg-cms-espresso p-1.5 text-sm text-[#ece7e2] shadow-xl lg:w-48 lg:text-xs">
                  <Link
                    href="/paginas?crear=1#catalog-title"
                    onClick={() => setAddMenuOpen(false)}
                    className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-cms-action hover:text-white lg:min-h-9"
                  >
                    <FileText className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                    <span>Nueva página</span>
                  </Link>
                  <Link
                    href="/articulos?crear=1#catalog-title"
                    onClick={() => setAddMenuOpen(false)}
                    className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-cms-action hover:text-white lg:min-h-9"
                  >
                    <BookOpen className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                    <span>Nuevo artículo</span>
                  </Link>
                  <Link
                    href="/multimedia"
                    onClick={() => setAddMenuOpen(false)}
                    className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-cms-action hover:text-white lg:min-h-9"
                  >
                    <ImageIcon className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                    <span>Subir imagen</span>
                  </Link>
                </div>
              </>
            )}
          </div>

          <Link
            href="/paginas"
            className="hidden min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#e6dfd9] transition hover:bg-white/10 hover:text-white sm:inline-flex lg:min-h-8"
          >
            <Pencil className="h-3.5 w-3.5 text-cms-gold" />
            <span>Editar sitio</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-[#d4cdc7] sm:inline">Hola, {userName}</span>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#e6dfd9] transition hover:bg-white/10 hover:text-white disabled:opacity-50 lg:min-h-8 lg:min-w-0"
          >
            <LogOut className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* código nuevo edizon */}
        {/* Desktop Collapsible Espresso Sidebar pinned to viewport with independent scroll */}
        <aside
          className={`sticky top-11 hidden h-[calc(100dvh-2.75rem)] shrink-0 flex-col justify-between overflow-hidden border-r border-white/5 bg-cms-espresso text-[#d7d0ca] lg:flex ${
            collapsed ? "w-16" : "w-56"
          }`}
        >
          <div className="shrink-0 border-b border-white/10 p-2">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
              className="flex w-full items-center justify-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#d4cdc7] transition hover:bg-white/6 hover:text-white"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              {!collapsed && <span>Contraer menú</span>}
            </button>
          </div>
          <nav aria-label="Menú principal del gestor" className="min-h-0 flex-1 space-y-4 overflow-y-auto py-3">
            <ul className="space-y-0.5 px-2">
              {primaryItems.map((item) => {
                const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                const Icon = ICONS[item.href] ?? FileText;
                return (
                  <li key={item.href}>
                    <Link
                      href={localized(item.href)}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] 2xl:text-sm font-medium transition ${
                        active
                          ? "bg-cms-action text-white shadow-xs"
                          : "text-[#cfc8c2] hover:bg-white/6 hover:text-white"
                      } ${collapsed ? "justify-center" : ""}`}
                    >
                      {active && !collapsed && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-cms-gold" aria-hidden="true" />
                      )}
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {!collapsed && !!item.subItems?.length && (
                        <ChevronDown
                          aria-hidden="true"
                          className={`ml-auto h-4 w-4 shrink-0 transition-transform ${active ? "" : "-rotate-90"}`}
                        />
                      )}
                    </Link>
                    {active && !collapsed && item.subItems && item.subItems.length > 0 && (
                      <ul className="mt-1 space-y-0.5 border-l border-white/10 pl-3 ml-4">
                        {item.subItems.map((sub) => (
                          <li key={sub.href}>
                            <Link
                              href={localized(sub.href)}
                              className={`block rounded-md px-2 py-1.5 text-xs transition ${
                                pathname === sub.href ? "font-semibold text-cms-gold" : "text-[#d4cdc7] hover:text-white"
                              }`}
                            >
                              {sub.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>

            {systemItems.length > 0 && (
              <div className="border-t border-white/10 pt-3">
                <ul className="space-y-0.5 px-2">
                  {systemItems.map((item) => {
                    const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                    const Icon = ICONS[item.href] ?? Settings;
                    return (
                      <li key={item.href}>
                        <Link
                          href={localized(item.href)}
                          aria-current={active ? "page" : undefined}
                          title={collapsed ? item.label : undefined}
                          className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] 2xl:text-sm font-medium transition ${
                            active
                              ? "bg-cms-action text-white shadow-xs"
                              : "text-[#d4cdc7] hover:bg-white/6 hover:text-white"
                          } ${collapsed ? "justify-center" : ""}`}
                        >
                          {active && !collapsed && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-cms-gold" aria-hidden="true" />
                          )}
                          <Icon className="h-4 w-4 shrink-0" />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </nav>

        </aside>

        {/* Main Content Area */}
        <div id="contenido-gestor" tabIndex={-1} className="min-w-0 flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10">
          {children}
        </div>
      </div>

      {/* código nuevo edizon */}
      {/* Solid Accessible Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-cms-border-strong bg-cms-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(20,16,18,0.06)] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {mobileTabs.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            const Icon = ICONS[item.href] ?? FileText;
            return (
              <li key={item.href}>
                <Link
                  href={localized(item.href)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-1 border-t-2 px-1 py-1.5 text-[11px] font-semibold leading-tight transition ${
                    active
                      ? "border-cms-action bg-cms-action/5 text-cms-action"
                      : "border-transparent text-cms-muted hover:text-cms-text"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="max-w-full truncate">{mobileShortLabels[item.href] ?? item.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              ref={moreBtnRef}
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              aria-expanded={mobileSheetOpen}
              aria-label="Más opciones"
              className="flex min-h-14 w-full flex-col items-center justify-center gap-1 border-t-2 border-transparent px-1 py-1.5 text-[11px] font-semibold leading-tight text-cms-muted hover:text-cms-text"
            >
              <MoreHorizontal className="h-5 w-5" />
              <span>Más</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Mobile "Más" Slide-Over Sheet */}
      {mobileSheetOpen && (
        <div role="dialog" aria-modal="true" aria-label="Más opciones de navegación" className="fixed inset-0 z-50 flex items-end bg-black/40 lg:hidden">
          <div className="fixed inset-0" onClick={() => setMobileSheetOpen(false)} />
          <div className="relative z-10 w-full rounded-t-2xl border-t border-cms-border bg-cms-surface p-5 pb-[calc(2rem+env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-cms-border pb-3">
              <div>
                <p className="text-sm font-bold text-cms-text">Bustos Abogados</p>
                <p className="text-xs text-cms-muted">Sesión de {userName}</p>
              </div>
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMobileSheetOpen(false)}
                className="grid h-11 w-11 place-items-center rounded-full bg-cms-surface-alt text-cms-text"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2.5">
              {sheetItems.map((item) => {
                const Icon = ICONS[item.href] ?? FileText;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={localized(item.href)}
                      onClick={() => setMobileSheetOpen(false)}
                      className={`flex min-h-touch items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium ${
                        active
                          ? "border-cms-action bg-cms-action text-white"
                          : "border-cms-border bg-cms-surface-alt text-cms-text"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
              <li>
                <a
                  href={lang==="en"?new URL("/en",siteOrigin).href:siteOrigin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-touch items-center gap-2.5 rounded-xl border border-cms-border bg-cms-surface-alt px-3 py-2.5 text-sm font-medium text-cms-text"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" />
                  <span>Ver sitio</span>
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="flex min-h-touch w-full items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-cms-error"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Cerrar sesión</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
