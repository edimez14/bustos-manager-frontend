import { LayoutPanelTop, Mail, Megaphone, PanelBottom } from "lucide-react";

export const GLOBAL_PART_CARDS = [
  {href:"/partes-globales?tab=blog",title:"Plantilla del blog",desc:"Diseño de artículos, contacto y secciones relacionadas.",Icon:LayoutPanelTop},
  {
    href: "/partes-globales?tab=header",
    title: "Encabezado (Header)",
    desc: "Barra superior, logo, menú, desplegables y vista móvil.",
    Icon: LayoutPanelTop,
  },
  {
    href: "/partes-globales?tab=footer",
    title: "Pie de página (Footer)",
    desc: "Columnas, enlaces, redes, sedes y textos legales.",
    Icon: PanelBottom,
  },
  {
    href: "/partes-globales?tab=anuncios",
    title: "Anuncios del sitio",
    desc: "Banners o avisos con imagen y enlace en las páginas que elijas.",
    Icon: Megaphone,
  },
  {
    href: "/partes-globales?tab=formulario",
    title: "Formulario de contacto",
    desc: "Campos, textos, WhatsApp, correo destino y envíos.",
    Icon: Mail,
  },
];
