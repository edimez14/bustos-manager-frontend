/*
Por qué te di este código: provee la barra contextual superior estilo Canva para editar directamente cada pieza del Encabezado (botones, enlaces, desplegables, botón principal, logo, barra superior y menú móvil) al seleccionarla sobre el lienzo.
Qué lógica usé: recibe el destino seleccionado (GlobalSelectionTarget) y la configuración HeaderConfig actual, mostrando únicamente los controles de esa pieza sin saturar la pantalla ni obligar a buscar en formularios largos.
Por qué este enfoque: replica la experiencia directa de Canva para el componente global Header, permitiendo cambiar texto, destino, icono, nueva pestaña, colores y abrir desplegables en el lienzo sin navegar.
Qué hace paso a paso: detecta qué zona del Header está activa, renderiza sus campos en una fila limpia en paleta Bustos y actualiza HeaderConfig en vivo hacia el lienzo.
*/
"use client";

import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import { ICON_OPTIONS } from "../editor/section-builder-types";
import { type OpenMediaModalFn } from "../editor/section-elements-canva-inspector";
import { BUSTOS_DEFAULT_MENU, type GlobalNavItem, type HeaderConfig, type PageRouteOption } from "./global-header-editor";

export type GlobalSelectionTarget =
  | { kind: "topbar"; label: string }
  | { kind: "logo"; label: string }
  | { kind: "header-bg"; label: string }
  | { kind: "cta"; label: string }
  | { kind: "mobile-menu"; label: string }
  | { kind: "nav-item"; index: number; label: string }
  | { kind: "nav-child"; parentIndex: number; childIndex: number; label: string }
  | { kind: "footer"; label: string };

// Qué hace: renderiza la barra contextual superior con herramientas específicas según el elemento del Header seleccionado.
// Para qué: que al tocar un botón, desplegable, logo, barra superior o CTA en el lienzo aparezcan sus opciones arriba como en Canva.
// Pasos: evalúa target.kind, garantiza que existan ítems editables cargando BUSTOS_DEFAULT_MENU si hace falta y aplica cambios con onChange.
// Cómo cambiarla: agrega nuevas ramas condicionales si incorporas más zonas editables en el encabezado.
export function GlobalHeaderCanvaContextualToolbar({
  value,
  defaultMenu = BUSTOS_DEFAULT_MENU,
  target,
  pageOptions,
  canReadMedia,
  viewport,
  forcedSubmenuIndex,
  forcedMobileOpen,
  onToggleForcedSubmenu,
  onToggleForcedMobile,
  onSelectTarget,
  onOpenImagePicker,
  onChange,
}: {
  value: HeaderConfig;
  defaultMenu?: GlobalNavItem[];
  target: GlobalSelectionTarget | null;
  pageOptions: PageRouteOption[];
  canReadMedia: boolean;
  viewport: "desktop" | "mobile";
  forcedSubmenuIndex: number | null;
  forcedMobileOpen: boolean;
  onToggleForcedSubmenu: (index: number | null) => void;
  onToggleForcedMobile: (open: boolean) => void;
  onSelectTarget: (next: GlobalSelectionTarget | null) => void;
  onOpenImagePicker: OpenMediaModalFn;
  onChange: (next: HeaderConfig) => void;
}) {
  const patch = (partial: Partial<HeaderConfig>) => onChange({ ...value, ...partial });
  const editableItems: GlobalNavItem[] = value.items?.length ? value.items : defaultMenu;
  const mobile = value.mobile ?? {};

  const updateItems = (nextItems: GlobalNavItem[]) => {
    patch({ items: nextItems });
  };

  if (target?.kind === "nav-item") {
    const idx = target.index;
    const item = editableItems[idx];
    if (!item) return null;
    const hasChildren = Boolean(item.children?.length);
    const isDropdownOpen = forcedSubmenuIndex === idx;

    return (
      <div className="flex flex-wrap items-center gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 text-xs">
        <span className="rounded-md bg-[#690e13]/10 px-2 py-1 font-bold text-[#690e13]">
          Botón menú #{idx + 1}
        </span>

        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Texto</span>
          <input
            type="text"
            value={item.label}
            onChange={(e) =>
              updateItems(editableItems.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)))
            }
            className="h-8 w-36 rounded-lg border border-cms-border bg-white px-2 text-xs font-semibold text-cms-text"
          />
        </label>

        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Enlace</span>
          <input
            type="text"
            value={item.href}
            placeholder="/ruta o https://..."
            onChange={(e) =>
              updateItems(editableItems.map((row, i) => (i === idx ? { ...row, href: e.target.value } : row)))
            }
            className="h-8 w-40 rounded-lg border border-cms-border bg-white px-2 text-xs text-cms-text"
          />
        </label>

        {pageOptions.length > 0 && (
          <select
            aria-label="Elegir página de destino"
            value=""
            onChange={(e) => {
              if (!e.target.value) return;
              updateItems(editableItems.map((row, i) => (i === idx ? { ...row, href: e.target.value } : row)));
            }}
            className="h-8 rounded-lg border border-cms-border bg-white px-2 text-xs text-cms-text"
          >
            <option value="">Ir a página…</option>
            {pageOptions.map((opt) => (
              <option key={opt.path} value={opt.path}>{opt.title}</option>
            ))}
          </select>
        )}

        <select
          aria-label="Icono del botón"
          value={item.icon ?? ""}
          onChange={(e) =>
            updateItems(editableItems.map((row, i) => (i === idx ? { ...row, icon: e.target.value || undefined } : row)))
          }
          className="h-8 rounded-lg border border-cms-border bg-white px-2 text-xs text-cms-text"
        >
          <option value="">Sin icono</option>
          {ICON_OPTIONS.map((ic) => (
            <option key={ic.value} value={ic.value}>{ic.label}</option>
          ))}
        </select>

        <label className="inline-flex h-8 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2 font-semibold text-cms-text">
          <input
            type="checkbox"
            checked={Boolean(item.openInNewTab)}
            onChange={(e) =>
              updateItems(editableItems.map((row, i) => (i === idx ? { ...row, openInNewTab: e.target.checked } : row)))
            }
          />
          <span>Nueva pestaña</span>
        </label>

        <button
          type="button"
          onClick={() => {
            const nextChildren = [...(item.children ?? []), { label: "Nueva opción", href: "/" }];
            updateItems(editableItems.map((row, i) => (i === idx ? { ...row, children: nextChildren } : row)));
            onToggleForcedSubmenu(idx);
          }}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 font-semibold text-cms-text hover:border-cms-action"
        >
          <Plus className="h-3.5 w-3.5 text-cms-action" />
          <span>+ Sub-enlace</span>
        </button>

        {hasChildren && (
          <button
            type="button"
            aria-pressed={isDropdownOpen}
            onClick={() => onToggleForcedSubmenu(isDropdownOpen ? null : idx)}
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 font-semibold transition ${
              isDropdownOpen
                ? "border-cms-action bg-cms-action text-white"
                : "border-cms-border bg-white text-cms-text hover:border-cms-action"
            }`}
          >
            <ChevronDown className={`h-3.5 w-3.5 transition ${isDropdownOpen ? "rotate-180" : ""}`} />
            <span>{isDropdownOpen ? "Cerrar desplegable" : `Editar desplegable (${item.children?.length ?? 0})`}</span>
          </button>
        )}

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            title="Mover a la izquierda"
            disabled={idx === 0}
            onClick={() => {
              const next = [...editableItems];
              [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
              updateItems(next);
              onSelectTarget({ kind: "nav-item", index: idx - 1, label: `Botón menú · ${item.label}` });
            }}
            className="grid h-8 w-8 place-items-center rounded-lg border border-cms-border bg-white disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Mover a la derecha"
            disabled={idx === editableItems.length - 1}
            onClick={() => {
              const next = [...editableItems];
              [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
              updateItems(next);
              onSelectTarget({ kind: "nav-item", index: idx + 1, label: `Botón menú · ${item.label}` });
            }}
            className="grid h-8 w-8 place-items-center rounded-lg border border-cms-border bg-white disabled:opacity-35"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Eliminar botón"
            onClick={() => {
              updateItems(editableItems.filter((_, i) => i !== idx));
              onToggleForcedSubmenu(null);
              onSelectTarget(null);
            }}
            className="grid h-8 w-8 place-items-center rounded-lg border border-red-200 bg-white text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (target?.kind === "nav-child") {
    const pIdx = target.parentIndex;
    const cIdx = target.childIndex;
    const parent = editableItems[pIdx];
    const child = parent?.children?.[cIdx];
    if (!parent || !child) return null;

    const patchChild = (partial: Partial<NonNullable<GlobalNavItem["children"]>[number]>) => {
      const nextChildren = (parent.children ?? []).map((row, i) => (i === cIdx ? { ...row, ...partial } : row));
      updateItems(editableItems.map((row, i) => (i === pIdx ? { ...row, children: nextChildren } : row)));
    };

    return (
      <div className="flex flex-wrap items-center gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 text-xs">
        <button
          type="button"
          onClick={() => onSelectTarget({ kind: "nav-item", index: pIdx, label: `Botón menú · ${parent.label}` })}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2 font-semibold text-cms-text hover:border-cms-action"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{parent.label}</span>
        </button>

        <span className="rounded-md bg-[#690e13]/10 px-2 py-1 font-bold text-[#690e13]">
          Sub-enlace #{cIdx + 1}
        </span>

        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Texto</span>
          <input
            type="text"
            value={child.label}
            onChange={(e) => patchChild({ label: e.target.value })}
            className="h-8 w-40 rounded-lg border border-cms-border bg-white px-2 text-xs font-semibold text-cms-text"
          />
        </label>

        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Enlace</span>
          <input
            type="text"
            value={child.href}
            onChange={(e) => patchChild({ href: e.target.value })}
            className="h-8 w-44 rounded-lg border border-cms-border bg-white px-2 text-xs text-cms-text"
          />
        </label>

        {pageOptions.length > 0 && (
          <select
            aria-label="Elegir página del sub-enlace"
            value=""
            onChange={(e) => {
              if (e.target.value) patchChild({ href: e.target.value });
            }}
            className="h-8 rounded-lg border border-cms-border bg-white px-2 text-xs text-cms-text"
          >
            <option value="">Ir a página…</option>
            {pageOptions.map((opt) => (
              <option key={opt.path} value={opt.path}>{opt.title}</option>
            ))}
          </select>
        )}

        <select
          aria-label="Icono del sub-enlace"
          value={child.icon ?? ""}
          onChange={(e) => patchChild({ icon: e.target.value || undefined })}
          className="h-8 rounded-lg border border-cms-border bg-white px-2 text-xs text-cms-text"
        >
          <option value="">Sin icono</option>
          {ICON_OPTIONS.map((ic) => (
            <option key={ic.value} value={ic.value}>{ic.label}</option>
          ))}
        </select>

        <label className="inline-flex h-8 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2 font-semibold text-cms-text">
          <input
            type="checkbox"
            checked={Boolean(child.openInNewTab)}
            onChange={(e) => patchChild({ openInNewTab: e.target.checked })}
          />
          <span>Nueva pestaña</span>
        </label>

        <button
          type="button"
          title="Quitar sub-enlace"
          onClick={() => {
            const nextChildren = (parent.children ?? []).filter((_, i) => i !== cIdx);
            updateItems(editableItems.map((row, i) => (i === pIdx ? { ...row, children: nextChildren } : row)));
            onSelectTarget({ kind: "nav-item", index: pIdx, label: `Botón menú · ${parent.label}` });
          }}
          className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 font-semibold text-red-700 hover:bg-red-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Quitar</span>
        </button>
      </div>
    );
  }

  if (target?.kind === "cta") {
    const isMobile = viewport === "mobile";
    const cta = isMobile ? mobile : value;
    const changeButton = (change: Pick<HeaderConfig, "ctaLabel" | "ctaHref" | "ctaVisible">) =>
      patch(isMobile ? { mobile: { ...mobile, ...change } } : change);
    return (
      <div className="flex flex-wrap items-center gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 text-xs">
        <span className="rounded-md bg-[#690e13]/10 px-2 py-1 font-bold text-[#690e13]">{isMobile ? "Botón del menú móvil" : "Botón principal"}</span>
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Texto</span>
          <input
            type="text"
            value={cta.ctaLabel ?? ""}
            placeholder={isMobile ? value.ctaLabel || "Contacto" : "Hablemos"}
            onChange={(e) => changeButton({ ctaLabel: e.target.value })}
            className="h-8 w-36 rounded-lg border border-cms-border bg-white px-2 text-xs font-semibold text-cms-text"
          />
        </label>
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Acción / Enlace</span>
          <input
            type="text"
            value={cta.ctaHref ?? ""}
            placeholder={isMobile ? value.ctaHref || "/contacto" : "/contacto"}
            onChange={(e) => changeButton({ ctaHref: e.target.value })}
            className="h-8 w-40 rounded-lg border border-cms-border bg-white px-2 text-xs text-cms-text"
          />
        </label>
        {pageOptions.length > 0 && (
          <select
            aria-label="Página destino del botón"
            value=""
            onChange={(e) => {
              if (e.target.value) changeButton({ ctaHref: e.target.value });
            }}
            className="h-8 rounded-lg border border-cms-border bg-white px-2 text-xs text-cms-text"
          >
            <option value="">Ir a página…</option>
            {pageOptions.map((opt) => (
              <option key={opt.path} value={opt.path}>{opt.title}</option>
            ))}
          </select>
        )}
        {!isMobile && <>
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Fondo</span>
          <input
            type="color"
            value={value.ctaBg || "#690e13"}
            onChange={(e) => patch({ ctaBg: e.target.value })}
            className="h-8 w-9 rounded border border-cms-border"
          />
        </label>
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Texto</span>
          <input
            type="color"
            value={value.ctaColor || "#ffffff"}
            onChange={(e) => patch({ ctaColor: e.target.value })}
            className="h-8 w-9 rounded border border-cms-border"
          />
        </label>
        </>}
        <button
          type="button"
          onClick={() => changeButton({ ctaVisible: cta.ctaVisible === false })}
          className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2.5 font-semibold text-cms-text"
        >
          {cta.ctaVisible === false ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span>{cta.ctaVisible === false ? "Mostrar botón" : "Ocultar botón"}</span>
        </button>
      </div>
    );
  }

  if (target?.kind === "logo") {
    return (
      <div className="flex flex-wrap items-center gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 text-xs">
        <span className="rounded-md bg-[#690e13]/10 px-2 py-1 font-bold text-[#690e13]">Logotipo</span>
        {canReadMedia && (
          <button
            type="button"
            onClick={() =>
              onOpenImagePicker(value.logoId ?? undefined, (sel) =>
                patch({ logoId: sel.mediaId, ...(sel.alt ? { logoAlt: sel.alt } : {}) }),
              )
            }
            className="cms-btn-secondary h-8 px-3 text-xs"
          >
            <ImageIcon className="h-3.5 w-3.5 text-cms-action" />
            <span>{value.logoId ? "Cambiar logotipo" : "Elegir o subir logotipo"}</span>
          </button>
        )}
        <label className="flex items-center gap-2 font-semibold text-cms-muted">
          <span>Alto ({value.logoHeightPx ? `${value.logoHeightPx} px` : "automático"})</span>
          <input
            type="range"
            className="accent-cms-action"
            min={24}
            max={120}
            value={value.logoHeightPx ?? 76}
            onChange={(e) => patch({ logoHeightPx: Number(e.target.value) })}
          />
        </label>
        <label className="flex items-center gap-2 font-semibold text-cms-muted">
          Texto alternativo
          <input className="h-8 rounded-lg border border-cms-border px-2" maxLength={250}
            placeholder="Bustos Abogados" value={value.logoAlt ?? ""}
            onChange={e => patch({ logoAlt: e.target.value })} />
        </label>
        {value.logoId && (
          <button
            type="button"
            onClick={() => patch({ logoId: null, logoAlt: "" })}
            className="ml-auto inline-flex h-8 items-center rounded-lg border border-red-200 bg-white px-2.5 font-semibold text-red-700 hover:bg-red-50"
          >
            Restaurar logo original
          </button>
        )}
      </div>
    );
  }

  if (target?.kind === "topbar") {
    return (
      <div className="flex flex-wrap items-center gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 text-xs">
        <span className="rounded-md bg-[#690e13]/10 px-2 py-1 font-bold text-[#690e13]">Barra superior</span>
        <label className="inline-flex h-8 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2 font-semibold">
          <input
            type="checkbox"
            checked={value.showTopbar !== false}
            onChange={(e) => patch({ showTopbar: e.target.checked })}
          />
          <span>Visible</span>
        </label>
        <label className="inline-flex h-8 items-center gap-1 rounded-lg border border-cms-border bg-cms-surface-alt px-2 font-semibold">
          <input
            type="checkbox"
            checked={value.showLanguageSwitch !== false}
            onChange={(e) => patch({ showLanguageSwitch: e.target.checked })}
          />
          <span>ES / EN</span>
        </label>
        <input
          type="text"
          placeholder="Enlace de sedes" aria-label="Enlace de sedes" value={value.topbarLocationHref??""} onChange={e=>patch({topbarLocationHref:e.target.value})} className="cms-input !w-44"/>
        <input type="text"
          placeholder="Sedes"
          value={value.topbarLocationText ?? ""}
          onChange={(e) => patch({ topbarLocationText: e.target.value })}
          className="h-8 w-40 rounded-lg border border-cms-border bg-white px-2 text-xs"
        />
        <input
          type="text"
          placeholder="Teléfono"
          value={value.topbarPhone ?? ""}
          onChange={(e) => patch({ topbarPhone: e.target.value })}
          className="h-8 w-36 rounded-lg border border-cms-border bg-white px-2 text-xs"
        />
        <input
          type="email"
          placeholder="Correo"
          value={value.topbarEmail ?? ""}
          onChange={(e) => patch({ topbarEmail: e.target.value })}
          className="h-8 w-44 rounded-lg border border-cms-border bg-white px-2 text-xs"
        />
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Fondo</span>
          <input
            type="color"
            value={value.topbarBg || "#201915"}
            onChange={(e) => patch({ topbarBg: e.target.value })}
            className="h-8 w-9 rounded border border-cms-border"
          />
        </label>
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Texto</span>
          <input
            type="color"
            value={value.topbarText || "#f5efe6"}
            onChange={(e) => patch({ topbarText: e.target.value })}
            className="h-8 w-9 rounded border border-cms-border"
          />
        </label>
      </div>
    );
  }

  // Barra por defecto cuando se selecciona el fondo del Header, menú móvil o aún no hay elemento seleccionado
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-cms-border bg-cms-surface px-3 py-2 text-xs">
      <span className="rounded-md bg-[#201915] px-2 py-1 font-bold text-[#fbf8f3]">
        Encabezado (Header)
      </span>
      <span className="text-cms-muted">
        Haz clic en cualquier botón, enlace, logo o barra superior del lienzo para editarlo directo (doble clic para cambiar texto).
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Fondo</span>
          <input
            type="color"
            value={value.headerBg || "#fbf7f0"}
            onChange={(e) => patch({ headerBg: e.target.value })}
            className="h-8 w-9 rounded border border-cms-border"
          />
        </label>
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Enlaces</span>
          <input
            type="color"
            value={value.headerText || "#201915"}
            onChange={(e) => patch({ headerText: e.target.value })}
            className="h-8 w-9 rounded border border-cms-border"
          />
        </label>
        <label className="flex items-center gap-1 font-semibold text-cms-muted">
          <span>Acento</span>
          <input
            type="color"
            value={value.accentColor || "#690e13"}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="h-8 w-9 rounded border border-cms-border"
          />
        </label>
        {viewport === "mobile" && (
          <>
            <select
              aria-label="Estilo menú móvil"
              value={mobile.style ?? "dropdown"}
              onChange={(e) =>
                patch({ mobile: { ...mobile, style: e.target.value as "dropdown" | "drawer" | "fullscreen" } })
              }
              className="h-8 rounded-lg border border-cms-border bg-white px-2 text-xs font-semibold text-cms-text"
            >
              <option value="dropdown">Móvil: Desplegable</option>
              <option value="drawer">Móvil: Cajón lateral</option>
              <option value="fullscreen">Móvil: Pantalla completa</option>
            </select>
            <button
              type="button"
              aria-pressed={forcedMobileOpen}
              onClick={() => onToggleForcedMobile(!forcedMobileOpen)}
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 font-semibold ${
                forcedMobileOpen
                  ? "border-cms-action bg-cms-action text-white"
                  : "border-cms-border bg-white text-cms-text"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{forcedMobileOpen ? "Cerrar menú móvil" : "Abrir menú móvil"}</span>
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => {
            const next = [...editableItems, { label: "Nuevo botón", href: "/" }];
            updateItems(next);
            onSelectTarget({ kind: "nav-item", index: next.length - 1, label: "Botón menú · Nuevo botón" });
          }}
          className="cms-btn-secondary h-8 px-2.5 text-xs"
        >
          <Plus className="h-3.5 w-3.5 text-cms-action" />
          <span>Agregar botón</span>
        </button>
      </div>
    </div>
  );
}
