// código nuevo edizon
import { Pencil } from "lucide-react";
import { RichTextRenderer } from "../rich-text/rich-text-renderer";
import type { EditorBlock } from "../editor/draft-editor";

type Asset = { id: string; alt: string; width?: number | null; height?: number | null };
export type PreviewDocument = {
  id: string;
  path: string;
  locale: string;
  revision: { id: string; blocks: EditorBlock[] };
  metadata: { title?: string; media?: Record<string, Asset>; authors?: { name: string }[]; taxonomies?: { name: string }[] };
};

const text = (value: unknown) => typeof value === "string" ? value : "";

export function EditorialDocument({
  document,
  images,
  selectedId,
  onSelectBlock,
}: {
  document: PreviewDocument;
  images: Record<string, string>;
  selectedId?: string;
  onSelectBlock?: (blockId: string) => void;
}) {
  const assets = document.metadata.media ?? {};

  function media(block: EditorBlock, path: string) {
    const asset = assets[`block:${block.id}:${path}`];
    if (!asset) return null;
    if (!images[asset.id]) return <p className="text-sm">Imagen temporalmente no disponible.</p>;
    return <img src={images[asset.id]} alt={asset.alt} width={asset.width ?? undefined} height={asset.height ?? undefined}
      className="max-h-80 max-w-full rounded object-contain" />;
  }

  return (
    <div lang={document.locale} className="grid gap-4 bg-cms-background p-4">
      {document.metadata.authors?.length ? <p>{document.metadata.authors.map(({ name }) => name).join(", ")}</p> : null}
      {document.metadata.taxonomies?.length ? <p>{document.metadata.taxonomies.map(({ name }) => name).join(" · ")}</p> : null}
      {document.revision.blocks.map((block) => {
        const data = block.data;
        const heading = text(data.heading) || text(data.title);
        const introduction = text(data.intro) || text(data.content) || text(data.notice) || text(data.caption);
        const links = Array.isArray(data.links) ? data.links : data.link ? [data.link] : [];
        const items = Array.isArray(data.items) ? data.items : [];
        const cover = media(block, "imageId") ?? media(block, "logoId");
        const split = block.variant === "split" && cover;
        const isSelected = selectedId === block.id;
        return (
          <section key={block.id} id={block.anchor ? `preview-${block.anchor}` : undefined}
            onClick={onSelectBlock ? () => onSelectBlock(block.id) : undefined}
            className={`group relative grid gap-4 rounded-lg border bg-cms-surface p-4 [overflow-wrap:anywhere] transition ${
              onSelectBlock ? "cursor-pointer hover:border-cms-gold" : ""
            } ${isSelected ? "border-2 border-cms-action ring-2 ring-cms-action/15" : "border-cms-border"} ${
              split ? "@2xl:grid-cols-2" : block.variant === "centered" ? "text-center" : ""
            }`}>
            {onSelectBlock && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onSelectBlock(block.id); }}
                className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-cms-gold px-2.5 py-1 text-xs font-bold text-[#241307] shadow-xs transition hover:brightness-95"
              >
                <Pencil className="h-3 w-3" />
                <span>Editar</span>
              </button>
            )}
            <div className="grid min-w-0 content-start gap-3">
              {text(data.eyebrow) && <p className="text-sm">{text(data.eyebrow)}</p>}
              {heading && <h3 className={block.type === "hero" ? "text-2xl font-semibold" : "text-xl font-semibold"}>{heading}</h3>}
              {data.document ? <RichTextRenderer document={data.document} image={(_, usageId) => media(block, `document.media.${usageId}`)} /> : introduction && <p className="whitespace-pre-wrap">{introduction}</p>}
              {links.length > 0 && <ul className="flex flex-wrap gap-2" aria-label="Botones">
                {links.map((link, i) => (
                  <li key={i}><span className="inline-flex min-h-touch items-center rounded bg-cms-action px-3 text-white"
                    title={typeof link?.href === "string" ? link.href : undefined}>{text(link?.label)}</span></li>
                ))}
              </ul>}
            </div>
            {cover}
            {items.length > 0 && <ul className="grid min-w-0 gap-3">
              {items.map((item, index) => {
                const thumbnail = media(block, `items.${index}.imageId`) ?? media(block, `items.${index}.posterId`);
                return <li key={index} className="grid min-w-0 gap-1">
                  {thumbnail}
                  <p className="font-semibold">{text(item?.title) || text(item?.name) || text(item?.label) || text(item?.question) || text(item?.author)}</p>
                  <p className="whitespace-pre-wrap">{text(item?.text) || text(item?.quote) || text(item?.answer) || text(item?.address)}</p>
                </li>;
              })}
            </ul>}
          </section>
        );
      })}
    </div>
  );
}
