import { Fragment, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";

type ImageRenderer = (id: string, usageId: string) => ReactNode;

export function documentImages(node: JSONContent): Set<string> {
  return new Set((node.content ?? []).flatMap((child) =>
    child.type === "libraryImage" ? [`document.media.${child.attrs?.usageId}`] : [...documentImages(child)]));
}

function render(node: JSONContent, image?: ImageRenderer): ReactNode {
  const children = node.content?.map((child, index) => <Fragment key={index}>{render(child, image)}</Fragment>);
  switch (node.type) {
    case "doc": return children;
    case "paragraph": return <p>{children}</p>;
    case "heading": return node.attrs?.level === 3 ? <h3 className="font-semibold">{children}</h3> : <h2 className="text-xl font-semibold">{children}</h2>;
    case "text": return node.marks?.reduce<ReactNode>((text, mark) => {
      if (mark.type === "bold") return <strong>{text}</strong>;
      if (mark.type === "italic") return <em>{text}</em>;
      if (mark.type === "link") return <a href={mark.attrs?.href} className="underline">{text}</a>;
      return text;
    }, node.text) ?? node.text;
    case "hardBreak": return <br />;
    case "blockquote": return <blockquote className="border-l-4 pl-3">{children}</blockquote>;
    case "orderedList": return <ol className="list-decimal pl-6" start={node.attrs?.start}>{children}</ol>;
    case "bulletList": return <ul className="list-disc pl-6">{children}</ul>;
    case "libraryImage": {
      // código nuevo edizon
      const widthPct = typeof node.attrs?.widthPct === "number" ? node.attrs.widthPct : undefined;
      const align = typeof node.attrs?.align === "string" ? node.attrs.align : "center";
      const caption = typeof node.attrs?.caption === "string" ? node.attrs.caption : "";
      const alignClass =
        align === "float-left"
          ? "float-left mr-5 mb-3 max-w-[65%]"
          : align === "float-right"
            ? "float-right ml-5 mb-3 max-w-[65%]"
            : align === "left"
              ? "mr-auto"
              : align === "right"
                ? "ml-auto"
                : "mx-auto";
      return (
        <figure className={`my-4 max-w-full ${align === "full" ? "w-full" : alignClass}`} style={widthPct && align !== "full" ? { width: `${widthPct}%` } : undefined}>
          {image?.(node.attrs?.imageId, node.attrs?.usageId) ?? null}
          {caption && <figcaption className="mt-1.5 text-center text-xs text-cms-muted">{caption}</figcaption>}
        </figure>
      );
    }
    case "table": return <div className="overflow-x-auto"><table className="w-full border-collapse"><tbody>{children}</tbody></table></div>;
    case "tableRow": return <tr>{children}</tr>;
    case "tableCell": return <td className="border p-2">{children}</td>;
    case "tableHeader": return <th scope="col" className="border p-2">{children}</th>;
    case "listItem": return <li>{children}</li>;
    default: return null;
  }
}

export function RichTextRenderer({ document, image }: { document: unknown; image?: ImageRenderer }) {
  if (!document || typeof document !== "object") return null;
  return <div className="space-y-2 break-words">{render(document as JSONContent, image)}</div>;
}
