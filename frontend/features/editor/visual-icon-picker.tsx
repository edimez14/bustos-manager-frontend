/*
Por qué te di este código: ofrece un selector visual de más de 100 iconos vectoriales con vista previa real, búsqueda y filtros por categoría para reemplazar las listas desplegables simples.
Qué lógica usé: mapea cada clave del catálogo CMS_ICON_CATALOG a su componente de lucide-react y despliega un panel con buscador en vivo y cuadrícula táctil de 44px para elegir visualmente el icono deseado.
Por qué este enfoque: permite al cliente ver todos los iconos disponibles antes de elegirlos tanto en listas, tarjetas, botones, pilares del Hero como en los iconos ya existentes de cada sección Bustos.
Qué hace paso a paso: muestra el icono activo y un botón Elegir icono; al abrir el selector filtra por categoría o palabra clave y al hacer clic emite la clave elegida.
*/
"use client";

import { createElement, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AtSign,
  Award,
  BadgeCheck,
  Bell,
  BookOpen,
  Bookmark,
  Briefcase,
  BriefcaseBusiness,
  Building2,
  Calendar,
  Camera,
  ChartBar,
  ChartLine,
  ChartPie,
  Check,
  ChevronRight,
  ChevronsRight,
  CircleCheck,
  CircleHelp,
  CirclePlay,
  CirclePlus,
  ClipboardCheck,
  Clock,
  Cloud,
  Code,
  Compass,
  Cpu,
  CreditCard,
  Crown,
  Database,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  FileCheck,
  FilePen,
  FileText,
  Film,
  Filter,
  Flag,
  Flame,
  FolderCheck,
  Gavel,
  Gem,
  Globe,
  Globe2,
  Handshake,
  Headphones,
  Heart,
  Home,
  Image,
  Info,
  KeyRound,
  Landmark,
  Laptop,
  Layers,
  LayoutGrid,
  Lightbulb,
  Link2,
  List,
  ListChecks,
  LockKeyhole,
  Mail,
  Map,
  MapPin,
  Medal,
  Megaphone,
  MessageCircle,
  Moon,
  Newspaper,
  Palette,
  PenTool,
  Phone,
  PhoneCall,
  Rocket,
  Scale,
  ScrollText,
  Search,
  Send,
  Settings,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stamp,
  Star,
  Sun,
  Tag,
  Target,
  ThumbsUp,
  TrendingUp,
  TriangleAlert,
  Trophy,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { CMS_ICON_CATALOG, type IconCategory } from "./section-builder-types";

const ADMIN_ICON_MAP: Record<string, LucideIcon> = {
  "arrow-right": ArrowRight,
  "arrow-up-right": ArrowUpRight,
  "chevron-right": ChevronRight,
  "chevrons-right": ChevronsRight,
  "external-link": ExternalLink,
  shield: ShieldCheck,
  "shield-alert": ShieldAlert,
  scale: Scale,
  gavel: Gavel,
  landmark: Landmark,
  stamp: Stamp,
  "file-text": FileText,
  "file-check": FileCheck,
  "file-pen": FilePen,
  "folder-check": FolderCheck,
  "clipboard-check": ClipboardCheck,
  "scroll-text": ScrollText,
  award: Award,
  "badge-check": BadgeCheck,
  crown: Crown,
  trophy: Trophy,
  medal: Medal,
  target: Target,
  "trending-up": TrendingUp,
  briefcase: BriefcaseBusiness,
  "briefcase-simple": Briefcase,
  handshake: Handshake,
  building: Building2,
  compass: Compass,
  clock: Clock,
  calendar: Calendar,
  mail: Mail,
  phone: Phone,
  "phone-call": PhoneCall,
  "message-circle": MessageCircle,
  send: Send,
  "at-sign": AtSign,
  headphones: Headphones,
  globe: Globe2,
  "globe-alt": Globe,
  "map-pin": MapPin,
  map: Map,
  home: Home,
  lock: LockKeyhole,
  key: KeyRound,
  users: Users,
  "user-check": UserCheck,
  "user-plus": UserPlus,
  "book-open": BookOpen,
  newspaper: Newspaper,
  lightbulb: Lightbulb,
  sparkles: Sparkles,
  zap: Zap,
  flame: Flame,
  gem: Gem,
  rocket: Rocket,
  star: Star,
  heart: Heart,
  "thumbs-up": ThumbsUp,
  megaphone: Megaphone,
  bell: Bell,
  flag: Flag,
  bookmark: Bookmark,
  tag: Tag,
  check: Check,
  "circle-check": CircleCheck,
  "circle-plus": CirclePlus,
  "circle-help": CircleHelp,
  info: Info,
  alert: TriangleAlert,
  eye: Eye,
  search: Search,
  filter: Filter,
  settings: Settings,
  wrench: Wrench,
  laptop: Laptop,
  smartphone: Smartphone,
  camera: Camera,
  image: Image,
  film: Film,
  play: CirclePlay,
  video: Video,
  share: Share2,
  link: Link2,
  download: Download,
  upload: Upload,
  layers: Layers,
  grid: LayoutGrid,
  list: List,
  "list-checks": ListChecks,
  "credit-card": CreditCard,
  dollar: DollarSign,
  "chart-pie": ChartPie,
  "chart-bar": ChartBar,
  "chart-line": ChartLine,
  database: Database,
  cloud: Cloud,
  code: Code,
  cpu: Cpu,
  "pen-tool": PenTool,
  palette: Palette,
  sun: Sun,
  moon: Moon,
};

const CATEGORIES: ("Todos" | IconCategory)[] = [
  "Todos",
  "Legal",
  "Negocios",
  "Comunicación",
  "Verificación",
  "Personas",
  "Interfaz",
  "Flechas",
];

// Qué hace: dibuja en el panel del editor un icono del catálogo por su clave.
// Para qué: mostrar la vista real de cada icono dentro de botones, selectores y miniaturas del CMS.
// Pasos: busca el componente correspondiente en ADMIN_ICON_MAP y lo renderiza con createElement.
// Cómo cambiarla: agrega las mismas claves si sumas iconos nuevos a CMS_ICON_CATALOG.
export function renderAdminIcon(name?: string, size = 18) {
  if (!name) return null;
  const Icon = ADMIN_ICON_MAP[name];
  if (!Icon) return null;
  return createElement(Icon, { size, strokeWidth: 1.7, "aria-hidden": true as const });
}

// Qué hace: renderiza un selector visual buscable y categorizado con todos los iconos disponibles.
// Para qué: sustituir menús de texto por una paleta visual intuitiva donde el usuario ve cada icono antes de aplicarlo.
// Pasos: muestra un botón compacto con el icono actual; al abrirlo presenta un modal limpio con búsqueda, filtros y cuadrícula.
// Cómo cambiarla: ajusta el tamaño de cuadrícula o categorías si añades colecciones nuevas.
export function VisualIconPicker({
  value,
  allowClear = true,
  label,
  onChange,
}: {
  value?: string;
  allowClear?: boolean;
  label?: string;
  onChange: (nextIcon: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"Todos" | IconCategory>("Todos");

  const activeEntry = CMS_ICON_CATALOG.find((item) => item.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CMS_ICON_CATALOG.filter((item) => {
      if (category !== "Todos" && item.category !== category) return false;
      if (!q) return true;
      return item.label.toLowerCase().includes(q) || item.value.toLowerCase().includes(q);
    });
  }, [query, category]);

  return (
    <div className="grid gap-1 text-xs">
      {label && <span className="font-semibold text-cms-text">{label}</span>}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-touch flex-1 items-center gap-2 rounded-lg border border-cms-border bg-white px-2.5 py-1.5 text-left hover:border-cms-action"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-cms-surface-alt text-cms-action ring-1 ring-cms-border">
            {value ? renderAdminIcon(value, 16) : <Sparkles className="h-3.5 w-3.5 opacity-45" />}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium text-cms-text">
            {activeEntry?.label ?? (value ? value : "Sin icono (elegir)")}
          </span>
          <span className="shrink-0 rounded bg-cms-surface-alt px-1.5 py-0.5 text-[10px] font-bold text-cms-action">
            Cambiar
          </span>
        </button>
        {allowClear && value && (
          <button
            type="button"
            title="Quitar icono"
            onClick={() => onChange("")}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-cms-border bg-white text-cms-muted hover:text-red-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Selector visual de iconos"
        >
          <div className="flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-cms-border px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-cms-text">Elegir icono ({CMS_ICON_CATALOG.length} disponibles)</h3>
                <p className="text-[11px] text-cms-muted">Haz clic en cualquier icono para aplicarlo al instante.</p>
              </div>
              <button
                type="button"
                aria-label="Cerrar selector de iconos"
                onClick={() => setOpen(false)}
                className="grid h-10 w-10 place-items-center rounded-lg text-cms-muted hover:bg-cms-surface-alt"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-2.5 border-b border-cms-border bg-cms-surface-alt p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-cms-muted" />
                <input
                  type="search"
                  placeholder="Buscar icono (ej. balanza, marca, escudo, correo, estrella...)"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="min-h-touch w-full rounded-lg border border-cms-border bg-white pr-3 pl-9 text-xs"
                  autoFocus
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[34px] rounded-full border px-3 text-[11px] font-semibold transition ${
                      category === cat
                        ? "border-cms-action bg-cms-action text-white"
                        : "border-cms-border bg-white text-cms-text hover:border-cms-action/60"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 overflow-y-auto p-4 sm:grid-cols-4 md:grid-cols-5">
              {allowClear && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center transition ${
                    !value
                      ? "border-cms-action bg-amber-50/70 text-cms-action"
                      : "border-cms-border bg-white text-cms-muted hover:border-cms-action/60"
                  }`}
                >
                  <X className="h-5 w-5" />
                  <span className="line-clamp-2 text-[11px] font-semibold leading-tight">Sin icono</span>
                </button>
              )}

              {filtered.map((item) => {
                const selected = value === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center transition ${
                      selected
                        ? "border-cms-action bg-cms-action text-white shadow-sm"
                        : "border-cms-border bg-white text-cms-text hover:border-cms-action/70 hover:bg-cms-surface-alt"
                    }`}
                  >
                    <span className={selected ? "text-white" : "text-cms-action"}>
                      {renderAdminIcon(item.value, 22)}
                    </span>
                    <span className="line-clamp-2 text-[11px] font-medium leading-tight">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
