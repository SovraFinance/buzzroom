"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { categorySchema, tagSchema, authorSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { logAudit, AUDIT_ACTIONS } from "@/lib/audit";
import type { Prisma } from "@prisma/client";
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
// Categories
// ---------------------------------------------------------------------------

export async function createCategory(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("categories:manage");
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  const clash = await prisma.category.findFirst({ where: { slug, deletedAt: null } });
  if (clash) return { ok: false, message: "A category with this slug already exists.", fieldErrors: { slug: "Slug already in use" } };

  const category = await prisma.category.create({
    data: {
      name: data.name,
      slug,
      description: data.description || null,
      color: data.color,
      icon: data.icon || null,
      displayOrder: data.displayOrder,
      isActive: data.isActive,
      showOnHomepage: data.showOnHomepage,
      imageMediaId: data.imageMediaId || null,
      seoTitle: data.seoTitle || null,
      seoDescription: data.seoDescription || null,
    },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.CATEGORY_CREATE, entityType: "Category", entityId: category.id, metadata: { name: category.name } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
  return { ok: true, data: { id: category.id }, message: "Category created" };
}

export async function updateCategory(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("categories:manage");
  const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
  if (!existing) return { ok: false, message: "Category not found" };
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  const clash = await prisma.category.findFirst({ where: { slug, deletedAt: null, id: { not: id } } });
  if (clash) return { ok: false, message: "Another category already uses this slug.", fieldErrors: { slug: "Slug already in use" } };

  await prisma.category.update({
    where: { id },
    data: {
      name: data.name,
      slug,
      description: data.description || null,
      color: data.color,
      icon: data.icon || null,
      displayOrder: data.displayOrder,
      isActive: data.isActive,
      showOnHomepage: data.showOnHomepage,
      imageMediaId: data.imageMediaId !== undefined ? data.imageMediaId || null : undefined,
      seoTitle: data.seoTitle || null,
      seoDescription: data.seoDescription || null,
    },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.CATEGORY_UPDATE, entityType: "Category", entityId: id, metadata: { name: data.name } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
  return { ok: true, message: "Category updated" };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const user = await requirePermission("categories:manage");
  const count = await prisma.article.count({ where: { categoryId: id, deletedAt: null } });
  if (count > 0) return { ok: false, message: `This category still has ${count} article(s). Reassign them before deleting.` };
  await prisma.category.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.CATEGORY_DELETE, entityType: "Category", entityId: id });
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
  return { ok: true, message: "Category deleted" };
}

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

export async function createTag(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("tags:manage");
  const parsed = tagSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  const nameClash = await prisma.tag.findFirst({ where: { OR: [{ name: data.name }, { slug }] } });
  if (nameClash) return { ok: false, message: "A tag with this name already exists." };

  const tag = await prisma.tag.create({ data: { name: data.name, slug, description: data.description || null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.TAG_CREATE, entityType: "Tag", entityId: tag.id, metadata: { name: tag.name } });
  revalidatePath("/admin/tags");
  return { ok: true, data: { id: tag.id }, message: "Tag created" };
}

export async function updateTag(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("tags:manage");
  const parsed = tagSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;
  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  const clash = await prisma.tag.findFirst({ where: { OR: [{ name: data.name }, { slug }], id: { not: id } } });
  if (clash) return { ok: false, message: "Another tag already uses this name or slug." };
  await prisma.tag.update({ where: { id }, data: { name: data.name, slug, description: data.description || null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.TAG_UPDATE, entityType: "Tag", entityId: id, metadata: { name: data.name } });
  revalidatePath("/admin/tags");
  revalidatePath("/", "layout");
  return { ok: true, message: "Tag updated" };
}

export async function deleteTag(id: string): Promise<ActionResult> {
  const user = await requirePermission("tags:manage");
  await prisma.tag.delete({ where: { id } }); // ArticleTag cascade removes links only
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.TAG_DELETE, entityType: "Tag", entityId: id });
  revalidatePath("/admin/tags");
  revalidatePath("/", "layout");
  return { ok: true, message: "Tag deleted" };
}

// ---------------------------------------------------------------------------
// Authors
// ---------------------------------------------------------------------------

export async function createAuthor(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("authors:manage");
  const parsed = authorSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  const emailClash = await prisma.author.findUnique({ where: { email: data.email } });
  if (emailClash) return { ok: false, message: "An author with this email already exists.", fieldErrors: { email: "Email already in use" } };
  const slugClash = await prisma.author.findUnique({ where: { slug } });
  if (slugClash) return { ok: false, message: "This slug is taken.", fieldErrors: { slug: "Slug already in use" } };

  const cleanSocials = Object.fromEntries(Object.entries(data.socials ?? {}).filter(([, v]) => v));

  const author = await prisma.author.create({
    data: {
      name: data.name,
      slug,
      bio: data.bio || null,
      email: data.email,
      position: data.position || null,
      avatarMediaId: data.avatarMediaId || null,
      socials: Object.keys(cleanSocials).length ? cleanSocials : undefined,
      isActive: data.isActive,
    },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.AUTHOR_CREATE, entityType: "Author", entityId: author.id, metadata: { name: author.name } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/authors");
  return { ok: true, data: { id: author.id }, message: "Author created" };
}

export async function updateAuthor(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("authors:manage");
  const parsed = authorSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  const emailClash = await prisma.author.findFirst({ where: { email: data.email, id: { not: id } } });
  if (emailClash) return { ok: false, message: "Another author uses this email.", fieldErrors: { email: "Email already in use" } };
  const slugClash = await prisma.author.findFirst({ where: { slug, id: { not: id } } });
  if (slugClash) return { ok: false, message: "This slug is taken.", fieldErrors: { slug: "Slug already in use" } };

  const cleanSocials = Object.fromEntries(Object.entries(data.socials ?? {}).filter(([, v]) => v));
  const current = await prisma.author.findUnique({ where: { id } });
  if (!current) return { ok: false, message: "Author not found" };

  const finalSocials: Record<string, string> = Object.keys(cleanSocials).length
    ? cleanSocials
    : ((current.socials as Record<string, string> | null) ?? {});

  await prisma.author.update({
    where: { id },
    data: {
      name: data.name,
      slug,
      bio: data.bio || null,
      email: data.email,
      position: data.position || null,
      avatarMediaId: data.avatarMediaId !== undefined ? data.avatarMediaId || null : current.avatarMediaId,
      socials: finalSocials as Prisma.InputJsonValue,
      isActive: data.isActive,
    },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.AUTHOR_UPDATE, entityType: "Author", entityId: id, metadata: { name: data.name } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/authors");
  return { ok: true, message: "Author updated" };
}

export async function deleteAuthor(id: string): Promise<ActionResult> {
  const user = await requirePermission("authors:manage");
  const count = await prisma.article.count({ where: { authorId: id, deletedAt: null } });
  if (count > 0) return { ok: false, message: `This author still has ${count} article(s). Reassign them before deleting.` };
  await prisma.author.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.AUTHOR_DELETE, entityType: "Author", entityId: id });
  revalidatePath("/", "layout");
  revalidatePath("/admin/authors");
  return { ok: true, message: "Author deleted" };
}
