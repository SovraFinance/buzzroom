"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { microblogSchema, quizSchema, eventSchema, videoSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { youtubeIdFromUrl } from "@/lib/quiz";
import { logAudit } from "@/lib/audit";
import type { ActionResult } from "./articles";

function zodErrors(error: { issues: Array<{ path: (string | number)[]; message: string }> }): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Microblogs
// ---------------------------------------------------------------------------

export async function createMicroblog(input: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
  const user = await requirePermission("articles:create");
  const parsed = microblogSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slugBase = data.slug || data.title;
  let slug = slugify(slugBase);
  let n = 1;
  while (await prisma.microblog.findUnique({ where: { slug } })) slug = `${slugify(slugBase)}-${++n}`;

  const created = await prisma.microblog.create({
    data: {
      title: data.title,
      slug,
      description: data.description || null,
      coverMediaId: data.coverMediaId || null,
      socialMediaId: data.socialMediaId || null,
      seoTitle: data.seoTitle || null,
      seoDescription: data.seoDescription || null,
      categoryId: data.categoryId || null,
      authorId: data.authorId || null,
      isFeatured: data.isFeatured,
      status: "DRAFT",
      slides: {
        create: data.slides.map((s, i) => ({
          order: i,
          title: s.title || null,
          body: s.body,
          mediaId: s.mediaId || null,
        })),
      },
    },
  });
  await logAudit({ userId: user.id, action: "microblog.create", entityType: "Microblog", entityId: created.id, metadata: { title: created.title } });
  revalidatePath("/", "layout");
  return { ok: true, data: { id: created.id, slug: created.slug }, message: "Microblog draft created" };
}

export async function updateMicroblog(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("articles:edit:any");
  const existing = await prisma.microblog.findFirst({ where: { id, deletedAt: null } });
  if (!existing) return { ok: false, message: "Microblog not found" };
  const parsed = microblogSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slugBase = data.slug || data.title;
  let slug = slugify(slugBase);
  let n = 1;
  while (await prisma.microblog.findFirst({ where: { slug, id: { not: id } } })) slug = `${slugify(slugBase)}-${++n}`;

  await prisma.$transaction(async (tx) => {
    await tx.microblog.update({
      where: { id },
      data: {
        title: data.title,
        slug,
        description: data.description || null,
        coverMediaId: data.coverMediaId || null,
        socialMediaId: data.socialMediaId || null,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        categoryId: data.categoryId || null,
        authorId: data.authorId || null,
        isFeatured: data.isFeatured,
      },
    });
    // replace slides wholesale (simplest reliable ordering)
    await tx.microblogSlide.deleteMany({ where: { microblogId: id } });
    if (data.slides.length) {
      await tx.microblogSlide.createMany({
        data: data.slides.map((s, i) => ({
          microblogId: id,
          order: i,
          title: s.title || null,
          body: s.body,
          mediaId: s.mediaId || null,
        })),
      });
    }
  });

  await logAudit({ userId: user.id, action: "microblog.update", entityType: "Microblog", entityId: id, metadata: { title: data.title } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Microblog saved" };
}

export async function publishMicroblog(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:publish");
  const mb = await prisma.microblog.findFirst({ where: { id, deletedAt: null } });
  if (!mb) return { ok: false, message: "Microblog not found" };
  if (mb.status === "PUBLISHED") return { ok: false, message: "Already published" };
  await prisma.microblog.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: mb.publishedAt ?? new Date() } });
  await logAudit({ userId: user.id, action: "microblog.publish", entityType: "Microblog", entityId: id, metadata: { title: mb.title } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Microblog published" };
}

export async function unpublishMicroblog(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:unpublish");
  const mb = await prisma.microblog.findFirst({ where: { id, deletedAt: null } });
  if (!mb) return { ok: false, message: "Microblog not found" };
  await prisma.microblog.update({ where: { id }, data: { status: "DRAFT" } });
  await logAudit({ userId: user.id, action: "microblog.unpublish", entityType: "Microblog", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Microblog unpublished" };
}

export async function deleteMicroblog(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:delete");
  await prisma.microblog.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await logAudit({ userId: user.id, action: "microblog.delete", entityType: "Microblog", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Microblog deleted" };
}

// ---------------------------------------------------------------------------
// Quizzes
// ---------------------------------------------------------------------------

export async function createQuiz(input: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
  const user = await requirePermission("articles:create");
  const parsed = quizSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slugBase = data.slug || data.title;
  let slug = slugify(slugBase);
  let n = 1;
  while (await prisma.quiz.findUnique({ where: { slug } })) slug = `${slugify(slugBase)}-${++n}`;

  const quiz = await prisma.quiz.create({
    data: {
      title: data.title,
      slug,
      description: data.description || null,
      kind: data.kind,
      coverMediaId: data.coverMediaId || null,
      seoTitle: data.seoTitle || null,
      seoDescription: data.seoDescription || null,
      isFeatured: data.isFeatured,
      status: "DRAFT",
      results: {
        create: data.results.map((r, i) => ({
          order: i,
          title: r.title,
          description: r.description,
          imageId: r.imageMediaId || null,
          minScore: data.kind === "KNOWLEDGE" ? (r.minScore ?? 0) : null,
        })),
      },
      questions: {
        create: data.questions.map((q, i) => ({
          order: i,
          prompt: q.prompt,
        })),
      },
    },
    include: { questions: { orderBy: { order: "asc" } }, results: { orderBy: { order: "asc" } } },
  });

  // map answers: client sends resultKey; map to created result ids by order
  const resultIdByKey = new Map(data.results.map((r, i) => [r.key, quiz.results[i]?.id]));
  for (const [qi, q] of data.questions.entries()) {
    const question = quiz.questions[qi];
    await prisma.quizAnswer.createMany({
      data: q.answers.map((a, ai) => ({
        questionId: question.id,
        order: ai,
        text: a.text,
        isCorrect: Boolean(a.isCorrect),
        resultId: a.resultKey ? resultIdByKey.get(a.resultKey) ?? null : null,
      })),
    });
  }

  await logAudit({ userId: user.id, action: "quiz.create", entityType: "Quiz", entityId: quiz.id, metadata: { title: quiz.title } });
  revalidatePath("/", "layout");
  return { ok: true, data: { id: quiz.id, slug: quiz.slug }, message: "Quiz draft created" };
}

export async function updateQuiz(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("articles:edit:any");
  const existing = await prisma.quiz.findFirst({ where: { id, deletedAt: null } });
  if (!existing) return { ok: false, message: "Quiz not found" };
  const parsed = quizSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slugBase = data.slug || data.title;
  let slug = slugify(slugBase);
  let n = 1;
  while (await prisma.quiz.findFirst({ where: { slug, id: { not: id } } })) slug = `${slugify(slugBase)}-${++n}`;

  await prisma.$transaction(async (tx) => {
    await tx.quiz.update({
      where: { id },
      data: {
        title: data.title,
        slug,
        description: data.description || null,
        kind: data.kind,
        coverMediaId: data.coverMediaId || null,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        isFeatured: data.isFeatured,
      },
    });
    // replace questions/answers/results wholesale
    await tx.quizAnswer.deleteMany({ where: { question: { quizId: id } } });
    await tx.quizQuestion.deleteMany({ where: { quizId: id } });
    await tx.quizResult.deleteMany({ where: { quizId: id } });
    for (const [i, r] of data.results.entries()) {
      await tx.quizResult.create({
        data: {
          quizId: id,
          order: i,
          title: r.title,
          description: r.description,
          imageId: r.imageMediaId || null,
          minScore: data.kind === "KNOWLEDGE" ? (r.minScore ?? 0) : null,
        },
      });
    }
    const resultRows = await tx.quizResult.findMany({ where: { quizId: id }, orderBy: { order: "asc" } });
    const resultIdByKey = new Map(data.results.map((r, i) => [r.key, resultRows[i]?.id]));
    for (const [qi, q] of data.questions.entries()) {
      const question = await tx.quizQuestion.create({ data: { quizId: id, order: qi, prompt: q.prompt } });
      await tx.quizAnswer.createMany({
        data: q.answers.map((a, ai) => ({
          questionId: question.id,
          order: ai,
          text: a.text,
          isCorrect: Boolean(a.isCorrect),
          resultId: a.resultKey ? resultIdByKey.get(a.resultKey) ?? null : null,
        })),
      });
    }
  });

  await logAudit({ userId: user.id, action: "quiz.update", entityType: "Quiz", entityId: id, metadata: { title: data.title } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Quiz saved" };
}

export async function publishQuiz(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:publish");
  const quiz = await prisma.quiz.findFirst({ where: { id, deletedAt: null } });
  if (!quiz) return { ok: false, message: "Quiz not found" };
  if (quiz.status === "PUBLISHED") return { ok: false, message: "Already published" };
  await prisma.quiz.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: quiz.publishedAt ?? new Date() } });
  await logAudit({ userId: user.id, action: "quiz.publish", entityType: "Quiz", entityId: id, metadata: { title: quiz.title } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Quiz published" };
}

export async function unpublishQuiz(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:unpublish");
  await prisma.quiz.update({ where: { id }, data: { status: "DRAFT" } });
  await logAudit({ userId: user.id, action: "quiz.unpublish", entityType: "Quiz", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Quiz unpublished" };
}

export async function deleteQuiz(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:delete");
  await prisma.quiz.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await logAudit({ userId: user.id, action: "quiz.delete", entityType: "Quiz", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Quiz deleted" };
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

export async function createEvent(input: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
  const user = await requirePermission("articles:create");
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slugBase = data.slug || data.title;
  let slug = slugify(slugBase);
  let n = 1;
  while (await prisma.event.findUnique({ where: { slug } })) slug = `${slugify(slugBase)}-${++n}`;

  const created = await prisma.event.create({
    data: {
      title: data.title,
      slug,
      description: data.description || null,
      coverMediaId: data.coverMediaId || null,
      kind: data.kind,
      startsAt: data.startsAt,
      endsAt: data.endsAt || null,
      venue: data.venue || null,
      location: data.location || null,
      ticketUrl: data.ticketUrl || null,
      isFeatured: data.isFeatured,
      status: "DRAFT",
    },
  });
  await logAudit({ userId: user.id, action: "event.create", entityType: "Event", entityId: created.id, metadata: { title: created.title } });
  revalidatePath("/", "layout");
  return { ok: true, data: { id: created.id, slug: created.slug }, message: "Event draft created" };
}

export async function updateEvent(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("articles:edit:any");
  const existing = await prisma.event.findFirst({ where: { id, deletedAt: null } });
  if (!existing) return { ok: false, message: "Event not found" };
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slugBase = data.slug || data.title;
  let slug = slugify(slugBase);
  let n = 1;
  while (await prisma.event.findFirst({ where: { slug, id: { not: id } } })) slug = `${slugify(slugBase)}-${++n}`;

  await prisma.event.update({
    where: { id },
    data: {
      title: data.title,
      slug,
      description: data.description || null,
      coverMediaId: data.coverMediaId || null,
      kind: data.kind,
      startsAt: data.startsAt,
      endsAt: data.endsAt || null,
      venue: data.venue || null,
      location: data.location || null,
      ticketUrl: data.ticketUrl || null,
      isFeatured: data.isFeatured,
    },
  });
  await logAudit({ userId: user.id, action: "event.update", entityType: "Event", entityId: id, metadata: { title: data.title } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Event saved" };
}

export async function publishEvent(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:publish");
  const ev = await prisma.event.findFirst({ where: { id, deletedAt: null } });
  if (!ev) return { ok: false, message: "Event not found" };
  if (ev.status === "PUBLISHED") return { ok: false, message: "Already published" };
  await prisma.event.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: ev.publishedAt ?? new Date() } });
  await logAudit({ userId: user.id, action: "event.publish", entityType: "Event", entityId: id, metadata: { title: ev.title } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Event published" };
}

export async function unpublishEvent(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:unpublish");
  await prisma.event.update({ where: { id }, data: { status: "DRAFT" } });
  await logAudit({ userId: user.id, action: "event.unpublish", entityType: "Event", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Event unpublished" };
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:delete");
  await prisma.event.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await logAudit({ userId: user.id, action: "event.delete", entityType: "Event", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Event deleted" };
}

// ---------------------------------------------------------------------------
// Videos
// ---------------------------------------------------------------------------

export async function createVideo(input: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
  const user = await requirePermission("articles:create");
  const parsed = videoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const youtubeId = data.youtubeUrl ? youtubeIdFromUrl(data.youtubeUrl) : null;
  if (data.youtubeUrl && !youtubeId) {
    return { ok: false, message: "That doesn't look like a YouTube URL.", fieldErrors: { youtubeUrl: "Invalid YouTube URL" } };
  }
  if (!youtubeId && !data.externalUrl) {
    return { ok: false, message: "Add a YouTube URL or an external social link.", fieldErrors: { youtubeUrl: "YouTube URL or external link required" } };
  }

  const slugBase = data.slug || data.title;
  let slug = slugify(slugBase);
  let n = 1;
  while (await prisma.video.findUnique({ where: { slug } })) slug = `${slugify(slugBase)}-${++n}`;

  const created = await prisma.video.create({
    data: {
      title: data.title,
      slug,
      description: data.description || null,
      youtubeId,
      externalUrl: data.externalUrl || null,
      thumbnailMediaId: data.thumbnailMediaId || null,
      categoryId: data.categoryId || null,
      isFeatured: data.isFeatured,
      status: "DRAFT",
    },
  });
  await logAudit({ userId: user.id, action: "video.create", entityType: "Video", entityId: created.id, metadata: { title: created.title } });
  revalidatePath("/", "layout");
  return { ok: true, data: { id: created.id, slug: created.slug }, message: "Video draft created" };
}

export async function updateVideo(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("articles:edit:any");
  const existing = await prisma.video.findFirst({ where: { id, deletedAt: null } });
  if (!existing) return { ok: false, message: "Video not found" };
  const parsed = videoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const youtubeId = data.youtubeUrl ? youtubeIdFromUrl(data.youtubeUrl) : null;
  if (data.youtubeUrl && !youtubeId) {
    return { ok: false, message: "That doesn't look like a YouTube URL.", fieldErrors: { youtubeUrl: "Invalid YouTube URL" } };
  }

  const slugBase = data.slug || data.title;
  let slug = slugify(slugBase);
  let n = 1;
  while (await prisma.video.findFirst({ where: { slug, id: { not: id } } })) slug = `${slugify(slugBase)}-${++n}`;

  await prisma.video.update({
    where: { id },
    data: {
      title: data.title,
      slug,
      description: data.description || null,
      youtubeId,
      externalUrl: data.externalUrl || null,
      thumbnailMediaId: data.thumbnailMediaId || null,
      categoryId: data.categoryId || null,
      isFeatured: data.isFeatured,
    },
  });
  await logAudit({ userId: user.id, action: "video.update", entityType: "Video", entityId: id, metadata: { title: data.title } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Video saved" };
}

export async function publishVideo(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:publish");
  const video = await prisma.video.findFirst({ where: { id, deletedAt: null } });
  if (!video) return { ok: false, message: "Video not found" };
  if (video.status === "PUBLISHED") return { ok: false, message: "Already published" };
  await prisma.video.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: video.publishedAt ?? new Date() } });
  await logAudit({ userId: user.id, action: "video.publish", entityType: "Video", entityId: id, metadata: { title: video.title } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Video published" };
}

export async function unpublishVideo(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:unpublish");
  await prisma.video.update({ where: { id }, data: { status: "DRAFT" } });
  await logAudit({ userId: user.id, action: "video.unpublish", entityType: "Video", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Video unpublished" };
}

export async function deleteVideo(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:delete");
  await prisma.video.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await logAudit({ userId: user.id, action: "video.delete", entityType: "Video", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Video deleted" };
}
