"use client";

import { Feedback } from "../../components/feedback/feedback";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function logout() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/admin/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      router.replace("/acceso");
      router.refresh();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={logout} disabled={busy} className="min-h-touch rounded border px-4">
        {busy ? "Cerrando sesión…" : "Cerrar sesión"}
      </button>
      <Feedback
        state={failed ? "error" : busy ? "loading" : undefined}
        message={failed ? "No pudimos cerrar la sesión." : "Cerrando sesión…"}
        onRetry={logout}
      />
    </div>
  );
}
