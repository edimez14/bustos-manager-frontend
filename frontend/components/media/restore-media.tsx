"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Feedback } from "../feedback/feedback";

export function RestoreMedia({ id }: { id: string }) {
  const router = useRouter();
  const [state, setState] = useState<"saving" | "error">();
  const [message, setMessage] = useState<string>();

  async function restore() {
    if (state === "saving") return;
    setState("saving");
    try {
      const response = await fetch(`/api/admin/media/${id}/restore`, { method: "POST" });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(typeof body?.message === "string" && response.status < 500 ? body.message : "No se pudo restaurar el archivo.");
      }
      document.getElementById("trash-library-heading")?.focus();
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo restaurar el archivo.");
      setState("error");
    }
  }

  return (
    <>
      <button type="button" className="min-h-touch w-fit rounded border border-cms-border px-3"
        aria-disabled={state === "saving"} onClick={() => void restore()}>
        Restaurar archivo
      </button>
      <Feedback state={state} message={state === "error" ? message : undefined} />
    </>
  );
}
