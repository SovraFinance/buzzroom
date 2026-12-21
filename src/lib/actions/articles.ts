"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePermission, getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import {
  articleDraftSchema,
  articleBaseSchema,
  scheduleSchema,
} from "@/lib/validation";
import { canEditArticle, canSubmitArticle, canReview, canPublish, isOwnedByUser } from "@/lib/article-access";
import { htmlToPlainText, readingTimeMinutes, sanitizeArticleHtml, slugify } from "@/lib/utils";
import { logAudit, AUDIT_ACTIONS } from "@/lib/audit";
import type { ArticleStatus } from "@prisma/client";

export interface ActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  data?: T;
  fieldErrors?: Record<string, string>;
}

function zodErrors(error: { issues: Array<{ path: (string | number)[]; message: string }> }): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || `story-${Date.now()}`;
  let candidate = root;
  let n = 1;
  // allow slug reuse when it belongs to the same (soft-deleted) article being edited
  for (;;) {
    const clash = await prisma.article.findFirst({ where: { slug: candidate, deletedAt: null, ...(excludeId ? { id: { not: excludeId } } : {}) } });
    if (!clash) return candidate;
    n += 1;
    candidate = `${root}-${n}`;
  }
}

function deriveMeta(content: string) {
  const plain = htmlToPlainText(content);
  return { plainText: plain, readingTime: readingTimeMinutes(plain) };
}

async function revalidateSite() {
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Create / update
// ---------------------------------------------------------------------------

export async function createArticle(input: unknown): Promise<ActionResult<{ id: string; slug: string }>> {  const user = await requirePermission("articles:create");
  const parsed = articleDraftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  if (!data.categoryId) {
    return { ok: false, message: "Pick a category before saving.", fieldErrors: { categoryId: "Required" } };
  }

  const slug = await uniqueSlug(data.slug || data.title);
  const meta = deriveMeta(data.content ?? "");

  const article = await prisma.article.create({
    data: {
      title: data.title,
      slug,
      subtitle: data.subtitle || null,
      excerpt: data.excerpt || null,
      content: sanitizeArticleHtml(data.content ?? ""),
      status: "DRAFT",
      coverMediaId: data.coverMediaId || null,
      coverCaption: data.coverCaption || null,
      socialMediaId: data.socialMediaId || null,
      seoTitle: data.seoTitle || null,
      seoDescription: data.seoDescription || null,
      categoryId: data.categoryId!,
      authorId: data.authorId || (await resolveAuthorId(user.id)),
      createdById: user.id,
      updatedById: user.id,
      tags: { create: (data.tagIds ?? []).map((tagId) => ({ tagId })) },
      ...meta,
    },
  });

  await prisma.articleRevision.create({
    data: {
      articleId: article.id,
      title: article.title,
      content: article.content,
      excerpt: article.excerpt,
      status: article.status,
      note: "Initial draft",
      createdById: user.id,
    },
  });

  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_CREATE, entityType: "Article", entityId: article.id, metadata: { title: article.title } });
  revalidateSite();
  return { ok: true, data: { id: article.id, slug: article.slug }, message: "Draft created" };
}

export async function updateArticle(id: string, input: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
  const user = await requirePermission("dashboard:view");
  const existing = await prisma.article.findUnique({ where: { id }, include: { tags: true } });
  if (!existing || existing.deletedAt) return { ok: false, message: "Article not found" };
  if (!canEditArticle(user, existing)) return { ok: false, message: "You cannot edit this article at its current stage." };

  const parsed = articleBaseSchema.partial().safeParse(input);
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slug =
    data.slug !== undefined && data.slug !== existing.slug
      ? await uniqueSlug(data.slug || data.title || existing.title, id)
      : existing.slug;

  const content = data.content !== undefined ? sanitizeArticleHtml(data.content) : undefined;
  const meta = content !== undefined ? deriveMeta(content) : {};

  const updated = await prisma.$transaction(async (tx) => {
    const article = await tx.article.update({
      where: { id },
      data: {
        title: data.title ?? existing.title,
        slug,
        subtitle: data.subtitle !== undefined ? data.subtitle || null : undefined,
        excerpt: data.excerpt !== undefined ? data.excerpt || null : undefined,
        content: content ?? undefined,
        plainText: (meta as { plainText?: string }).plainText ?? undefined,
        readingTime: (meta as { readingTime?: number }).readingTime ?? undefined,
        coverMediaId: data.coverMediaId !== undefined ? data.coverMediaId || null : undefined,
        coverCaption: data.coverCaption !== undefined ? data.coverCaption || null : undefined,
        socialMediaId: data.socialMediaId !== undefined ? data.socialMediaId || null : undefined,
        seoTitle: data.seoTitle !== undefined ? data.seoTitle || null : undefined,
        seoDescription: data.seoDescription !== undefined ? data.seoDescription || null : undefined,
        categoryId: data.categoryId || undefined,
        authorId: data.authorId || undefined,
        isFeatured: data.isFeatured ?? undefined,
        isBreaking: data.isBreaking ?? undefined,
        updatedById: user.id,
        updatedContentAt: content !== undefined ? new Date() : undefined,
        tags: data.tagIds
          ? {
              deleteMany: {},
              create: data.tagIds.map((tagId) => ({ tagId })),
            }
          : undefined,
      },
      include: { tags: true },
    });

    await tx.articleRevision.create({
      data: {
        articleId: article.id,
        title: article.title,
        content: article.content,
        excerpt: article.excerpt,
        status: article.status,
        note: "Saved from editor",
        createdById: user.id,
      },
    });

    return article;
  });

  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_UPDATE, entityType: "Article", entityId: id, metadata: { title: updated.title } });
  revalidateSite();
  return { ok: true, data: { id: updated.id, slug: updated.slug }, message: "Saved" };
}

async function resolveAuthorId(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { authorProfile: true } });
  if (user?.authorProfile) return user.authorProfile.id;
  const settings = await prisma.siteSetting.findUnique({ where: { key: "settings.editorial" } });
  const defaultAuthorId = (settings?.value as { defaultAuthorId?: string } | undefined)?.defaultAuthorId;
  if (defaultAuthorId) {
    const author = await prisma.author.findUnique({ where: { id: defaultAuthorId } });
    if (author) return author.id;
  }
  const fallback = await prisma.author.findFirst({ where: { deletedAt: null, isActive: true }, orderBy: { createdAt: "asc" } });
  if (!fallback) throw new Error("No authors exist. Create an author first.");
  return fallback.id;
}

// ---------------------------------------------------------------------------
// Status transitions
// ---------------------------------------------------------------------------

async function loadForTransition(id: string) {
  const user = await requirePermission("dashboard:view");
  const article = await prisma.article.findUnique({ where: { id } });
  if (!article || article.deletedAt) return { error: "Article not found" as const, user };
  return { article, user };
}

export async function submitForReview(id: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!canSubmitArticle(user, article)) return { ok: false, message: "You cannot submit this article for review." };
  if (!article.categoryId || !article.authorId) return { ok: false, message: "Pick a category and author before submitting." };

  await prisma.article.update({ where: { id }, data: { status: "PENDING_REVIEW", reviewNote: null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_SUBMIT, entityType: "Article", entityId: id, metadata: { title: article.title } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Submitted for review" };
}

export async function approveArticle(id: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!canReview(user)) return { ok: false, message: "You do not have review permissions." };
  if (article.status !== "PENDING_REVIEW") return { ok: false, message: "Only articles pending review can be approved." };

  await prisma.article.update({ where: { id }, data: { status: "APPROVED", reviewNote: null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_APPROVE, entityType: "Article", entityId: id, metadata: { title: article.title } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Approved" };
}

export async function requestRevisions(id: string, note: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!canReview(user)) return { ok: false, message: "You do not have review permissions." };
  if (article.status !== "PENDING_REVIEW") return { ok: false, message: "Only pending articles can be sent back." };
  if (!note.trim()) return { ok: false, message: "Add a short note explaining the requested revisions." };

  await prisma.article.update({ where: { id }, data: { status: "DRAFT", reviewNote: note.trim() } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_REJECT, entityType: "Article", entityId: id, metadata: { title: article.title, note } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Revisions requested" };
}

export async function publishArticle(id: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!canPublish(user)) return { ok: false, message: "You do not have publish permissions." };
  if (["PUBLISHED"].includes(article.status)) return { ok: false, message: "Article is already live." };
  if (!article.categoryId || !article.authorId) return { ok: false, message: "Pick a category and author before publishing." };

  await prisma.article.update({
    where: { id },
    data: { status: "PUBLISHED", publishedAt: article.publishedAt ?? new Date(), scheduledAt: null, reviewNote: null },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_PUBLISH, entityType: "Article", entityId: id, metadata: { title: article.title } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Published" };
}

export async function scheduleArticle(id: string, scheduledAt: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!canPublish(user)) return { ok: false, message: "You do not have scheduling permissions." };

  const parsed = scheduleSchema.safeParse({ scheduledAt });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid schedule time" };

  await prisma.article.update({ where: { id }, data: { status: "SCHEDULED", scheduledAt: parsed.data.scheduledAt, reviewNote: null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_SCHEDULE, entityType: "Article", entityId: id, metadata: { title: article.title, scheduledAt } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: `Scheduled for ${parsed.data.scheduledAt.toLocaleString()}` };
}

export async function unpublishArticle(id: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!hasPermission(user.role, "articles:unpublish")) return { ok: false, message: "You do not have unpublish permissions." };
  if (article.status !== "PUBLISHED") return { ok: false, message: "Only live articles can be unpublished." };

  await prisma.article.update({ where: { id }, data: { status: "DRAFT", scheduledAt: null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_UNPUBLISH, entityType: "Article", entityId: id, metadata: { title: article.title } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Unpublished — back to draft" };
}

export async function archiveArticle(id: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!hasPermission(user.role, "articles:archive")) return { ok: false, message: "You do not have archive permissions." };

  await prisma.article.update({ where: { id }, data: { status: "ARCHIVED", scheduledAt: null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_ARCHIVE, entityType: "Article", entityId: id, metadata: { title: article.title } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Archived" };
}

export async function deleteArticle(id: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  const allowed = hasPermission(user.role, "articles:delete") && (hasPermission(user.role, "articles:edit:any") || isOwnedByUser(user, article));
  if (!allowed) return { ok: false, message: "You do not have delete permissions." };

  // Soft delete: public site stops showing it immediately; media/library untouched.
  await prisma.article.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_DELETE, entityType: "Article", entityId: id, metadata: { title: article.title } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Deleted" };
}

export async function duplicateArticle(id: string): Promise<ActionResult<{ id: string }>> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!hasPermission(user.role, "articles:create")) return { ok: false, message: "You cannot create articles." };
  if (!canEditArticle(user, article) && !hasPermission(user.role, "articles:edit:any")) {
    return { ok: false, message: "You cannot duplicate this article." };
  }

  const slug = await uniqueSlug(`${article.title}-copy`);
  const copy = await prisma.article.create({
    data: {
      title: `${article.title} (copy)`,
      slug,
      subtitle: article.subtitle,
      excerpt: article.excerpt,
      content: article.content,
      plainText: article.plainText,
      readingTime: article.readingTime,
      status: "DRAFT",
      coverMediaId: article.coverMediaId,
      coverCaption: article.coverCaption,
      socialMediaId: article.socialMediaId,
      seoTitle: article.seoTitle,
      seoDescription: article.seoDescription,
      categoryId: article.categoryId,
      authorId: article.authorId,
      createdById: user.id,
      updatedById: user.id,
      tags: { create: (await prisma.articleTag.findMany({ where: { articleId: id } })).map((t) => ({ tagId: t.tagId })) },
    },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_DUPLICATE, entityType: "Article", entityId: copy.id, metadata: { from: id } });
  revalidatePath("/admin/articles");
  return { ok: true, data: { id: copy.id }, message: "Duplicated" };
}

export async function publishNowWithDate(id: string, publishedAt: string): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!canPublish(user)) return { ok: false, message: "You do not have publish permissions." };
  const date = new Date(publishedAt);
  if (Number.isNaN(date.getTime())) return { ok: false, message: "Invalid date" };
  await prisma.article.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: date, scheduledAt: null, reviewNote: null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_PUBLISH, entityType: "Article", entityId: id, metadata: { publishedAt: date.toISOString() } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Published" };
}

export async function updateArticleFlags(id: string, flags: { isFeatured?: boolean; isBreaking?: boolean }): Promise<ActionResult> {
  const { article, user, error } = await loadForTransition(id);
  if (error || !article) return { ok: false, message: error };
  if (!hasPermission(user.role, "articles:edit:any")) return { ok: false, message: "Editor permissions required." };
  await prisma.article.update({ where: { id }, data: flags });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.ARTICLE_UPDATE, entityType: "Article", entityId: id, metadata: { flags } });
  revalidatePath("/admin/articles");
  revalidateSite();
  return { ok: true, message: "Updated" };
}

export async function listReviewable(id: string): Promise<{ status: ArticleStatus } | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const article = await prisma.article.findUnique({ where: { id }, select: { status: true } });
  return article;
}
