import { draftDate } from "../../lib/drafts";

export type HistoryEntry = {
  id: string;
  sequence: number;
  title: string;
  createdAt: string;
  author: string | null;
  published: boolean;
};

type Revision = HistoryEntry & {
  media: { location: string; altOverride: string | null; decorative: boolean; media: { name: string; status: string } }[];
};

export type HistoryData = {
  kind:string;locale:string;original?: number;originalId?: string;
  entries: HistoryEntry[];
  next: number | null;
  current: Revision | null;
  baseline: Revision | null;
  changes: { section: string; field: string; before: unknown; after: unknown }[];
};

export function RevisionSummary({ revision }: { revision: HistoryEntry }) {
  return <p className="break-words">
    {revision.title} · {revision.author ?? "Autor sin registrar"} ·{" "}
    <time dateTime={revision.createdAt}>{draftDate.format(new Date(revision.createdAt))}</time>
    {revision.published && <strong> · Publicada actualmente</strong>}
  </p>;
}

function fieldValue(value: unknown): string {
  if (value === null) return "Sin valor";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  return typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
}

export function RevisionComparison({ history }: { history: HistoryData }) {
  const { current, baseline, changes } = history;
  if (!current) return null;

  return (
    <section aria-labelledby="comparison-title" className="mt-8 space-y-4">
      <h2 id="comparison-title" className="text-xl font-semibold">
        {baseline ? `Revisión ${baseline.sequence} y revisión ${current.sequence}` : `Revisión ${current.sequence}`}
      </h2>
      {baseline && changes.length === 0 && <p>Estas revisiones tienen los mismos campos editoriales.</p>}
      {changes.length > 0 && <ul className="space-y-4">
        {changes.map((change, index) => (
          <li key={index} className="rounded-lg border p-4">
            <h3 className="font-semibold">{change.section} · {change.field}</h3>
            <dl className="mt-2 grid gap-3 sm:grid-cols-2">
              <div className="min-w-0"><dt>Revisión {baseline?.sequence}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{fieldValue(change.before)}</dd></div>
              <div className="min-w-0"><dt>Revisión {current.sequence}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{fieldValue(change.after)}</dd></div>
            </dl>
          </li>
        ))}
      </ul>}
      <div className="grid gap-4 sm:grid-cols-2">
        {[baseline, current].flatMap((revision) => revision ? [revision] : []).map((revision) => (
          <section key={revision.id} className="min-w-0 rounded-lg border p-4">
            <h3 className="font-semibold">Archivos de la revisión {revision.sequence}</h3>
            {revision.media.length ? <ul className="list-disc pl-5">
              {revision.media.map(({ media, location, decorative, altOverride }) => (
                <li key={location} className="break-words">
                  {media.name} · {media.status === "READY" ? "Disponible" : "No disponible"}
                  {decorative ? " · Decorativa" : altOverride && ` · Texto alternativo: ${altOverride}`}
                </li>
              ))}
            </ul> : <p>Sin archivos asociados.</p>}
          </section>
        ))}
      </div>
    </section>
  );
}
