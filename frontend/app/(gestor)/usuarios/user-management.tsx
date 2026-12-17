"use client";

import { Feedback } from "../../../components/feedback/feedback";
import { DataList } from "../../../components/lists/data-list";
import { Confirmation } from "../../../components/dialogs/confirmation";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type Role = "ADMIN" | "EDITOR" | "CONTACTS";
export type StaffUser = {
  id: string;
  email: string;
  displayName: string;
  disabledAt: string | null;
  role: { name: Role };
};
const labels: Record<Role, string> = {
  ADMIN: "Administración",
  EDITOR: "Edición",
  CONTACTS: "Contactos",
};

export function UserManagement({ users }: { users: StaffUser[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [deactivation, setDeactivation] = useState<{ user: StaffUser; trigger: HTMLButtonElement }>();
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();

  async function change(path: string, method: string, values?: unknown) {
    setBusy(true);
    setFeedback(undefined);
    try {
      const response = await fetch(`/api/admin/users${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(values ? { body: JSON.stringify(values) } : {}),
      });
      if (response.status === 401) {
        router.replace("/acceso");
        return false;
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "No se pudo realizar el cambio");
      setFeedback({
        text: result.delivered === false
          ? "La invitación no pudo enviarse. Puedes reintentar desde la cuenta."
          : result.delivered === true ? "Invitación enviada." : "Cambios guardados.",
      });
      router.refresh();
      return true;
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "No se pudo realizar el cambio", error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (await change("", "POST", values)) form.reset();
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-cms-text">Usuarios y permisos</h1>
        <p className="mt-1 text-sm text-cms-muted">Invita colaboradores y administra los roles del estudio.</p>
      </div>
      <form method="post" onSubmit={invite} className="cms-card grid gap-3 p-5 md:grid-cols-4">
        <h2 className="text-base font-bold text-cms-text md:col-span-4">Invitar a una persona</h2>
        <label className="grid gap-1 text-xs font-medium text-cms-muted">Nombre<input className="cms-input" name="displayName" maxLength={120} required /></label>
        <label className="grid gap-1 text-xs font-medium text-cms-muted">Correo<input className="cms-input" name="email" type="email" maxLength={254} required /></label>
        <label className="grid gap-1 text-xs font-medium text-cms-muted">Rol<select className="cms-input" name="role" defaultValue="EDITOR">
          {Object.entries(labels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
        </select></label>
        <button className="cms-btn-primary self-end" disabled={busy}>Invitar</button>
      </form>
      <div className="my-4">
        <Feedback state={busy ? "saving" : feedback?.error ? "error" : feedback ? "saved" : undefined} message={busy ? undefined : feedback?.text} />
      </div>
      <h2 className="mb-2 mt-8 font-semibold">Cuentas</h2>
      <DataList
        items={users}
        keyOf={(user) => user.id}
        searchLabel="Buscar por nombre o correo"
        searchText={(user) => `${user.displayName} ${user.email}`}
        filter={{
          label: "Filtrar por rol",
          options: Object.entries(labels).map(([value, label]) => ({ value, label })),
          match: (user, role) => user.role.name === role,
        }}
        render={(user) => (
          <div className="grid min-w-0 gap-2 rounded border border-cms-border p-4">
            <strong>{user.displayName}</strong>
            <p className="break-all">{user.email}</p>
            <p>{user.disabledAt ? "Desactivada" : "Activa"}</p>
            <form method="post" onSubmit={(event) => {
              event.preventDefault();
              const role = new FormData(event.currentTarget).get("role");
              if (role !== user.role.name) void change(`/${user.id}`, "PATCH", { role });
            }} className="flex flex-wrap items-end gap-2">
              <label className="grid gap-1">
                Rol de {user.displayName}
                <select key={user.role.name} name="role" defaultValue={user.role.name} className="min-h-touch rounded border px-2">
                  {Object.entries(labels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                </select>
              </label>
              <button className="min-h-touch rounded border px-3" disabled={busy}>Guardar rol</button>
            </form>
            <div className="flex flex-wrap gap-2">
              {!user.disabledAt && <button type="button" className="min-h-touch rounded border px-3" disabled={busy} onClick={() => void change(`/${user.id}/invitation`, "POST")}>Reenviar invitación</button>}
              <button type="button" className="min-h-touch rounded border px-3" aria-disabled={busy} onClick={(event) => {
                if (busy) return;
                if (user.disabledAt) void change(`/${user.id}`, "PATCH", { disabled: false });
                else setDeactivation({ user, trigger: event.currentTarget });
              }}>{user.disabledAt ? "Reactivar" : "Desactivar"}</button>
            </div>
          </div>
        )}
      />
      {deactivation && <Confirmation
        title={`¿Desactivar la cuenta de ${deactivation.user.displayName}?`}
        description="La persona perderá el acceso y se cerrarán sus sesiones activas. Podrás reactivar su cuenta."
        confirmLabel="Desactivar cuenta"
        returnFocus={deactivation.trigger}
        onCancel={() => setDeactivation(undefined)}
        onConfirm={() => {
          const id = deactivation.user.id;
          setDeactivation(undefined);
          void change(`/${id}`, "PATCH", { disabled: true });
        }}
      />}
    </main>
  );
}
