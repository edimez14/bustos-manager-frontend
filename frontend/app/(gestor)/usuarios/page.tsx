import { adminGet } from "../../../lib/admin-api";
import { UserManagement, type StaffUser } from "./user-management";

export default async function UsersPage() {
  const response = await adminGet("/api/admin/users", "users.manage");
  if (!response.ok) throw new Error("No se pudo consultar a los usuarios");

  return <UserManagement users={await response.json() as StaffUser[]} />;
}
