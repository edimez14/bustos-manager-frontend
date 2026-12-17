import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "./admin-session";

export async function adminGet(path: `/api/admin/${string}`, permission: string) {
  const { user, origin, headers } = await getAdminSession();
  if (!user.permissions.includes(permission)) notFound();

  const response = await fetch(new URL(path, origin), {
    cache: "no-store", headers,
  });
  if (response.status === 401) redirect("/acceso");
  if (response.status === 403 || response.status === 404) notFound();
  return response;
}
