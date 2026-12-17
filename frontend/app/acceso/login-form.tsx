// código nuevo edizon
"use client";

import { useRouter } from "next/navigation";
// código nuevo edizon
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Field } from "../../components/forms/field";
import { ErrorSummary, type FormError } from "../../components/forms/error-summary";
import { useEffect, useState, type FormEvent } from "react";

export function LoginForm({ recovery }: { recovery: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [errors, setErrors] = useState<FormError[]>([]);
  const [enhanced, setEnhanced] = useState(false);
  // código nuevo edizon
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => setEnhanced(true), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    const emailInput = form.elements.namedItem("email") as HTMLInputElement;
    const validation: FormError[] = [];
    if (!email || emailInput.validity.typeMismatch || email.length > 254) {
      validation.push({ field: "email", message: "Introduce un correo electrónico válido." });
    }
    if (!password || password.length > 256) {
      validation.push({ field: "password", message: "Introduce tu contraseña." });
    }
    setErrors(validation);
    if (validation.length) return;
    setStatus("sending");

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (response.ok) {
        router.replace("/");
        return;
      }

      setErrors([{ message: response.status === 429
        ? "Demasiados intentos. Inténtalo más tarde."
        : response.status === 401
          ? "Correo o contraseña incorrectos."
          : "No pudimos iniciar sesión. Revisa los datos e inténtalo de nuevo." }]);
    } catch {
      setErrors([{ message: "No pudimos conectar con el gestor. Inténtalo de nuevo." }]);
    }
    setStatus("error");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-cms-background px-4 py-12">
      <div className="cms-card w-full max-w-md p-7 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cms-action font-serif text-xl font-bold text-white shadow-xs">
            B
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cms-action">Bustos Abogados</p>
            <h1 className="text-xl font-bold text-cms-text">Acceso al gestor</h1>
          </div>
        </div>
        <p className="mt-3 text-sm text-cms-muted">
          Ingresa con tu correo institucional para editar páginas, artículos y consultas.
        </p>
        <form method="post" noValidate={enhanced} onSubmit={submit} className="mt-6 grid gap-4">
          <ErrorSummary errors={errors} />
          <Field id="email" name="email" label="Correo electrónico" type="email"
            hint="Usa el correo asociado a tu cuenta." maxLength={254} autoComplete="username"
            required error={errors.find((item) => item.field === "email")?.message} />
          {/* código nuevo edizon */}
          <div className="relative">
            <Field id="password" name="password" label="Contraseña" type={showPassword ? "text" : "password"}
              maxLength={256} autoComplete="current-password" required
              className="pr-12"
              error={errors.find((item) => item.field === "password")?.message} />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute right-1.5 top-[29px] grid h-10 w-10 place-items-center rounded-md text-cms-muted hover:bg-cms-surface-alt hover:text-cms-text"
            >
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          <button className="cms-btn-primary mt-1 w-full disabled:cursor-not-allowed disabled:opacity-55" disabled={status === "sending"}>
            <LockKeyhole className="h-4 w-4" />
            <span>{status === "sending" ? "Iniciando sesión…" : "Ingresar al estudio"}</span>
          </button>
        </form>
        {recovery && (
          <a href="/recuperar" className="mt-4 inline-flex min-h-touch items-center text-sm font-medium text-cms-action underline">
            ¿Olvidaste tu contraseña?
          </a>
        )}
      </div>
    </main>
  );
}
