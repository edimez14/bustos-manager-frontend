/*
Por qué te di este código: centraliza las definiciones de tipos, catálogos de fuentes e iconos, etiquetas amigables y generadores de datos iniciales para el constructor visual por secciones.
Qué lógica usé: agrupa en un solo módulo todas las constantes y estructuras compartidas entre el mapa de secciones, los editores especializados, el panel de elementos y el estudio global.
Por qué este enfoque: evita duplicar catálogos o valores por defecto entre archivos y facilita agregar nuevos tipos de bloques o tipografías en un único lugar.
Qué hace paso a paso: exporta tipos de bloque, elementos y partes globales, define listas de variantes/fuentes/iconos y provee funciones constructoras de bloques nuevos y campos de formulario.
*/

import { type FieldSchema } from "./field-controls";

export type FontFamilyKey =
  | "montserrat"
  | "playfair"
  | "editorial-serif"
  | "classic-serif"
  | "modern-sans"
  | "geometric-sans"
  | "humanist-sans"
  | "condensed"
  | "system"
  | "mono";

export type BlockStyle = {
  background?: string;
  bgGradientEnabled?: boolean;
  bgGradientFrom?: string;
  bgGradientTo?: string;
  bgGradientAngle?: number;
  textColor?: string;
  accentColor?: string;
  align?: "left" | "center" | "right";
  spacing?: "compact" | "normal" | "spacious";
  fontFamily?: FontFamilyKey;
  fontSize?: number;
  headingSize?: number;
  buttonBg?: string;
  buttonColor?: string;
  backgroundImageId?: string;
  backgroundPosition?: string;
  backgroundFit?: "cover" | "contain";
  overlayColor?: string;
  overlayOpacity?: number;
  paddingTop?: number;
  paddingBottom?: number;
  paddingX?: number;
  maxWidthPx?: number;
  minHeightPx?: number;
  borderRadius?: number;
  borderColor?: string;
  borderWidth?: number;
  shadow?: "none" | "soft" | "strong";
  animation?: "none" | "fade-in" | "slide-up" | "slide-left" | "zoom-in" | "bounce";
  animationDurationMs?: number;
};

export type CarouselSlide = {
  title?: string;
  subtitle?: string;
  text?: string;
  badge?: string;
  icon?: string;
  rating?: number;
  imageId?: string;
  // código nuevo edizon
  imageUrl?: string;
  imageFit?: "cover" | "contain";
  imagePosition?: string;
  buttonLabel?: string;
  buttonHref?: string;
  openInNewTab?: boolean;
  buttonVariant?: "solid" | "outline" | "ghost";
  buttonBg?: string;
  buttonColor?: string;
  cardBg?: string;
  cardText?: string;
  borderColor?: string;
  accentColor?: string;
  overlayColor?: string;
};

export type CarouselConfig = {
  style?: "cards" | "images" | "text-ticker" | "split" | "testimonials" | "marquee" | "coverflow";
  slidesPerView?: number;
  mobileSlidesPerView?: number;
  transition?: "slide" | "fade" | "scale" | "vertical" | "marquee";
  autoplay?: boolean;
  draggable?: boolean;
  pauseOnHover?: boolean;
  loop?: boolean;
  showPause?: boolean;
  direction?: "ltr" | "rtl";
  intervalMs?: number;
  showArrows?: boolean;
  arrowsPosition?: "sides" | "top-right" | "bottom";
  showDots?: boolean;
  dotsStyle?: "dots" | "bars" | "numbers" | "progress";
  imageLayout?: "top" | "left" | "right" | "background";
  contentAlign?: "left" | "center" | "right";
  heightPx?: number;
  gapPx?: number;
  borderRadius?: number;
  shadow?: "none" | "soft" | "strong";
  overlayOpacity?: number;
  titleSizePx?: number;
  textSizePx?: number;
  fontFamily?: FontFamilyKey;
  arrowBg?: string;
  arrowColor?: string;
  dotColor?: string;
  dotActiveColor?: string;
  slides?: CarouselSlide[];
};

// código nuevo edizon
export type ListElementItem = {
  id?: string;
  text: string;
  description?: string;
  icon?: string;
  badge?: string;
  href?: string;
  iconColor?: string;
  textColor?: string;
};

export type ListElementConfig = {
  style?: "icons" | "checks" | "numbered" | "pills" | "cards" | "timeline" | "bullets";
  layout?: "vertical" | "horizontal" | "grid-2" | "grid-3";
  gapPx?: number;
  iconSize?: number;
  iconColor?: string;
  iconBg?: string;
  iconShape?: "none" | "circle" | "rounded";
  itemBg?: string;
  itemBorderColor?: string;
  itemRadius?: number;
  dividers?: boolean;
  fontSize?: number;
  fontFamily?: FontFamilyKey;
  textColor?: string;
  align?: "left" | "center" | "right";
  items?: ListElementItem[];
};

// código nuevo edizon
export type TableElementConfig = {
  headers: string[];
  rows: string[][];
  headerBg?: string;
  headerColor?: string;
  stripeBg?: string;
  borderColor?: string;
  borderRadius?: number;
};

export type ChartElementConfig = {
  chartType: "bar" | "horizontal-bar" | "line" | "donut" | "kpi";
  title?: string;
  showValues?: boolean;
  showLegend?: boolean;
  accentColor?: string;
  items: { label: string; value: number; color?: string }[];
};

export type FormElementConfig = {
  title?: string;
  submitLabel?: string;
  buttonBg?: string;
  buttonColor?: string;
  recipientEmail?: string;
  whatsappNumber?: string;
  fields: {
    id: string;
    label: string;
    type: "text" | "email" | "tel" | "textarea" | "select";
    placeholder?: string;
    required?: boolean;
    options?: string[];
  }[];
};

export type BlockElement = {
  id: string;
  type: "image" | "text" | "button" | "icon" | "carousel" | "card" | "shape" | "badge" | "video" | "divider" | "spacer" | "list" | "table" | "chart" | "frame" | "form";
  placement: "flow-top" | "flow-bottom" | "flow-left" | "flow-right" | "free";
  locked?: boolean;
  xPct?: number;
  yPct?: number;
  widthPct?: number;
  widthPx?: number;
  heightPx?: number;
  zIndex?: number;
  rotation?: number;
  opacity?: number;
  paddingPx?: number;
  borderRadius?: number;
  borderWidth?: number;
  borderStyle?: "solid" | "dashed" | "dotted";
  shadow?: "none" | "soft" | "strong" | "glow";
  animation?: "none" | "fade-in" | "slide-up" | "slide-left" | "slide-right" | "zoom-in" | "pop" | "float";
  animationDurationMs?: number;
  backdropBlur?: number;
  imageId?: string;
  // código nuevo edizon
  imageUrl?: string;
  imageFit?: "cover" | "contain";
  imagePosition?: string;
  imageZoom?: number;
  frameKind?: "circle" | "arch" | "rounded" | "pill" | "diamond" | "hexagon" | "polaroid";
  alt?: string;
  text?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  href?: string;
  openInNewTab?: boolean;
  buttonLabel?: string;
  buttonHref?: string;
  buttonBg?: string;
  buttonColor?: string;
  buttonVariant?: "solid" | "outline" | "ghost" | "glass";
  icon?: string;
  iconPosition?: "left" | "right";
  color?: string;
  bgColor?: string;
  bgGradientFrom?: string;
  bgGradientTo?: string;
  bgGradientAngle?: number;
  borderColor?: string;
  fontSize?: number;
  fontFamily?: FontFamilyKey;
  fontWeight?: "300" | "400" | "500" | "600" | "700" | "800" | "900";
  fontStyle?: "normal" | "italic";
  textTransform?: "none" | "uppercase" | "capitalize";
  letterSpacing?: number;
  lineHeight?: number;
  textDecoration?: "none" | "underline" | "line-through";
  textEffect?: "none" | "shadow" | "lift" | "hollow" | "highlight" | "neon";
  textEffectColor?: string;
  align?: "left" | "center" | "right";
  shapeKind?: "rect" | "circle" | "pill" | "ring" | "triangle" | "diamond" | "pentagon" | "hexagon" | "star" | "arrow-right" | "blob" | "line";
  sides?: number;
  dividerThickness?: number;
  videoUrl?: string;
  carousel?: CarouselConfig;
  listConfig?: ListElementConfig;
  tableConfig?: TableElementConfig;
  chartConfig?: ChartElementConfig;
  formConfig?: FormElementConfig;
};

export type TextSlotStyle = {
  color?: string;
  bgColor?: string;
  bgGradientFrom?: string;
  bgGradientTo?: string;
  bgGradientAngle?: number;
  fontSize?: number;
  fontFamily?: FontFamilyKey;
  fontWeight?: "300" | "400" | "500" | "600" | "700" | "800" | "900";
  fontStyle?: "normal" | "italic";
  textTransform?: "none" | "uppercase" | "capitalize";
  letterSpacing?: number;
  lineHeight?: number;
  textDecoration?: "none" | "underline" | "line-through";
  textEffect?: "none" | "shadow" | "lift" | "hollow" | "highlight" | "neon";
  textEffectColor?: string;
  animation?: "none" | "fade-in" | "slide-up" | "zoom-in";
  opacity?: number;
  align?: "left" | "center" | "right";
  tx?: number;
  ty?: number;
  widthPx?: number;
  heightPx?: number;
  rotation?: number;
  zIndex?: number;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: "solid" | "dashed" | "dotted";
  paddingPx?: number;
  href?: string;
  openInNewTab?: boolean;
  hidden?: boolean;
};

// código nuevo edizon
export type NativeImageOverride = {
  imageId?: string;
  tx?: number;
  ty?: number;
  widthPx?: number;
  heightPx?: number;
  rotation?: number;
  zIndex?: number;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: "solid" | "dashed" | "dotted";
  opacity?: number;
  objectFit?: "cover" | "contain";
  objectPosition?: string;
  imageZoom?: number;
  animation?: "none" | "fade-in" | "slide-up" | "zoom-in" | "float";
  hidden?: boolean;
};

// código nuevo edizon
export type NativeBoxOverride = {
  tx?: number;
  ty?: number;
  widthPx?: number;
  heightPx?: number;
  rotation?: number;
  zIndex?: number;
  color?: string;
  bgColor?: string;
  bgGradientFrom?: string;
  bgGradientTo?: string;
  bgGradientAngle?: number;
  transparentBg?: boolean;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: "solid" | "dashed" | "dotted" | "none";
  opacity?: number;
  paddingPx?: number;
  hidden?: boolean;
};

export type StudioBlock = {
  id: string;
  type: string;
  variant: string;
  version: number;
  visible?: boolean;
  anchor?: string;
  sectionName?: string;
  notes?: string;
  locked?: boolean;
  style?: BlockStyle;
  edits?: Record<string, string>;
  elements?: BlockElement[];
  textStyles?: Record<string, TextSlotStyle>;
  // código nuevo edizon
  iconOverrides?: Record<string, string>;
  imageOverrides?: Record<string, NativeImageOverride>;
  boxOverrides?: Record<string, NativeBoxOverride>;
  data: Record<string, unknown>;
};

export type MediaUse = {
  location: string;
  altOverride: string | null;
  decorative: boolean;
  media: { id: string; name: string; alt: string | null };
};

export type StudioDraft = {
  title: string;
  notes?: string;
  lockVersion: number;
  baseRevisionId: string | null;
  blocks: StudioBlock[];
  schema: Record<string, { label: string; variants: string[]; position: string; maxCount: number; data: FieldSchema }>;
  mediaUses: MediaUse[];
};

export type HeroCarouselItem = {
  label: string;
  href?: string;
  subtitle?: string;
  text?: string;
  badge?: string;
  imageId?: string;
  icon?: string;
  buttonLabel?: string;
};

export type CardItem = {
  title: string;
  subtitle?: string;
  badge?: string;
  text?: string;
  icon?: string;
  imageId?: string;
  imageHeightPx?: number;
  imageFit?: "cover" | "contain";
  buttonLabel?: string;
  buttonHref?: string;
  openInNewTab?: boolean;
  buttonBg?: string;
  buttonColor?: string;
  cardBg?: string;
  cardText?: string;
  borderColor?: string;
};

export type ContactFormField = {
  id: string;
  name: string;
  label: string;
  type: "text" | "email" | "tel" | "select" | "textarea" | "checkbox" | "date";
  placeholder?: string;
  required?: boolean;
  width?: "full" | "half";
  options?: string[];
};

export type ContactFormDelivery = {
  saveToCms?: boolean;
  recipientEmail?: string;
  emailSubject?: string;
  whatsappEnabled?: boolean;
  whatsappNumber?: string;
  whatsappIntro?: string;
  webhookEnabled?: boolean;
  webhookUrl?: string;
};

export type ContactFormConfig = {
  eyebrow?: string;
  heading?: string;
  intro?: string;
  notice?: string;
  privacyText?: string;
  privacyLabel?: string;
  privacyHref?: string;
  privacySuffix?: string;
  nativeFields?: Record<string,string>;
  submitLabel?: string;
  buttonBg?: string;
  buttonText?: string;
  successHeading?: string;
  successMessage?: string;
  errorMessage?: string;
  footnote?: string;
  fields?: ContactFormField[];
  delivery?: ContactFormDelivery;
};

export const FONT_OPTIONS: { value: FontFamilyKey; label: string }[] = [
  { value: "montserrat", label: "Montserrat (Marca Bustos)" },
  { value: "playfair", label: "Playfair Display (Editorial elegante)" },
  { value: "editorial-serif", label: "Georgia Serif (Clásica)" },
  { value: "classic-serif", label: "Palatino / Serif Jurídica" },
  { value: "modern-sans", label: "Inter / Sans Moderna" },
  { value: "geometric-sans", label: "Futura / Geométrica" },
  { value: "humanist-sans", label: "Optima / Humanista" },
  { value: "condensed", label: "Condensada (Titulares compactos)" },
  { value: "system", label: "Sistema limpia" },
  { value: "mono", label: "Monoespaciada técnica" },
];

// código nuevo edizon
export type IconCategory = "Legal" | "Negocios" | "Comunicación" | "Verificación" | "Personas" | "Interfaz" | "Flechas";

export type CmsIconEntry = {
  value: string;
  label: string;
  category: IconCategory;
};

export const CMS_ICON_CATALOG: CmsIconEntry[] = [
  // Legal
  { value: "scale", label: "Balanza legal", category: "Legal" },
  { value: "shield", label: "Escudo protección", category: "Legal" },
  { value: "shield-alert", label: "Alerta legal", category: "Legal" },
  { value: "gavel", label: "Martillo juez", category: "Legal" },
  { value: "landmark", label: "Institución / Juzgado", category: "Legal" },
  { value: "stamp", label: "Sello / Registro", category: "Legal" },
  { value: "file-text", label: "Documento", category: "Legal" },
  { value: "file-check", label: "Documento aprobado", category: "Legal" },
  { value: "file-pen", label: "Contrato / Firma", category: "Legal" },
  { value: "folder-check", label: "Expediente", category: "Legal" },
  { value: "clipboard-check", label: "Revisión", category: "Legal" },
  { value: "scroll-text", label: "Norma / Ley", category: "Legal" },
  { value: "lock", label: "Seguridad / Secreto", category: "Legal" },
  { value: "key", label: "Acceso / Llave", category: "Legal" },
  // Negocios
  { value: "briefcase", label: "Portafolio / Caso", category: "Negocios" },
  { value: "briefcase-simple", label: "Maletín clásico", category: "Negocios" },
  { value: "handshake", label: "Acuerdo / Alianza", category: "Negocios" },
  { value: "building", label: "Oficina / Empresa", category: "Negocios" },
  { value: "target", label: "Objetivo / Estrategia", category: "Negocios" },
  { value: "trending-up", label: "Crecimiento", category: "Negocios" },
  { value: "award", label: "Premio / Reconocimiento", category: "Negocios" },
  { value: "badge-check", label: "Certificación", category: "Negocios" },
  { value: "crown", label: "Liderazgo / Premium", category: "Negocios" },
  { value: "trophy", label: "Trofeo / Logro", category: "Negocios" },
  { value: "medal", label: "Medalla", category: "Negocios" },
  { value: "compass", label: "Orientación", category: "Negocios" },
  { value: "chart-pie", label: "Gráfica circular", category: "Negocios" },
  { value: "chart-bar", label: "Estadísticas barras", category: "Negocios" },
  { value: "chart-line", label: "Tendencia", category: "Negocios" },
  { value: "dollar", label: "Finanzas / Impuestos", category: "Negocios" },
  { value: "credit-card", label: "Pagos / Factura", category: "Negocios" },
  { value: "rocket", label: "Lanzamiento", category: "Negocios" },
  // Comunicación
  { value: "mail", label: "Correo electrónico", category: "Comunicación" },
  { value: "phone", label: "Teléfono", category: "Comunicación" },
  { value: "phone-call", label: "Llamada activa", category: "Comunicación" },
  { value: "message-circle", label: "WhatsApp / Chat", category: "Comunicación" },
  { value: "send", label: "Enviar mensaje", category: "Comunicación" },
  { value: "at-sign", label: "Arroba / Contacto", category: "Comunicación" },
  { value: "headphones", label: "Atención / Soporte", category: "Comunicación" },
  { value: "megaphone", label: "Anuncio / Aviso", category: "Comunicación" },
  { value: "bell", label: "Notificación", category: "Comunicación" },
  { value: "share", label: "Compartir", category: "Comunicación" },
  { value: "globe", label: "Internacional", category: "Comunicación" },
  { value: "globe-alt", label: "Cobertura global", category: "Comunicación" },
  { value: "map-pin", label: "Ubicación / Sede", category: "Comunicación" },
  { value: "map", label: "Mapa", category: "Comunicación" },
  // Verificación
  { value: "check", label: "Check simple", category: "Verificación" },
  { value: "circle-check", label: "Check circular", category: "Verificación" },
  { value: "list-checks", label: "Lista de verificación", category: "Verificación" },
  { value: "star", label: "Estrella", category: "Verificación" },
  { value: "sparkles", label: "Destacado", category: "Verificación" },
  { value: "thumbs-up", label: "Aprobación", category: "Verificación" },
  { value: "heart", label: "Favorito", category: "Verificación" },
  { value: "flag", label: "Bandera / Hito", category: "Verificación" },
  { value: "bookmark", label: "Marcador", category: "Verificación" },
  { value: "tag", label: "Etiqueta", category: "Verificación" },
  { value: "info", label: "Información", category: "Verificación" },
  { value: "circle-help", label: "Pregunta / Duda", category: "Verificación" },
  { value: "alert", label: "Advertencia", category: "Verificación" },
  // Personas
  { value: "users", label: "Equipo / Clientes", category: "Personas" },
  { value: "user-check", label: "Cliente verificado", category: "Personas" },
  { value: "user-plus", label: "Nuevo cliente", category: "Personas" },
  { value: "book-open", label: "Libro / Guía", category: "Personas" },
  { value: "newspaper", label: "Prensa / Blog", category: "Personas" },
  { value: "calendar", label: "Calendario / Cita", category: "Personas" },
  { value: "clock", label: "Horario / Tiempo", category: "Personas" },
  { value: "home", label: "Inicio", category: "Personas" },
  { value: "lightbulb", label: "Idea / Innovación", category: "Personas" },
  { value: "gem", label: "Valor / Activo", category: "Personas" },
  { value: "flame", label: "Impulso", category: "Personas" },
  { value: "zap", label: "Rápido / Ágil", category: "Personas" },
  // Interfaz y Media
  { value: "video", label: "Video", category: "Interfaz" },
  { value: "play", label: "Reproducir", category: "Interfaz" },
  { value: "camera", label: "Fotografía", category: "Interfaz" },
  { value: "image", label: "Imagen", category: "Interfaz" },
  { value: "film", label: "Entrevista / Clip", category: "Interfaz" },
  { value: "laptop", label: "Tecnología / Web", category: "Interfaz" },
  { value: "smartphone", label: "Celular / App", category: "Interfaz" },
  { value: "code", label: "Software / Código", category: "Interfaz" },
  { value: "cpu", label: "IA / Chip", category: "Interfaz" },
  { value: "cloud", label: "Nube", category: "Interfaz" },
  { value: "database", label: "Datos", category: "Interfaz" },
  { value: "pen-tool", label: "Diseño / Marca", category: "Interfaz" },
  { value: "palette", label: "Estilos / Color", category: "Interfaz" },
  { value: "layers", label: "Capas", category: "Interfaz" },
  { value: "grid", label: "Cuadrícula", category: "Interfaz" },
  { value: "list", label: "Lista", category: "Interfaz" },
  { value: "search", label: "Buscar", category: "Interfaz" },
  { value: "filter", label: "Filtrar", category: "Interfaz" },
  { value: "eye", label: "Ver / Vista", category: "Interfaz" },
  { value: "settings", label: "Ajustes", category: "Interfaz" },
  { value: "wrench", label: "Herramienta", category: "Interfaz" },
  { value: "sun", label: "Claro", category: "Interfaz" },
  { value: "moon", label: "Oscuro", category: "Interfaz" },
  // Flechas y Enlaces
  { value: "arrow-right", label: "Flecha derecha", category: "Flechas" },
  { value: "arrow-up-right", label: "Flecha diagonal", category: "Flechas" },
  { value: "chevron-right", label: "Chevrón derecha", category: "Flechas" },
  { value: "chevrons-right", label: "Doble flecha", category: "Flechas" },
  { value: "external-link", label: "Enlace externo", category: "Flechas" },
  { value: "link", label: "Vínculo", category: "Flechas" },
  { value: "download", label: "Descargar", category: "Flechas" },
  { value: "upload", label: "Subir", category: "Flechas" },
  { value: "circle-plus", label: "Agregar", category: "Flechas" },
];

export const ICON_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Sin icono" },
  ...CMS_ICON_CATALOG.map(({ value, label }) => ({ value, label })),
];

export const VARIANT_LABELS: Record<string, string> = {
  split: "Dividido con imagen",
  centered: "Centrado",
  compact: "Compacto",
  prose: "Lectura editorial",
  highlight: "Resaltado",
  inline: "En columna",
  wide: "Ancho completo",
  banner: "Franja destacada",
  panel: "Panel con marco",
  logos: "Logos de clientes",
  press: "Menciones de prensa",
  memberships: "Membresías",
  grid: "Cuadrícula",
  related: "Relacionados",
  cards: "Tarjetas",
  author: "Ficha de autor",
  columns: "Columnas",
  map: "Con mapa",
  numbered: "Numerados",
  timeline: "Línea de tiempo",
  quotes: "Citas destacadas",
  featured: "Destacados",
  archive: "Archivo del blog",
  accordion: "Acordeón desplegable",
  list: "Lista abierta",
  channels: "Canales de contacto",
  site: "Canales del sitio",
  standalone: "Página dedicada",
  "with-map": "Con mapa",
  images: "Solo imágenes con texto superpuesto",
  testimonials: "Testimonios",
  mixed: "Mixto (tarjetas completas)",
  horizontal: "Fila horizontal",
  "text-ticker": "Texto rotativo estilo Hero",
  marquee: "Cinta continua infinita",
  coverflow: "Escaparate central destacado",
  free: "Lienzo libre total",
  minimal: "Minimalista",
  glass: "Cristal translúcido",
};

export const HOME_HIDDEN_GHOST_ANCHORS = new Set([
  "seccion-importada-1",
  "seccion-importada-7",
  "press-title-continuacion",
]);

export const HOME_ANCHOR_LABELS: Record<string, string> = {
  "hero-title": "Portada principal (Hero + Carrusel)",
  "client-logos-title": "Marcas que confían",
  servicios: "Nuestros servicios",
  "nota-directorio": "Enlace a áreas de práctica",
  "seccion-importada-4": "¿Por qué elegir a Bustos?",
  "seccion-importada-5": "Su consulta paso a paso",
  "seccion-importada-6": "Equipo de la firma",
  testimonios: "Testimonios de clientes",
  "seccion-importada-8": "Videos y entrevistas",
  "recursos-destacados": "Artículos del blog",
  "recursos-continuacion": "Invitación a Preguntas Frecuentes",
  // código nuevo edizon
  "press-title": "Prensa y menciones",
  canales: "Canales de contacto",
  consulta: "Formulario de contacto",
};

export const HOME_DEFAULT_ROTATION_LABELS = [
  "Registro de marcas",
  "Patentes e invenciones",
  "Derechos de autor",
  "Litigio y oposiciones",
  "Secretos empresariales",
  "Asesoría corporativa PI",
];

export const HOME_DEFAULT_ROTATION_LABELS_EN = [
  "Trademark registration",
  "Patents and inventions",
  "Copyright and entertainment",
  "IP litigation and oppositions",
  "Trade secrets",
  "Corporate IP advisory",
];

// Qué hace: devuelve los textos iniciales del carrusel rotativo del Hero según el idioma de la página.
// Para qué: cargar los textos reales en español o inglés con un clic dentro del estudio del Hero.
// Pasos: inspecciona el locale recibido y devuelve el arreglo de ítems correspondiente.
// Cómo cambiarla: edita o amplía cualquiera de las dos listas de etiquetas según los servicios de la firma.
export function defaultHeroCarouselLabels(locale?: string): HeroCarouselItem[] {
  const list = locale === "en" ? HOME_DEFAULT_ROTATION_LABELS_EN : HOME_DEFAULT_ROTATION_LABELS;
  const baseHref = locale === "en" ? "/en/practice-areas" : "/areas-de-practica";
  return list.map((label) => ({ label, href: baseHref }));
}

// Qué hace: devuelve un nombre humano claro para cualquier sección dentro del mapa o riel lateral.
// Para qué: que el cliente identifique de inmediato qué parte de la página está viendo o editando.
// Pasos: revisa primero anclas conocidas de inicio, luego el título guardado en data y finalmente el nombre del tipo.
// Cómo cambiarla: agrega nuevos alias en HOME_ANCHOR_LABELS o personaliza el orden de prioridad.
export function friendlySectionTitle(
  block: StudioBlock,
  schemaLabel?: string,
  isHome = false,
): string {
  const heading = typeof block.data.heading === "string" ? block.data.heading.trim() : "";
  if (isHome && block.anchor && HOME_ANCHOR_LABELS[block.anchor]) {
    return HOME_ANCHOR_LABELS[block.anchor];
  }
  if (heading) return heading;
  return schemaLabel || block.type;
}

// Qué hace: genera los datos iniciales mínimos válidos para agregar una sección nueva según su tipo.
// Para qué: asegurar que cualquier bloque agregado pase la validación del backend sin errores de campos vacíos.
// Pasos: consulta el tipo de bloque y devuelve un objeto con los campos obligatorios rellenos en español claro.
// Cómo cambiarla: agrega un caso nuevo si incorporas más tipos de sección en registry.v1.json.
export function starterDataForBlockType(type: string): Record<string, unknown> {
  switch (type) {
    case "carousel":
      return {
        eyebrow: "DESTACADO",
        heading: "Nuevo carrusel",
        slidesPerView: 1,
        mobileSlidesPerView: 1,
        transition: "slide",
        autoplay: true,
        draggable: true,
        pauseOnHover: true,
        loop: true,
        showArrows: true,
        arrowsPosition: "sides",
        showDots: true,
        dotsStyle: "dots",
        imageLayout: "top",
        contentAlign: "left",
        intervalMs: 4500,
        heightPx: 340,
        gapPx: 20,
        borderRadius: 14,
        shadow: "soft",
        slides: [
          {
            badge: "Novedad",
            title: "Primera diapositiva",
            subtitle: "Subtítulo opcional",
            text: "Describe aquí el mensaje principal o añade una imagen desde la biblioteca.",
            buttonLabel: "Conocer más",
            buttonHref: "/contacto",
          },
          {
            badge: "Servicio",
            title: "Segunda diapositiva",
            text: "Puedes deslizar manualmente, activar reproducción automática, elegir modo tarjetas, cinta continua, escaparate o texto rotativo.",
            buttonLabel: "Hablar con un abogado",
            buttonHref: "/contacto",
          },
        ],
      };
    case "canvas":
      return {
        eyebrow: "DISEÑO LIBRE",
        heading: "Lienzo personalizado estilo Canva",
        intro: "Agrega carruseles, imágenes, textos, botones, formas, tarjetas o videos desde la pestaña Elementos y muévelos donde prefieras.",
        minHeightPx: 340,
      };
    case "cards-grid":
      return {
        eyebrow: "SERVICIOS",
        heading: "Tarjetas informativas",
        columns: 3,
        gapPx: 24,
        cardRadius: 14,
        items: [
          {
            icon: "shield",
            badge: "01",
            title: "Primera tarjeta",
            text: "Explica brevemente el beneficio, servicio o información clave.",
            buttonLabel: "Ver detalle",
            buttonHref: "/contacto",
          },
          {
            icon: "scale",
            badge: "02",
            title: "Segunda tarjeta",
            text: "Personaliza icono, imagen, tamaño, colores y botones.",
            buttonLabel: "Consultar",
            buttonHref: "/contacto",
          },
          {
            icon: "globe",
            badge: "03",
            title: "Tercera tarjeta",
            text: "Cambia la distribución a 1, 2, 3 o 4 columnas cuando quieras.",
            buttonLabel: "Explorar",
            buttonHref: "/areas-de-practica",
          },
        ],
      };
    case "rich-text":
      return { heading: "Nueva sección de texto", content: "Escribe aquí el contenido de esta sección." };
    case "cta":
      return {
        heading: "¿Listo para proteger su marca?",
        intro: "Agenda una primera conversación con nuestro equipo.",
        link: { label: "Iniciar consulta", href: "/contacto" },
      };
    case "features":
      return {
        heading: "Puntos clave",
        items: [{ title: "Primer punto", text: "Describe aquí el beneficio o enfoque." }],
      };
    case "steps":
      return {
        heading: "Proceso paso a paso",
        items: [{ title: "Paso 1", text: "Explica qué sucede en esta etapa." }],
      };
    case "testimonials":
      return {
        heading: "Testimonios",
        items: [{ quote: "Excelente acompañamiento legal en propiedad intelectual.", author: "Cliente satisfecho", role: "Empresa" }],
      };
    case "faq":
      return {
        heading: "Preguntas frecuentes",
        items: [{ question: "¿Cómo iniciamos?", answer: "Escríbenos desde el formulario de contacto." }],
      };
    case "contact":
      return {
        heading: "Canales de contacto",
        intro: "Comunícate con nuestras sedes por el canal que prefieras.",
        links: [{ label: "Ir al formulario", href: "/contacto" }],
      };
    case "contact-form":
      return {
        eyebrow: "FORMULARIO DE CONTACTO",
        heading: "Cuéntenos su caso.",
        intro: "Comparta los datos necesarios para responderle pronto.",
        submitLabel: "Enviar consulta",
        successHeading: "Mensaje recibido.",
        fields: defaultBustosContactFields(),
        delivery: { saveToCms: true },
      };
    case "brand-grid":
      return { heading: "Aliados y menciones", items: [{ name: "Empresa aliada" }] };
    case "offices":
      return {
        heading: "Nuestras sedes",
        items: [{ name: "Bogotá", address: "Dirección de la sede" }],
      };
    case "videos":
      return {
        heading: "Videos destacados",
        items: [{ label: "Entrevista", href: "https://www.youtube.com/@Bustosip" }],
      };
    case "legal":
      return { heading: "Información legal", content: "Detalle legal de esta sección." };
    // código nuevo edizon
    case "image":
      return { caption: "Imagen destacada de la sección" };
    default:
      return { heading: "Nueva sección" };
  }
}

// Qué hace: devuelve la lista estándar de campos del formulario Bustos lista para personalizar.
// Para qué: que el usuario pueda editar, reordenar, quitar o añadir campos sin empezar desde cero.
// Pasos: retorna los 6 campos base (nombre, correo, teléfono, país, tema y mensaje) con sus tipos y anchos.
// Cómo cambiarla: agrega o ajusta cualquier campo por defecto aquí.
export function defaultBustosContactFields(): ContactFormField[] {
  return [
    { id: "f-name", name: "name", label: "Nombre completo", type: "text", placeholder: "Su nombre", required: true, width: "half" },
    { id: "f-email", name: "email", label: "Correo electrónico", type: "email", placeholder: "correo@ejemplo.com", required: true, width: "half" },
    { id: "f-phone", name: "phone", label: "Teléfono", type: "tel", placeholder: "+57 300 000 0000", required: false, width: "half" },
    {
      id: "f-country",
      name: "country",
      label: "País relacionado",
      type: "select",
      placeholder: "Seleccione un país",
      required: true,
      width: "half",
      options: ["Colombia", "Estados Unidos", "Otro / varios países"],
    },
    {
      id: "f-topic",
      name: "topic",
      label: "Tema de consulta",
      type: "select",
      placeholder: "Seleccione un tema",
      required: true,
      width: "full",
      options: [
        "Registro de marcas",
        "Patentes e invenciones",
        "Derechos de autor",
        "Litigio y oposiciones",
        "Otro asunto",
      ],
    },
    {
      id: "f-message",
      name: "message",
      label: "Describa brevemente su necesidad",
      type: "textarea",
      placeholder: "¿En qué podemos ayudarle? Indique si hay alguna fecha importante.",
      required: true,
      width: "full",
    },
  ];
}

// código nuevo edizon
export type BuiltinCanvaTemplate = {
  id: string;
  title: string;
  subtitle: string;
  category: "Secciones" | "Cards" | "Botones" | "Formularios" | "Carruseles" | "Artículos";
  mode: "section" | "element";
  blockType?: string;
  blockVariant?: string;
  blockStyle?: BlockStyle;
  blockData?: Record<string, unknown>;
  elements?: BlockElement[];
  previewBg: string;
  previewText: string;
  previewAccent: string;
};

// Qué hace: genera un elemento Canva completo con valores iniciales listos para verse y arrastrarse en el lienzo.
// Para qué: insertar cualquier forma, texto, botón, lista, tabla, gráfica, marco, formulario o carrusel en 1 clic.
// Pasos: recibe la clave del catálogo visual y retorna un BlockElement válido según el esquema del backend.
// Cómo cambiarla: agrega nuevos presets visuales o modifica colores/tamaños iniciales aquí.
export function createCanvaElementFromPreset(
  presetKey: string,
  options?: { placement?: BlockElement["placement"]; imageId?: string; alt?: string },
): BlockElement {
  const uid = `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const placement = options?.placement ?? "free";

  switch (presetKey) {
    case "heading":
      return {
        id: uid,
        type: "text",
        placement,
        xPct: 8,
        yPct: 14,
        widthPct: 60,
        zIndex: 14,
        text: "Titular destacado de tu sección",
        fontSize: 34,
        fontFamily: "playfair",
        fontWeight: "700",
        color: "#ffffff",
      };
    case "subtitle":
      return {
        id: uid,
        type: "text",
        placement,
        xPct: 8,
        yPct: 24,
        widthPct: 56,
        zIndex: 14,
        text: "Subtítulo editorial claro y directo",
        fontSize: 20,
        fontFamily: "montserrat",
        fontWeight: "600",
        color: "#c99354",
      };
    case "paragraph":
      return {
        id: uid,
        type: "text",
        placement,
        xPct: 8,
        yPct: 30,
        widthPct: 52,
        zIndex: 14,
        text: "Redacta aquí información útil para tus clientes. Doble clic para editar directo en pantalla.",
        fontSize: 16,
        fontFamily: "montserrat",
        lineHeight: 1.6,
        color: "#201915",
        bgColor: "#fbf8f3",
        paddingPx: 16,
        borderRadius: 12,
      };
    case "shape-rect":
      return {
        id: uid, type: "shape", shapeKind: "rect", placement, xPct: 12, yPct: 18, widthPct: 34, heightPx: 160, zIndex: 4,
        bgColor: "#c99354", opacity: 90, borderRadius: 16,
      };
    case "shape-circle":
      return {
        id: uid, type: "shape", shapeKind: "circle", placement, xPct: 18, yPct: 18, widthPx: 150, heightPx: 150, zIndex: 4,
        bgColor: "#690e13", opacity: 88,
      };
    case "shape-triangle":
      return {
        id: uid, type: "shape", shapeKind: "triangle", placement, xPct: 20, yPct: 20, widthPx: 150, heightPx: 140, zIndex: 4,
        bgColor: "#c99354",
      };
    case "shape-diamond":
      return {
        id: uid, type: "shape", shapeKind: "diamond", placement, xPct: 20, yPct: 20, widthPx: 140, heightPx: 140, zIndex: 4,
        bgColor: "#201915",
      };
    case "shape-hexagon":
      return {
        id: uid, type: "shape", shapeKind: "hexagon", sides: 6, placement, xPct: 20, yPct: 20, widthPx: 150, heightPx: 150, zIndex: 4,
        bgColor: "#c99354",
      };
    case "shape-star":
      return {
        id: uid, type: "shape", shapeKind: "star", sides: 5, placement, xPct: 20, yPct: 20, widthPx: 130, heightPx: 130, zIndex: 5,
        bgColor: "#c99354",
      };
    case "shape-arrow":
      return {
        id: uid, type: "shape", shapeKind: "arrow-right", placement, xPct: 20, yPct: 22, widthPx: 180, heightPx: 80, zIndex: 5,
        bgColor: "#690e13",
      };
    case "shape-line":
      return {
        id: uid, type: "shape", shapeKind: "line", placement, xPct: 10, yPct: 28, widthPct: 45, heightPx: 4, dividerThickness: 4, zIndex: 6,
        bgColor: "#c99354",
      };
    case "btn-solid":
      return {
        id: uid, type: "button", placement, xPct: 10, yPct: 68, zIndex: 16,
        text: "Agendar consulta", href: "/contacto", buttonVariant: "solid", bgColor: "#690e13", color: "#ffffff", icon: "arrow-up-right", iconPosition: "right", borderRadius: 999,
      };
    case "btn-gold":
      return {
        id: uid, type: "button", placement, xPct: 10, yPct: 68, zIndex: 16,
        text: "Ver servicios", href: "/areas-de-practica", buttonVariant: "solid", bgColor: "#c99354", color: "#201915", icon: "arrow-right", iconPosition: "right", borderRadius: 10,
      };
    case "btn-outline":
      return {
        id: uid, type: "button", placement, xPct: 10, yPct: 68, zIndex: 16,
        text: "Conocer más", href: "/firma", buttonVariant: "outline", borderColor: "#c99354", color: "#c99354", borderRadius: 999,
      };
    case "btn-whatsapp":
      return {
        id: uid, type: "button", placement, xPct: 10, yPct: 68, zIndex: 16,
        text: "Escribir por WhatsApp", href: "https://wa.me/573105234507", openInNewTab: true, buttonVariant: "solid", bgColor: "#14532d", color: "#ffffff", icon: "message-circle", borderRadius: 999,
      };
    case "badge":
      return {
        id: uid, type: "badge", placement, xPct: 10, yPct: 10, zIndex: 15,
        text: "ACTUALIZADO 2026", icon: "sparkles", bgColor: "#f3e3c9", color: "#690e13",
      };
    case "icon":
      return {
        id: uid, type: "icon", placement, xPct: 14, yPct: 22, zIndex: 14,
        icon: "scale", fontSize: 44, color: "#c99354", text: "Propiedad Intelectual",
      };
    case "image":
      return {
        id: uid, type: "image", placement, xPct: 54, yPct: 14, widthPct: 36, heightPx: 260, zIndex: 8,
        imageId: options?.imageId, alt: options?.alt || "Imagen de sección", imageFit: "cover", borderRadius: 14, shadow: "soft",
      };
    case "frame-circle":
      return {
        id: uid, type: "frame", frameKind: "circle", placement, xPct: 58, yPct: 14, widthPx: 220, heightPx: 220, zIndex: 10,
        imageId: options?.imageId, imageFit: "cover", borderWidth: 3, borderColor: "#c99354",
      };
    case "frame-arch":
      return {
        id: uid, type: "frame", frameKind: "arch", placement, xPct: 58, yPct: 14, widthPx: 230, heightPx: 290, zIndex: 10,
        imageId: options?.imageId, imageFit: "cover", shadow: "soft",
      };
    case "frame-polaroid":
      return {
        id: uid, type: "frame", frameKind: "polaroid", placement, xPct: 54, yPct: 14, widthPx: 240, heightPx: 260, zIndex: 10,
        imageId: options?.imageId, imageFit: "cover", rotation: -3,
      };
    case "card":
      return {
        id: uid, type: "card", placement: "flow-bottom", widthPct: 48, zIndex: 6,
        icon: "shield", badge: "Destacado", title: "Tarjeta informativa", text: "Personaliza icono, color, imagen y botón directamente.", buttonLabel: "Consultar", buttonHref: "/contacto", shadow: "soft",
      };
    case "list-icons":
      return {
        id: uid, type: "list", placement: "flow-bottom", widthPct: 100, zIndex: 6,
        listConfig: {
          style: "icons", layout: "vertical", gapPx: 12, iconSize: 18, iconColor: "#690e13", iconShape: "rounded",
          items: [
            { id: "li-1", text: "Registro de marca en Colombia y EE. UU.", icon: "shield", badge: "Clave" },
            { id: "li-2", text: "Búsqueda fonética y viabilidad previa", icon: "search" },
            { id: "li-3", text: "Seguimiento integral ante la SIC y USPTO", icon: "scale" },
          ],
        },
      };
    case "list-cards":
      return {
        id: uid, type: "list", placement: "flow-bottom", widthPct: 100, zIndex: 6,
        listConfig: {
          style: "cards", layout: "grid-3", gapPx: 14, iconSize: 20, iconColor: "#690e13", iconShape: "circle", itemBg: "#ffffff", itemRadius: 12,
          items: [
            { id: "lc-1", text: "Diagnóstico inicial", description: "Evaluamos tu caso en 24h.", icon: "clipboard-check" },
            { id: "lc-2", text: "Estrategia a medida", description: "Plan claro de protección.", icon: "compass" },
            { id: "lc-3", text: "Acompañamiento", description: "Soporte en cada etapa.", icon: "handshake" },
          ],
        },
      };
    case "carousel-cards":
      return {
        id: uid, type: "carousel", placement: "flow-bottom", widthPct: 100, zIndex: 6,
        carousel: {
          style: "cards", slidesPerView: 3, mobileSlidesPerView: 1, transition: "slide", autoplay: true, draggable: true, loop: true,
          showArrows: true, showDots: true, dotsStyle: "dots", gapPx: 18, borderRadius: 14, shadow: "soft",
          slides: [
            { title: "Protección de marca", subtitle: "Colombia & EE. UU.", text: "Registro, renovación y vigilancia de signos distintivos.", badge: "Marcas", buttonLabel: "Consultar", buttonHref: "/contacto" },
            { title: "Derechos de autor", subtitle: "Obras y software", text: "Resguardo jurídico para creadores, estudios y tecnología.", badge: "Obras", buttonLabel: "Explorar", buttonHref: "/areas-de-practica" },
            { title: "Litigio e infracciones", subtitle: "Defensa estratégica", text: "Oposiciones y defensa activa ante autoridades competentes.", badge: "Litigio", buttonLabel: "Hablar ahora", buttonHref: "/contacto" },
          ],
        },
      };
    case "carousel-images":
      return {
        id: uid, type: "carousel", placement: "flow-bottom", widthPct: 100, zIndex: 6,
        carousel: {
          style: "images", slidesPerView: 1, mobileSlidesPerView: 1, transition: "fade", autoplay: true, draggable: true, loop: true,
          showArrows: true, showDots: true, dotsStyle: "bars", heightPx: 340, borderRadius: 14,
          slides: [
            { title: "Nuestra firma en acción", subtitle: "Asesoría corporativa binacional", buttonLabel: "Conocer más", buttonHref: "/firma" },
            { title: "Acompañamiento cercano", subtitle: "Bogotá · Fort Lauderdale", buttonLabel: "Contáctenos", buttonHref: "/contacto" },
          ],
        },
      };
    case "carousel-marquee":
      return {
        id: uid, type: "carousel", placement: "flow-bottom", widthPct: 100, zIndex: 6,
        carousel: {
          style: "marquee", slidesPerView: 4, mobileSlidesPerView: 2, transition: "marquee", autoplay: true, loop: true,
          showArrows: false, showDots: false, intervalMs: 3000, gapPx: 14,
          slides: [
            { title: "Registro de marcas", badge: "SIC" },
            { title: "USPTO USA", badge: "Federal" },
            { title: "Contratos IP", badge: "Licencias" },
            { title: "Patentes", badge: "Innovación" },
          ],
        },
      };
    case "table":
      return {
        id: uid, type: "table", placement: "flow-bottom", widthPct: 100, zIndex: 6,
        tableConfig: {
          headers: ["Etapa del trámite", "Detalle", "Tiempo estimado"],
          rows: [
            ["1. Búsqueda previa", "Análisis fonético y gráfico", "2 días hábiles"],
            ["2. Radicación oficial", "Presentación ante la autoridad", "1 semana"],
            ["3. Seguimiento", "Respuesta a requerimientos", "4 a 6 meses"],
          ],
          headerBg: "#201915", headerColor: "#ffffff", stripeBg: "#fbf8f3", borderRadius: 12,
        },
      };
    case "chart-bar":
      return {
        id: uid, type: "chart", placement: "flow-bottom", widthPct: 60, zIndex: 6,
        chartConfig: {
          chartType: "bar", title: "Distribución de trámites exitosos", showValues: true,
          items: [
            { label: "Marcas", value: 92, color: "#690e13" },
            { label: "Patentes", value: 78, color: "#c99354" },
            { label: "Autor", value: 95, color: "#201915" },
          ],
        },
      };
    case "chart-donut":
      return {
        id: uid, type: "chart", placement: "flow-bottom", widthPct: 48, zIndex: 6,
        chartConfig: {
          chartType: "donut", title: "Cobertura por jurisdicción", showValues: true, showLegend: true,
          items: [
            { label: "Colombia", value: 58, color: "#690e13" },
            { label: "EE. UU.", value: 27, color: "#c99354" },
            { label: "Internacional", value: 15, color: "#201915" },
          ],
        },
      };
    case "chart-kpi":
      return {
        id: uid, type: "chart", placement: "flow-bottom", widthPct: 100, zIndex: 6,
        chartConfig: {
          chartType: "kpi", title: "Indicadores de la firma",
          items: [
            { label: "Años de experiencia", value: 25, color: "#690e13" },
            { label: "Jurisdicciones", value: 2, color: "#c99354" },
            { label: "Marcas protegidas", value: 850, color: "#201915" },
          ],
        },
      };
    case "form":
      return {
        id: uid, type: "form", placement: "flow-bottom", widthPct: 70, zIndex: 8, shadow: "soft",
        formConfig: {
          title: "Solicita orientación para tu caso",
          submitLabel: "Enviar consulta",
          buttonBg: "#690e13",
          buttonColor: "#ffffff",
          fields: [
            { id: "name", label: "Nombre", type: "text", placeholder: "Tu nombre completo", required: true },
            { id: "email", label: "Correo", type: "email", placeholder: "tu@correo.com", required: true },
            { id: "msg", label: "Consulta", type: "textarea", placeholder: "Cuéntanos brevemente tu caso", required: true },
          ],
        },
      };
    case "video":
      return {
        id: uid, type: "video", placement: "flow-bottom", widthPct: 100, heightPx: 320, zIndex: 6,
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      };
    case "divider":
      return {
        id: uid, type: "divider", placement: "flow-bottom", widthPct: 100, dividerThickness: 2, bgColor: "#c99354", opacity: 80,
      };
    default:
      return {
        id: uid, type: "text", placement, xPct: 10, yPct: 15, widthPct: 45, zIndex: 14, text: "Nuevo texto editable", fontSize: 20, color: "#201915",
      };
  }
}

// código nuevo edizon
export const CANVA_BUILTIN_TEMPLATES: BuiltinCanvaTemplate[] = [
  {
    id: "tpl-sec-cta-vino",
    title: "Banda de contacto Bustos",
    subtitle: "Fondo vino elegante + título editorial + botón dorado",
    category: "Secciones",
    mode: "section",
    blockType: "cta",
    // código nuevo edizon
    blockVariant: "banner",
    blockStyle: { background: "#690e13", textColor: "#ffffff", accentColor: "#c99354", spacing: "normal" },
    blockData: {
      heading: "Protegemos el valor intangible de tu empresa",
      intro: "Agenda una consulta estratégica en propiedad intelectual o derecho corporativo.",
      link: { label: "Solicitar consulta", href: "/contacto" },
    },
    previewBg: "#690e13",
    previewText: "#ffffff",
    previewAccent: "#c99354",
  },
  {
    id: "tpl-sec-canvas-split",
    title: "Sección Canva mixta",
    subtitle: "Lienzo libre con lista con iconos y tarjeta destacada",
    category: "Secciones",
    mode: "section",
    blockType: "canvas",
    blockVariant: "free",
    blockStyle: { background: "#fbf8f3", textColor: "#201915", spacing: "normal" },
    blockData: {
      eyebrow: "ESTRATEGIA LEGAL",
      heading: "Soluciones diseñadas para crecer seguro",
      intro: "Combina textos libres, listas con iconos y tarjetas completamente editables.",
      minHeightPx: 420,
    },
    elements: [
      createCanvaElementFromPreset("list-cards", { placement: "flow-bottom" }),
    ],
    previewBg: "#fbf8f3",
    previewText: "#201915",
    previewAccent: "#690e13",
  },
  {
    id: "tpl-card-3cols",
    title: "Trío de tarjetas de servicio",
    subtitle: "3 cards en cuadrícula con icono y botón",
    category: "Cards",
    mode: "element",
    elements: [createCanvaElementFromPreset("list-cards", { placement: "flow-bottom" })],
    previewBg: "#ffffff",
    previewText: "#201915",
    previewAccent: "#c99354",
  },
  {
    id: "tpl-btn-combo",
    title: "Botón vino + WhatsApp",
    subtitle: "Par de botones listos para llamar a la acción",
    category: "Botones",
    mode: "element",
    elements: [
      createCanvaElementFromPreset("btn-solid", { placement: "free" }),
      createCanvaElementFromPreset("btn-whatsapp", { placement: "free" }),
    ],
    previewBg: "#201915",
    previewText: "#ffffff",
    previewAccent: "#c99354",
  },
  {
    id: "tpl-form-rapido",
    title: "Formulario breve de consulta",
    subtitle: "Nombre, correo y caso con botón Bustos",
    category: "Formularios",
    mode: "element",
    elements: [createCanvaElementFromPreset("form", { placement: "flow-bottom" })],
    previewBg: "#f5eee3",
    previewText: "#201915",
    previewAccent: "#690e13",
  },
  {
    id: "tpl-carousel-cards",
    title: "Carrusel interactivo de tarjetas",
    subtitle: "Deslizable y automático con flechas y puntos",
    category: "Carruseles",
    mode: "element",
    elements: [createCanvaElementFromPreset("carousel-cards", { placement: "flow-bottom" })],
    previewBg: "#690e13",
    previewText: "#ffffff",
    previewAccent: "#c99354",
  },
  {
    id: "tpl-carousel-marquee",
    title: "Cinta continua de credenciales",
    subtitle: "Carrusel automático sin fin para logos o hitos",
    category: "Carruseles",
    mode: "element",
    elements: [createCanvaElementFromPreset("carousel-marquee", { placement: "flow-bottom" })],
    previewBg: "#201915",
    previewText: "#fbf8f3",
    previewAccent: "#c99354",
  },
  {
    id: "tpl-article-checklist",
    title: "Artículo con guía visual y tabla",
    subtitle: "Bloque de resumen + tabla comparativa para artículos",
    category: "Artículos",
    mode: "element",
    elements: [
      createCanvaElementFromPreset("list-icons", { placement: "flow-bottom" }),
      createCanvaElementFromPreset("table", { placement: "flow-bottom" }),
    ],
    previewBg: "#ffffff",
    previewText: "#201915",
    previewAccent: "#690e13",
  },
];
