// código nuevo edizon
import { notFound } from "next/navigation";
import { Feedback } from "../../../../components/feedback/feedback";
// código nuevo edizon
import { CanvaUnifiedVisualStudioWorkspace } from "../../../../features/editor/canva-unified-visual-studio-workspace";
// código nuevo edizon
import { BlogArticleClassicEditorWorkspace } from "../../../../features/posts/blog-article-classic-editor-workspace";
import { type StudioDraft } from "../../../../features/editor/section-builder-types";
import { type AuthorChoices } from "../../../../features/posts/article-author";
import { type ScheduleData } from "../../../../features/posts/article-schedule";
import { type Term, type TermSelection } from "../../../../features/posts/article-taxonomy";
import { previewRenderer } from "../../../../features/preview/renderer-origin";
import { type BasicSeoData } from "../../../../features/seo/basic-seo";
import { adminGet } from "../../../../lib/admin-api";
import { getAdminSession } from "../../../../lib/admin-session";

type Draft = {
  title: string;
  updatedAt: string;
  schemaVersion: number;
  lockVersion: number;
  baseRevisionId: string | null;
  pendingRoute: { path: string } | null;
  blocks: unknown;
  content: { kind: string; locale: string; publishedRevisionId: string | null; routes: { path: string }[] };
};

export default async function DraftPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  // código nuevo edizon
  searchParams: Promise<{ recuperado?: string; volver?: string; seccion?: string }>;
}) {
  const { id } = await params;
  const { recuperado, volver, seccion } = await searchParams;
  const restored = recuperado === "1";
  const articleBack = typeof volver === "string" && /^\/articulos(?:\?[a-zA-Z0-9_%&=+.-]*)?$/.test(volver)
    ? volver : "/articulos";
  const response = await adminGet(`/api/admin/dashboard/drafts/${encodeURIComponent(id)}`, "content.read");
  if (response.status === 400) notFound();
  if (!response.ok) throw new Error("No se pudo cargar el borrador");
  const draft = await response.json() as Draft;
  const { user } = await getAdminSession();

  const editable = await adminGet(`/api/admin/drafts/${encodeURIComponent(id)}/editor`, "content.read");
  if (!editable.ok) throw new Error("No se pudo abrir el editor");
  const editor = await editable.json() as StudioDraft;

  let author: AuthorChoices | undefined;
  let taxonomy: { terms: Term[]; selection: TermSelection } | undefined;
  if (draft.content.kind === "ARTICLE" && user.permissions.includes("content.write")) {
    const [terms, selection, authors] = await Promise.all([
      adminGet(`/api/admin/taxonomy?locale=${encodeURIComponent(draft.content.locale)}`, "content.read"),
      adminGet(`/api/admin/posts/${encodeURIComponent(id)}/taxonomy`, "content.read"),
      adminGet(`/api/admin/posts/${encodeURIComponent(id)}/author`, "content.read"),
    ]);
    if (!terms.ok || !selection.ok || !authors.ok) throw new Error("No se pudo abrir la clasificación del artículo");
    author = await authors.json() as AuthorChoices;
    taxonomy = { terms: await terms.json() as Term[], selection: await selection.json() as TermSelection };
  }

  let peerId:string|undefined;
  let previewRevisions: { id: string; sequence: number; published: boolean }[] = [];
  const history = await adminGet(`/api/admin/drafts/${encodeURIComponent(id)}/revisions`, "content.read");
  if (history.ok) {
    const data=await history.json(); peerId=data.peerId; previewRevisions=data.entries;
  }

  let schedule: ScheduleData | undefined;
  if (draft.content.kind === "ARTICLE" && user.permissions.includes("content.schedule")) {
    const result = await adminGet(`/api/admin/posts/${encodeURIComponent(id)}/schedule`, "content.read");
    if (!result.ok) throw new Error("No se pudo consultar la programación");
    schedule = await result.json() as ScheduleData;
  }

  let seo: BasicSeoData | undefined;
  if (["PAGE", "ARTICLE"].includes(draft.content.kind) && user.permissions.includes("seo.manage") &&
    user.permissions.includes("content.write")) {
    const result = await adminGet(`/api/admin/drafts/${encodeURIComponent(id)}/seo`, "seo.manage");
    if (!result.ok) throw new Error("No se pudieron consultar los ajustes SEO");
    seo = await result.json() as BasicSeoData;
  }

  const canWrite = user.permissions.includes("content.write");
  const canPublish = user.permissions.includes("content.publish");
  const canArchive = canWrite && canPublish &&
    ["PAGE", "PRACTICE_AREA", "FAQ", "PROFILE", "ARTICLE"].includes(draft.content.kind);

  return (
    <>
      {restored && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2">
          <Feedback state="saved" message="Contenido recuperado como borrador." />
        </div>
      )}
      {/* código nuevo edizon */}
      {draft.content.kind === "ARTICLE" ? (
        <BlogArticleClassicEditorWorkspace peerId={peerId}
          id={id}
          draft={editor}
          locale={draft.content.locale}
          backHref={articleBack}
          publishedPath={draft.content.routes[0]?.path ?? null}
          pendingPath={draft.pendingRoute?.path ?? null}
          isPublished={!!draft.content.publishedRevisionId}
          canReadMedia={user.permissions.includes("media.read")}
          canPublish={canPublish}
          canWrite={canWrite}
          renderer={previewRenderer()}
          revisions={previewRevisions}
          seo={seo}
          author={author}
          taxonomy={taxonomy}
          schedule={schedule}
          canArchive={canArchive}
        />
      ) : (
        <CanvaUnifiedVisualStudioWorkspace
          id={id}
          draft={editor}
          contentKind={draft.content.kind}
          locale={draft.content.locale}
          peerId={peerId} backHref={"/paginas?locale="+draft.content.locale}
          publishedPath={draft.content.routes[0]?.path ?? null}
          pendingPath={draft.pendingRoute?.path ?? null}
          isPublished={!!draft.content.publishedRevisionId}
          canReadMedia={user.permissions.includes("media.read")}
          canPublish={canPublish}
          canWrite={canWrite}
          renderer={previewRenderer()}
          revisions={previewRevisions}
          seo={seo}
          author={author}
          taxonomy={taxonomy}
          schedule={schedule}
          canArchive={canArchive}
          initialSectionId={typeof seccion === "string" ? seccion : undefined}
        />
      )}
    </>
  );
}
