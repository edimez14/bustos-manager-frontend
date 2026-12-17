"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Feedback } from "../../components/feedback/feedback";

export function DuplicateArticle({ id, lockVersion }: { id: string; lockVersion: number }) {
  const router = useRouter();
  const [state, setState] = useState<"saving" | "error">();
  const [message, setMessage] = useState<string>();

  async function duplicate() {
    setState("saving");
    setMessage("Duplicando artículo…");
    try {
      const response = await fetch(`/api/admin/posts/${encodeURIComponent(id)}/duplicate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lockVersion }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.id) throw new Error(typeof result?.message === "string" && response.status < 500
        ? result.message : "No se pudo duplicar el artículo.");
      router.push(`/borradores/${encodeURIComponent(result.id)}`);
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo duplicar el artículo.");
      router.refresh();
    }
  }

  return <div className="mt-5 space-y-2">
    <button type="button" className="min-h-touch rounded-lg border px-3" disabled={state === "saving"}
      onClick={() => void duplicate()}>Duplicar artículo guardado</button>
    <Feedback state={state} message={message} />
  </div>;
}
