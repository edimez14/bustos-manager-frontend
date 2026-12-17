"use client";

import { Feedback } from "../components/feedback/feedback";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="mb-3 text-2xl font-semibold">El gestor no pudo cargar esta página</h1>
      <Feedback state="error" message="Vuelve a intentar la carga." onRetry={reset} />
    </main>
  );
}
