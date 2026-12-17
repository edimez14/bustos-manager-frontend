import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const getAdminSession = cache(async () => {
  const token = (await cookies()).get("bustos_session")?.value;
  if (!token) redirect("/acceso");

  const origin = process.env.BUSTOS_API_ORIGIN ?? "http://127.0.0.1:3411";
  const headers = { Cookie: `bustos_session=${token}` };
  const response = await fetch(new URL("/api/admin/auth/session", origin), {
    cache: "no-store", headers,
  });
  if (response.status === 401) redirect("/acceso");
  if (!response.ok) throw new Error("No se pudo verificar la sesión");

  const { user } = await response.json() as {
    user: { displayName: string; permissions: string[] };
  };
  return { user, origin, headers };
});
