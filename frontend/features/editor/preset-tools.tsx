"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";
import type { EditorBlock } from "./draft-editor";

type Preset = { id: string; name: string; version: number };
type Applied = { blocks: EditorBlock[]; lockVersion: number; firstBlockId: string };

export function PresetTools({ draftId, lockVersion, choices, onApplied }: {
  draftId: string; lockVersion: number; choices: { id: string; label: string }[];
  onApplied: (applied: Applied) => void;
}) {
  const [presets, setPresets] = useState<Preset[]>();
  const [mode, setMode] = useState<"save" | "apply">("apply");
  const [state, setState] = useState<"loading" | "saving" | "saved" | "error">("loading");
  const [message, setMessage] = useState<string>();
  const base = `/api/admin/drafts/${draftId}/presets`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(base, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudieron consultar los presets.");
        setPresets(await response.json() as Preset[]);
        setState("saved");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMessage("No se pudieron consultar los presets.");
          setState("error");
        }
      });
    return () => controller.abort();
  }, [base]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "saving") return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const presetId = data.get("presetId");
    const blocks = data.getAll("block");
    if (mode === "save" && !blocks.length) {
      setMessage("Selecciona al menos un bloque.");
      setState("error");
      return;
    }
    if (mode === "apply" && !presetId) return;
    setState("saving");
    setMessage(undefined);
    try {
      const response = await fetch(mode === "save" ? base : `${base}/${encodeURIComponent(String(presetId))}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "save" ? { name: data.get("name"), blocks, lockVersion } : { lockVersion }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.message === "string" ? result.message : "No se pudo completar la operación.");
      if (mode === "apply") {
        onApplied(result as Applied);
      } else {
        setPresets((previous) => [result as Preset, ...(previous ?? [])]);
        setMessage(`Preset guardado. Versión ${result.version}.`);
        setState("saved");
        form.reset();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo completar la operación.");
      setState("error");
    }
  }

  return (
    <section aria-labelledby="preset-title" className="grid gap-4 rounded border border-cms-border bg-cms-surface p-4">
      <h3 id="preset-title" className="font-semibold">Presets del catálogo</h3>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="min-h-touch rounded border border-cms-border px-3" aria-pressed={mode === "apply"}
          disabled={state === "saving"} onClick={() => { setMode("apply"); setMessage(undefined); }}>Usar preset</button>
        {choices.length > 0 && <button type="button" className="min-h-touch rounded border border-cms-border px-3" aria-pressed={mode === "save"}
          disabled={state === "saving"} onClick={() => { setMode("save"); setMessage(undefined); }}>Guardar como preset</button>}
      </div>
      {mode === "save" ? (
        <form method="post" onSubmit={submit} className="grid gap-3">
          <Field id="preset-name" name="name" label="Nombre del preset" maxLength={80} required
            hint="Si ya existe un preset con este nombre, se guardará una nueva versión." />
          <fieldset>
            <legend className="font-semibold">Bloques que se guardarán</legend>
            {choices.map(({ id, label }) => (
              <label key={id} className="flex min-h-touch items-center gap-2">
                <input type="checkbox" name="block" value={id} />{label}
              </label>
            ))}
          </fieldset>
          <button className="min-h-touch w-fit rounded bg-cms-action px-3 text-white" disabled={state === "saving"}>Guardar preset</button>
        </form>
      ) : presets?.length ? (
        <form method="post" onSubmit={submit} className="grid gap-3">
          <label className="grid gap-1">
            Preset y versión
            <select name="presetId" className="min-h-touch rounded border border-cms-border px-3" required>
              {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name} · v{preset.version}</option>)}
            </select>
          </label>
          <button className="min-h-touch w-fit rounded bg-cms-action px-3 text-white" disabled={state === "saving"}>Aplicar preset</button>
        </form>
      ) : presets && <Feedback state="empty" message="Aún no hay presets compatibles." />}
      <Feedback state={state === "saved" && !message ? undefined : state} message={message} />
    </section>
  );
}
