"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { socialPostSchema } from "@/lib/validation";
import { deriveSocialMeta, isKnownSocialDomain, type SocialPlatform } from "@/lib/social";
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

async function prepare(
  platform: SocialPlatform,
  contentUrl: string,
  profileUrl: string,
): Promise<{ ok: true; meta: { embedUrl: string; videoId: string; valid: boolean } } | { ok: false; error: string }> {
  let meta: ReturnType<typeof deriveSocialMeta>;
  try {
    meta = deriveSocialMeta({ platform, contentUrl });
  } catch {
    return { ok: false, error: "That content URL is not a valid public URL." };
  }
  if (!meta.valid) return { ok: false, error: meta.reason ?? "Invalid URL" };
  const embedUrl = meta.embedUrl;
  if (!embedUrl) return { ok: false, error: "Embed could not be derived for this URL" };
  let domainOk = false;
  try {
    domainOk = isKnownSocialDomain(platform, contentUrl) && isKnownSocialDomain(platform, profileUrl);
  } catch {
    domainOk = false;
  }
  if (!domainOk) return { ok: false, error: `URLs must belong to ${platform.toLowerCase()} official domains.` };
  const videoId = meta.videoId ?? "";
  return { ok: true, meta: { embedUrl, videoId, valid: true } };
}

export async function createSocialPost(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("articles:create");
  const parsed = socialPostSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const prep = await prepare(data.platform, data.contentUrl, data.profileUrl);
  if (!prep.ok) return { ok: false, message: prep.error, fieldErrors: { contentUrl: prep.error } };

  const clash = await prisma.socialPost.findUnique({ where: { contentUrl: data.contentUrl } });
  if (clash) return { ok: false, message: "That content URL is already in the social feed.", fieldErrors: { contentUrl: "Already added" } };

  const created = await prisma.socialPost.create({
    data: {
      platform: data.platform,
      title: data.title,
      creatorName: data.creatorName,
      creatorHandle: data.creatorHandle,
      profileUrl: data.profileUrl,
      contentUrl: data.contentUrl,
      embedUrl: prep.meta!.embedUrl,
      caption: data.caption || null,
      contentType: data.contentType,
      durationLabel: data.durationLabel || null,
      categoryId: data.categoryId || null,
      isFeatured: data.isFeatured,
      displayOrder: data.displayOrder,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });
  await logAudit({ userId: user.id, action: "social.create", entityType: "SocialPost", entityId: created.id, metadata: { platform: data.platform, url: data.contentUrl } });
  revalidatePath("/", "layout");
  return { ok: true, data: { id: created.id }, message: "Social entry added" };
}

export async function updateSocialPost(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("articles:edit:any");
  const existing = await prisma.socialPost.findFirst({ where: { id, deletedAt: null } });
  if (!existing) return { ok: false, message: "Social entry not found" };
  const parsed = socialPostSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the form fields.", fieldErrors: zodErrors(parsed.error) };
  const data = parsed.data;

  const prep = await prepare(data.platform, data.contentUrl, data.profileUrl);
  if (!prep.ok) return { ok: false, message: prep.error, fieldErrors: { contentUrl: prep.error } };

  const clash = await prisma.socialPost.findFirst({ where: { contentUrl: data.contentUrl, id: { not: id } } });
  if (clash) return { ok: false, message: "Another entry already uses that content URL.", fieldErrors: { contentUrl: "Already added" } };

  await prisma.socialPost.update({
    where: { id },
    data: {
      platform: data.platform,
      title: data.title,
      creatorName: data.creatorName,
      creatorHandle: data.creatorHandle,
      profileUrl: data.profileUrl,
      contentUrl: data.contentUrl,
      embedUrl: prep.meta!.embedUrl,
      caption: data.caption || null,
      contentType: data.contentType,
      durationLabel: data.durationLabel || null,
      categoryId: data.categoryId || null,
      isFeatured: data.isFeatured,
      displayOrder: data.displayOrder,
    },
  });
  await logAudit({ userId: user.id, action: "social.update", entityType: "SocialPost", entityId: id, metadata: { platform: data.platform } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Social entry saved" };
}

export async function publishSocialPost(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:publish");
  await prisma.socialPost.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
  await logAudit({ userId: user.id, action: "social.publish", entityType: "SocialPost", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Social entry published" };
}

export async function unpublishSocialPost(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:unpublish");
  await prisma.socialPost.update({ where: { id }, data: { status: "DRAFT" } });
  await logAudit({ userId: user.id, action: "social.unpublish", entityType: "SocialPost", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Social entry unpublished" };
}

export async function deleteSocialPost(id: string): Promise<ActionResult> {
  const user = await requirePermission("articles:delete");
  await prisma.socialPost.update({ where: { id }, data: { deletedAt: new Date() } });
  await logAudit({ userId: user.id, action: "social.delete", entityType: "SocialPost", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Social entry deleted" };
}
