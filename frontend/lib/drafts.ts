export const draftKinds: Record<string, string> = {
  PAGE: "Página",
  ARTICLE: "Artículo",
  PRACTICE_AREA: "Área de práctica",
  PROFILE: "Perfil",
  FAQ: "Pregunta frecuente",
  SITE_SETTINGS: "Ajustes del sitio",
};

export const draftDate = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota",
});

export const catalogLabels = {
  PAGE: draftKinds.PAGE,
  PRACTICE_AREA: draftKinds.PRACTICE_AREA,
  PROFILE: draftKinds.PROFILE,
  FAQ: draftKinds.FAQ,
};
