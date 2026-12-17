import { detectAll } from "tinyld/light";

const spanishWords = new Set(
  "hola gracias consulta consultas contacto contáctanos contactanos servicios inicio nosotros equipo hablemos bienvenido bienvenida prueba pruebas español texto nuestros nuestras nuestro nuestra buenos buenas cómo estás quiero nueva nuevo página título descripción conversación información asesoría enviar guardar proteger cuéntenos".split(" "),
);

function likelySpanish(value: string) {
  const text = value.replace(/<[^>]*>|https?:\/\/\S+|\S+@\S+|Bustos Abogados/gi, " ").trim().toLowerCase();
  const words = text.match(/\p{L}+/gu) ?? [];
  if (!words.length) return false;
  const cue = words.some(word => spanishWords.has(word));
  if (words.length === 1) return cue;
  if (words.length === 2 && !cue && !/[¿¡]/.test(text)) return false;
  const [first, second] = detectAll(text, { only: ["es", "en"] });
  return first?.lang === "es" && first.accuracy >= (cue ? 0.04 : 0.09)
    && first.accuracy > 2 * (second?.accuracy ?? 0);
}

export function changedSpanishText(value: unknown, previous: unknown): string | undefined {
  if (value === previous) return;
  if (typeof value === "string") {
    return value.split(/\n|(?<=[.!?])\s+/).find(line =>
      !(typeof previous === "string" && previous.includes(line)) && likelySpanish(line));
  }
  if (!value || typeof value !== "object") return;
  const before = previous && typeof previous === "object" ? previous as Record<string, unknown> : {};
  for (const [key, child] of Object.entries(value)) {
    if (/^(id|type|href|url|slug|path|anchor|placement|style)$/i.test(key)) continue;
    const match = changedSpanishText(child, before[key]);
    if (match) return match;
  }
}
