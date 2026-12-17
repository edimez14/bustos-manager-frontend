"use client";

import { useEffect, useState, type FormEvent } from "react";

export function RecoveryForm({ change = false }: { change?: boolean }) {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error" | "done">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (change) setToken(window.location.hash.slice(1));
  }, [change]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (change && fields.get("password") !== fields.get("confirmation")) {
      setStatus("error");
      setMessage("Las contraseñas deben coincidir.");
      return;
    }

    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/auth/recovery/${change ? "reset" : "request"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change
          ? { token, password: fields.get("password") }
          : { email: fields.get("email") }),
      });

      if (response.ok) {
        setStatus("done");
        setMessage(change ? "Contraseña actualizada." : "Si la cuenta está activa, recibirás un enlace de recuperación.");
        if (change) window.history.replaceState(null, "", window.location.pathname);
        return;
      }
      setMessage(response.status === 429
        ? "Inténtalo de nuevo en unos minutos."
        : response.status === 400 && change
          ? "El enlace venció o ya fue utilizado. Solicita otro."
          : "No pudimos completar la solicitud. Inténtalo de nuevo.");
    } catch {
      setMessage("No pudimos conectar con el gestor. Inténtalo de nuevo.");
    }
    setStatus("error");
  }

  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <h1 className="text-2xl font-semibold">{change ? "Cambiar contraseña" : "Recuperar acceso"}</h1>
      {status !== "done" && (
        <form method="post" onSubmit={submit} className="mt-7 grid gap-5">
          {change ? <>
            <label className="grid gap-2">
              Nueva contraseña
              <input className="min-h-touch rounded border border-cms-border px-3" type="password" name="password" minLength={12} maxLength={256} autoComplete="new-password" required aria-describedby="password-help" />
            </label>
            <p id="password-help" className="text-sm">Usa al menos 12 caracteres.</p>
            <label className="grid gap-2">
              Confirma la contraseña
              <input className="min-h-touch rounded border border-cms-border px-3" type="password" name="confirmation" minLength={12} maxLength={256} autoComplete="new-password" required />
            </label>
          </> : <label className="grid gap-2">
            Correo electrónico
            <input className="min-h-touch rounded border border-cms-border px-3" type="email" name="email" maxLength={254} autoComplete="username" required />
          </label>}
          <button className="min-h-touch rounded bg-cms-action px-4 text-white disabled:opacity-70" disabled={status === "sending"}>
            {status === "sending" ? "Procesando…" : change ? "Cambiar contraseña" : "Enviar enlace"}
          </button>
        </form>
      )}
      {message && <p className="mt-4" role={status === "error" ? "alert" : "status"}>{message}</p>}
      <a className="mt-6 inline-flex min-h-touch items-center underline" href={status === "error" && change ? "/recuperar" : "/acceso"}>
        {status === "error" && change ? "Solicitar otro enlace" : "Volver al acceso"}
      </a>
    </main>
  );
}
