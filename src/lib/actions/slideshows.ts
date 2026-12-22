"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { publishedWhere } from "@/lib/queries";
import {
  slideshowSettingsSchema,
  slideshowSlideInputSchema,
  slideshowSlideUpdateSchema,
  slideshowReorderSchema,
} from "@/lib/validation";
import type { ActionResult } from "./articles";

function zodErrors(error: { issues: Array<{ path: Array<string | number>; message: string }> }): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Ensure exactly one slideshow exists for a placement/category and return it. */
async function ensureSlideshow(
  userId: string,
  placement: "HOMEPAGE" | "CATEGORY",
  categoryId: string | null,
) {
  const existing = await prisma.slideshow.findFirst({
    where: placement === "HOMEPAGE" ? { placement: "HOMEPAGE" } : { placement: "CATEGORY", categoryId },
  });
  if (existing) return existing;
  const created = await prisma.slideshow.create({
    data: placement === "HOMEPAGE" ? { placement: "HOMEPAGE" } : { placement: "CATEGORY", categoryId: categoryId! },
  });
  await logAudit({
    userId,
    action: "slideshow.create",
    entityType: "Slideshow",
    entityId: created.id,
    metadata: { placement, categoryId },
  });
  return created;
}

async function articleCategoryGuard(articleId: string, categoryId: string | null): Promise<string | null> {
  const article = await prisma.article.findFirst({ where: { id: articleId, deletedAt: null }, select: { title: true, categoryId: true } });
  if (!article) return "That article no longer exists.";
  if (categoryId && article.categoryId !== categoryId) return "Only articles from this category can be added to its slideshow.";
  return null;
}

function publicRefresh() {
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Slideshow settings
// ---------------------------------------------------------------------------

export async function updateSlideshowSettings(
  slideshowId: string,
  input: unknown,
): Promise<ActionResult> {
  const user = await requirePermission("homepage:manage");
  const parsed = slideshowSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the slideshow settings.", fieldErrors: zodErrors(parsed.error) };
  const existing = await prisma.slideshow.findFirst({ where: { id: slideshowId }, include: { category: true } });
  if (!existing) return { ok: false, message: "Slideshow not found" };
  await prisma.slideshow.update({
    where: { id: slideshowId },
    data: {
      autoplayEnabled: parsed.data.autoplayEnabled,
      autoplayInterval: parsed.data.autoplayInterval,
      transitionType: parsed.data.transitionType,
      isActive: parsed.data.isActive,
    },
  });
  await logAudit({
    userId: user.id,
    action: "slideshow.update",
    entityType: "Slideshow",
    entityId: slideshowId,
    metadata: { settings: parsed.data },
  });
  publicRefresh();
  return { ok: true, message: existing.placement === "HOMEPAGE" ? "Homepage slideshow updated" : `Slideshow updated for ${existing.category?.name ?? "category"}` };
}

// ---------------------------------------------------------------------------
// Slides
// ---------------------------------------------------------------------------

export async function addSlideshowSlide(
  slideshowId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("homepage:manage");
  const parsed = slideshowSlideInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the slide fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slideshow = await prisma.slideshow.findFirst({ where: { id: slideshowId } });
  if (!slideshow) return { ok: false, message: "Slideshow not found" };

  const guard = await articleCategoryGuard(data.articleId, slideshow.categoryId);
  if (guard) return { ok: false, message: guard, fieldErrors: { articleId: guard } };

  const article = await prisma.article.findFirst({ where: { id: data.articleId, ...publishedWhere() }, select: { id: true } });
  if (!article) return { ok: false, message: "Only published articles can be featured.", fieldErrors: { articleId: "Article must be published" } };

  const duplicate = await prisma.slideshowSlide.findFirst({ where: { slideshowId, articleId: data.articleId, deletedAt: null } });
  if (duplicate) return { ok: false, message: "That article is already in this slideshow.", fieldErrors: { articleId: "Already added" } };

  const maxOrder = await prisma.slideshowSlide.aggregate({ where: { slideshowId, deletedAt: null }, _max: { displayOrder: true } });
  const nextOrder = (maxOrder._max.displayOrder ?? -1) + 1;
  const fields = {
    customTitle: data.customTitle || null,
    customSubtitle: data.customSubtitle || null,
    eyebrow: data.eyebrow || null,
    displayImageMediaId: data.displayImageMediaId || null,
    isActive: data.isActive,
    startsAt: data.startsAt ? new Date(data.startsAt) : null,
    endsAt: data.endsAt ? new Date(data.endsAt) : null,
    displayOrder: nextOrder,
  };

  // a previously removed slide still holds the (slideshow, article) unique key — revive it
  const stale = await prisma.slideshowSlide.findFirst({ where: { slideshowId, articleId: data.articleId, deletedAt: { not: null } } });
  let created;
  try {
    created = stale
      ? await prisma.slideshowSlide.update({ where: { id: stale.id }, data: { ...fields, deletedAt: null } })
      : await prisma.slideshowSlide.create({ data: { slideshowId, articleId: data.articleId, ...fields } });
  } catch {
    return { ok: false, message: "That article is already in this slideshow.", fieldErrors: { articleId: "Already added" } };
  }
  await logAudit({
    userId: user.id,
    action: "slideshow.slide.add",
    entityType: "SlideshowSlide",
    entityId: created.id,
    metadata: { slideshowId, articleId: data.articleId },
  });
  publicRefresh();
  return { ok: true, data: { id: created.id }, message: "Slide added" };
}

export async function updateSlideshowSlide(slideId: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("homepage:manage");
  const parsed = slideshowSlideUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the slide fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const existing = await prisma.slideshowSlide.findFirst({ where: { id: slideId, deletedAt: null }, include: { slideshow: true } });
  if (!existing) return { ok: false, message: "Slide not found" };

  if (data.startsAt && data.endsAt && new Date(data.endsAt) <= new Date(data.startsAt)) {
    return { ok: false, message: "The end date must come after the start date.", fieldErrors: { endsAt: "Must be after the start date" } };
  }

  await prisma.slideshowSlide.update({
    where: { id: slideId },
    data: {
      ...(data.customTitle !== undefined ? { customTitle: data.customTitle || null } : {}),
      ...(data.customSubtitle !== undefined ? { customSubtitle: data.customSubtitle || null } : {}),
      ...(data.eyebrow !== undefined ? { eyebrow: data.eyebrow || null } : {}),
      ...(data.displayImageMediaId !== undefined ? { displayImageMediaId: data.displayImageMediaId || null } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.startsAt !== undefined ? { startsAt: data.startsAt ? new Date(data.startsAt) : null } : {}),
      ...(data.endsAt !== undefined ? { endsAt: data.endsAt ? new Date(data.endsAt) : null } : {}),
    },
  });
  await logAudit({
    userId: user.id,
    action: "slideshow.slide.update",
    entityType: "SlideshowSlide",
    entityId: slideId,
    metadata: { slideshowId: existing.slideshowId, changes: data },
  });
  publicRefresh();
  return { ok: true, message: "Slide saved" };
}

export async function removeSlideshowSlide(slideId: string): Promise<ActionResult> {
  const user = await requirePermission("homepage:manage");
  const existing = await prisma.slideshowSlide.findFirst({ where: { id: slideId, deletedAt: null }, include: { article: true, slideshow: true } });
  if (!existing) return { ok: false, message: "Slide not found" };
  await prisma.slideshowSlide.update({ where: { id: slideId }, data: { deletedAt: new Date() } });
  await logAudit({
    userId: user.id,
    action: "slideshow.slide.remove",
    entityType: "SlideshowSlide",
    entityId: slideId,
    metadata: { slideshowId: existing.slideshowId, article: existing.article.title },
  });
  publicRefresh();
  return { ok: true, message: "Slide removed" };
}

export async function reorderSlideshowSlides(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("homepage:manage");
  const parsed = slideshowReorderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid slide order.", fieldErrors: zodErrors(parsed.error) };
  const { slideshowId, slideIds } = parsed.data;

  const owned = await prisma.slideshowSlide.count({ where: { id: { in: slideIds }, slideshowId, deletedAt: null } });
  if (owned !== slideIds.length) return { ok: false, message: "Some slides don't belong to this slideshow." };

  // persist the new editorial order atomically
  await prisma.$transaction(
    slideIds.map((id, index) =>
      prisma.slideshowSlide.update({ where: { id }, data: { displayOrder: index } }),
    ),
  );
  await logAudit({
    userId: user.id,
    action: "slideshow.reorder",
    entityType: "Slideshow",
    entityId: slideshowId,
    metadata: { order: slideIds },
  });
  publicRefresh();
  return { ok: true, message: "Slideshow order saved" };
}

export async function getOrCreateHomepageSlideshow(): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("homepage:manage");
  const slideshow = await ensureSlideshow(user.id, "HOMEPAGE", null);
  return { ok: true, data: { id: slideshow.id }, message: "Ready" };
}

export async function getOrCreateCategorySlideshow(categoryId: string): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("homepage:manage");
  const category = await prisma.category.findFirst({ where: { id: categoryId, deletedAt: null, isActive: true } });
  if (!category) return { ok: false, message: "Category not found" };
  const slideshow = await ensureSlideshow(user.id, "CATEGORY", categoryId);
  return { ok: true, data: { id: slideshow.id }, message: "Ready" };
}
