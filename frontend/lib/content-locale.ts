import { cookies } from "next/headers";

export async function contentLocale(query: unknown) {
  const value = query || (await cookies()).get("bustos_locale")?.value;
  return value === "en" ? "en" as const : "es" as const;
}
