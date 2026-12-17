import { cookies } from "next/headers";

export async function contentLocale(query: unknown) {
  const preferences = await cookies();
  const value = query === "all" ? preferences.get("bustos_locale")?.value : query || preferences.get("bustos_locale")?.value;
  return value === "en" ? "en" as const : "es" as const;
}
