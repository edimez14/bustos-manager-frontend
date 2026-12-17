"use client";

import { useId, useState, type FormEvent } from "react";
import { Confirmation } from "../../components/dialogs/confirmation";
import { Feedback } from "../../components/feedback/feedback";
import { Field } from "../../components/forms/field";

import { LocationFields, type OfficeLocation } from "./location-fields";
import { BrandFields, type BrandDraft } from "./brand-fields";

type Entry = { label: string; href: string; children?: Entry[] };
export type NavigationDraft = {
  lockVersion: number;
  publishedSequence: number | null;
  navigation: Entry[];
  legalLinks: Entry[];
  brand?: BrandDraft;
  contactDetails?: { contact: Entry[]; social: Entry[]; locations: OfficeLocation[] };
};

const emptyContact = { contact: [], social: [], locations: [] };
const emptyEntry = (): Entry => ({ label: "", href: "" });
const emptyDraft: NavigationDraft = { lockVersion: 0, publishedSequence: null, navigation: [], legalLinks: [] };
const outline = "min-h-touch rounded-lg border px-3";

function LinkList({ label, entries, onChange, max, nested = false, destinationHint = "/contacto o https://…" }: {
  label: string;
  entries: Entry[];
  onChange: (entries: Entry[]) => void;
  max: number;
  nested?: boolean;
  destinationHint?: string;
}) {
  const id = useId();
  const update = (index: number, entry: Entry) => onChange(entries.map((item, position) => index === position ? entry : item));
  function move(index: number, offset: number) {
    const next = [...entries];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }
  return (
    <fieldset className="min-w-0 space-y-3 rounded-lg border p-3">
      <legend className="px-1 font-semibold">{label}</legend>
      {entries.map((entry, index) => (
        <div key={index} className="space-y-3 border-b pb-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id={`${id}-text-${index}`} label={`Texto del enlace ${index + 1}`} required maxLength={120}
              value={entry.label} onChange={(event) => update(index, { ...entry, label: event.target.value })} />
            <Field id={`${id}-path-${index}`} label={`Destino del enlace ${index + 1}`} required maxLength={1800}
              placeholder={destinationHint} value={entry.href}
              onChange={(event) => update(index, { ...entry, href: event.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={outline} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Subir enlace ${index + 1}`}>Subir</button>
            <button type="button" className={outline} disabled={index === entries.length - 1} onClick={() => move(index, 1)} aria-label={`Bajar enlace ${index + 1}`}>Bajar</button>
            <button type="button" className={outline} onClick={() => onChange(entries.filter((_, position) => position !== index))} aria-label={`Quitar enlace ${index + 1}`}>Quitar</button>
          </div>
          {nested && <details>
            <summary className="min-h-touch cursor-pointer py-2">Submenú{entry.children?.length ? ` (${entry.children.length})` : ""}</summary>
            <LinkList label={`Enlaces del submenú ${index + 1}`} entries={entry.children ?? []} max={8}
              onChange={(children) => update(index, { ...entry, children })} />
          </details>}
        </div>
      ))}
      <button type="button" className={outline} onClick={() => onChange([...entries, emptyEntry()])}
        disabled={entries.length >= max} aria-label={`Agregar enlace a ${label}`}>Agregar enlace</button>
    </fieldset>
  );
}

export function NavigationEditor({ locale, initial, canPublish, canReadMedia }: {
  locale: "es" | "en";
  initial: NavigationDraft | null;
  canPublish: boolean;
  canReadMedia: boolean;
}) {
  const [draft, setDraft] = useState(initial ?? emptyDraft);
  const [contactDirty, setContactDirty] = useState(false);
  const [brandDirty, setBrandDirty] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [trigger, setTrigger] = useState<HTMLButtonElement>();
  const [state, setState] = useState<"saving" | "saved" | "error">();
  const [message, setMessage] = useState<string>();
  const contactDetails = draft.contactDetails ?? emptyContact;
  const base = `/api/admin/settings/${locale}`;

  async function send(publish: boolean) {
    setTrigger(undefined);
    setState("saving");
    setMessage(publish ? "Publicando navegación…" : "Guardando navegación…");
    const body = publish
      ? { confirm: true, lockVersion: draft.lockVersion }
      : { lockVersion: draft.lockVersion, navigation: draft.navigation, legalLinks: draft.legalLinks, ...(brandDirty && { brand: draft.brand }), ...(contactDirty && { contactDetails }) };
    try {
      const response = await fetch(`${base}/${publish ? "publish" : "navigation"}`, {
        method: publish ? "POST" : "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.message === "string" && response.status < 500 ? result.message : "No se pudo actualizar la navegación.");
      setDraft((current) => ({
        ...current, lockVersion: result.lockVersion, publishedSequence: publish ? result.sequence : current.publishedSequence,
      }));
      setDirty(false);
      setBrandDirty(false);
      setContactDirty(false);
      setState("saved");
      setMessage(publish ? `Ajustes publicados en la revisión ${result.sequence}.` : "Borrador guardado.");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar la navegación.");
    }
  }

  function changeContact(details: NonNullable<NavigationDraft["contactDetails"]>) {
    setDraft({ ...draft, contactDetails: details });
    setContactDirty(true);
    setDirty(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(false);
  }
  return (
    <section className="space-y-4" aria-labelledby="navigation-title">
      <h2 id="navigation-title" className="text-xl font-semibold">Navegación</h2>
      <p>{draft.publishedSequence ? `Revisión publicada: ${draft.publishedSequence}` : "Aún no se ha publicado navegación."}</p>
      {canReadMedia && <BrandFields disabled={state === "saving"} value={draft.brand}
        onChange={(brand) => { setDraft({ ...draft, brand }); setBrandDirty(true); setDirty(true); }} />}
      <form onSubmit={save} className="space-y-4">
        <fieldset disabled={state === "saving"} className="min-w-0 space-y-4">
          <LinkList label="Menú principal" entries={draft.navigation} max={12} nested
            onChange={(navigation) => { setDraft({ ...draft, navigation }); setDirty(true); }} />
          <LinkList label="Enlaces del pie" entries={draft.legalLinks} max={12}
            onChange={(legalLinks) => { setDraft({ ...draft, legalLinks }); setDirty(true); }} />
          <details className="space-y-4">
            <summary className="min-h-touch cursor-pointer py-2 font-semibold">Datos de contacto y redes</summary>
            <LinkList label="Canales de contacto" entries={contactDetails.contact} max={12}
              destinationHint="tel:+57…, mailto:… o https://wa.me/…"
              onChange={(contact) => changeContact({ ...contactDetails, contact })} />
            <LinkList label="Redes sociales" entries={contactDetails.social} max={12}
              destinationHint="https://…"
              onChange={(social) => changeContact({ ...contactDetails, social })} />
            <LocationFields locations={contactDetails.locations}
              onChange={(locations) => changeContact({ ...contactDetails, locations })} />
          </details>
          <button className={outline} disabled={!dirty || !!(brandDirty && draft.brand?.logoId && !draft.brand.alt.trim())}>Guardar borrador</button>
        </fieldset>
      </form>
      {canPublish && <button type="button" className={outline} disabled={!draft.lockVersion || dirty || state === "saving"}
        onClick={(event) => setTrigger(event.currentTarget)}>Publicar ajustes</button>}
      <Feedback state={state} message={message} />
      {trigger && <Confirmation title="¿Publicar los ajustes?"
        description="El sitio recibirá los ajustes guardados para este idioma."
        confirmLabel="Confirmar publicación" returnFocus={trigger}
        onCancel={() => setTrigger(undefined)} onConfirm={() => void send(true)} />}
    </section>
  );
}
