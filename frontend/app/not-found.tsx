import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-3xl gap-3 px-5 py-10">
      <h1 className="text-2xl font-semibold">Esta página no está disponible</h1>
      <p>Comprueba la dirección o vuelve al inicio para buscar el contenido.</p>
      <Link href="/" className="inline-flex min-h-touch w-fit items-center rounded-lg border border-cms-border px-3 underline">
        Volver al inicio del gestor
      </Link>
    </main>
  );
}
