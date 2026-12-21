"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { mediaMetaSchema, mediaFolderSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { logAudit, AUDIT_ACTIONS } from "@/lib/audit";
import { getStorage } from "@/lib/storage";
import type { ActionResult } from "./articles";

export async function updateMediaMeta(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("media:manage");
  const parsed = mediaMetaSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid metadata" };
  const asset = await prisma.mediaAsset.findFirst({ where: { id, deletedAt: null } });
  if (!asset) return { ok: false, message: "Media asset not found" };

  await prisma.mediaAsset.update({
    where: { id },
    data: {
      alt: parsed.data.alt ?? null,
      caption: parsed.data.caption ?? null,
      folderId: parsed.data.folderId !== undefined ? parsed.data.folderId || null : undefined,
    },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.MEDIA_UPDATE, entityType: "MediaAsset", entityId: id });
  revalidatePath("/admin/media");
  revalidatePath("/", "layout");
  return { ok: true, message: "Media updated" };
}

export async function deleteMedia(id: string): Promise<ActionResult> {
  const user = await requirePermission("media:delete");
  const asset = await prisma.mediaAsset.findFirst({ where: { id, deletedAt: null } });
  if (!asset) return { ok: false, message: "Media asset not found" };

  const usedAsCover = await prisma.article.count({ where: { coverMediaId: id, deletedAt: null } });
  const usedAsSocial = await prisma.article.count({ where: { socialMediaId: id, deletedAt: null } });
  const usedInCategory = await prisma.category.count({ where: { imageMediaId: id, deletedAt: null } });
  const usedAsAvatar = await prisma.author.count({ where: { avatarMediaId: id, deletedAt: null } });
  const total = usedAsCover + usedAsSocial + usedInCategory + usedAsAvatar;
  if (total > 0) {
    return { ok: false, message: `In use by ${total} item(s) (covers, category images or avatars). Remove those references first.` };
  }

  // soft-delete the record; hard-delete the physical file
  await prisma.mediaAsset.update({ where: { id }, data: { deletedAt: new Date() } });
  await getStorage().delete(asset.storageKey);
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.MEDIA_DELETE, entityType: "MediaAsset", entityId: id, metadata: { name: asset.originalName } });
  revalidatePath("/admin/media");
  return { ok: true, message: "Media deleted" };
}

export async function createMediaFolder(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("media:manage");
  const parsed = mediaFolderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid folder name" };
  const slug = slugify(parsed.data.name) || `folder-${Date.now()}`;
  const clash = await prisma.mediaFolder.findUnique({ where: { slug } });
  if (clash) return { ok: false, message: "A folder with this name already exists." };
  const folder = await prisma.mediaFolder.create({ data: { name: parsed.data.name, slug, parentId: parsed.data.parentId || null } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.FOLDER_CREATE, entityType: "MediaFolder", entityId: folder.id, metadata: { name: folder.name } });
  revalidatePath("/admin/media");
  return { ok: true, data: { id: folder.id }, message: "Folder created" };
}

export async function deleteMediaFolder(id: string): Promise<ActionResult> {
  const user = await requirePermission("media:manage");
  const assets = await prisma.mediaAsset.count({ where: { folderId: id, deletedAt: null } });
  if (assets > 0) return { ok: false, message: `Move the ${assets} asset(s) in this folder before deleting it.` };
  const children = await prisma.mediaFolder.count({ where: { parentId: id } });
  if (children > 0) return { ok: false, message: "Delete subfolders first." };
  await prisma.mediaFolder.delete({ where: { id } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.FOLDER_DELETE, entityType: "MediaFolder", entityId: id });
  revalidatePath("/admin/media");
  return { ok: true, message: "Folder deleted" };
}
