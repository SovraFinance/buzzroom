import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { canEditArticle } from "@/lib/article-access";
import { ArticleEditor, type EditorArticle } from "@/components/admin/article-editor";
import { SectionTitle } from "@/components/admin/ui";

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePermission("dashboard:view");

  const article = await prisma.article.findUnique({ where: { id }, include: { tags: true } });
  if (!article || article.deletedAt) notFound();

  if (!canEditArticle(user, article) && !hasPermission(user.role, "articles:edit:any")) {
    redirect(`/admin/articles?denied=${article.id}`);
  }

  const [categories, authors, tags] = await Promise.all([
    prisma.category.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }),
    prisma.author.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" }, take: 60 }),
  ]);

  const editorArticle: EditorArticle = {
    id: article.id,
    title: article.title,
    slug: article.slug,
    subtitle: article.subtitle ?? "",
    excerpt: article.excerpt ?? "",
    content: article.content,
    coverMediaId: article.coverMediaId,
    coverCaption: article.coverCaption ?? "",
    socialMediaId: article.socialMediaId,
    seoTitle: article.seoTitle ?? "",
    seoDescription: article.seoDescription ?? "",
    categoryId: article.categoryId,
    authorId: article.authorId,
    tagIds: article.tags.map((t) => t.tagId),
    isFeatured: article.isFeatured,
    isBreaking: article.isBreaking,
    status: article.status,
    reviewNote: article.reviewNote,
    scheduledAt: article.scheduledAt?.toISOString() ?? null,
    publishedAt: article.publishedAt?.toISOString() ?? null,
  };

  return (
    <>
      <SectionTitle title="Edit article" subtitle={`Status: ${article.status.replace("_", " ").toLowerCase()} · ${article.viewCount} views`} />
      <ArticleEditor
        article={editorArticle}
        categories={categories.map((c) => ({ id: c.id, name: c.name, color: c.color }))}
        authors={authors.map((a) => ({ id: a.id, name: a.name, position: a.position }))}
        tags={tags.map((t) => ({ id: t.id, name: t.name }))}
        permissions={{
          canEditAny: hasPermission(user.role, "articles:edit:any"),
          canSubmit: hasPermission(user.role, "articles:submit"),
          canReview: hasPermission(user.role, "articles:review"),
          canPublish: hasPermission(user.role, "articles:publish"),
          canArchive: hasPermission(user.role, "articles:archive"),
          canUnpublish: hasPermission(user.role, "articles:unpublish"),
        }}
        canPickAuthor={hasPermission(user.role, "articles:edit:any")}
      />
    </>
  );
}
