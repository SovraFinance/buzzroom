import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { ArticleEditor, type EditorArticle } from "@/components/admin/article-editor";
import { SectionTitle } from "@/components/admin/ui";
import { EmptyState } from "@/components/admin/ui";
import Link from "next/link";

export default async function NewArticlePage() {
  const user = await requirePermission("articles:create");

  const [categories, authors, tags] = await Promise.all([
    prisma.category.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
    prisma.author.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" }, take: 60 }),
  ]);

  if (categories.length === 0 || authors.length === 0) {
    return (
      <EmptyState
        title="Setup needed"
        message="Create at least one category and one author before writing articles."
        action={
          <div className="flex justify-center gap-3">
            <Link href="/admin/categories"><button className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">Create category</button></Link>
            <Link href="/admin/authors"><button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">Create author</button></Link>
          </div>
        }
      />
    );
  }

  const canPickAuthor = hasPermission(user.role, "articles:edit:any");
  const defaultAuthor =
    authors.find((a) => a.name === user.name) ??
    authors.find((a) => a.email === user.email) ??
    authors[0];

  const article: EditorArticle = {
    id: null,
    title: "",
    slug: "",
    subtitle: "",
    excerpt: "",
    content: "",
    coverMediaId: null,
    coverCaption: "",
    socialMediaId: null,
    seoTitle: "",
    seoDescription: "",
    categoryId: "",
    authorId: canPickAuthor ? "" : defaultAuthor?.id ?? "",
    tagIds: [],
    isFeatured: false,
    isBreaking: false,
    status: "DRAFT",
    reviewNote: null,
    scheduledAt: null,
    publishedAt: null,
  };

  return (
    <>
      <SectionTitle title="New article" subtitle="Write, save drafts, and submit for review." />
      <ArticleEditor
        article={article}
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
        canPickAuthor={canPickAuthor}
      />
    </>
  );
}
