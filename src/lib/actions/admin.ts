"use server";

import { revalidatePath } from "next/cache";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { permissionsForRole, ROLE_LABELS, PERMISSIONS, type PermissionKey } from "@/lib/permissions";
import { userSchema } from "@/lib/validation";
import { logAudit, AUDIT_ACTIONS } from "@/lib/audit";
import { sendMail, isMailConfigured } from "@/lib/mail";
import { siteUrl, slugify } from "@/lib/utils";
import {
  generalSettingsSchema,
  brandSettingsSchema,
  seoSettingsSchema,
  editorialSettingsSchema,
  homepageConfigSchema,
} from "@/lib/validation";
import { setSetting, getHomepageConfig } from "@/lib/settings";
import type { UserRole } from "@prisma/client";
import type { ActionResult } from "./articles";

// ---------------------------------------------------------------------------
// Users (SUPER_ADMIN)
// ---------------------------------------------------------------------------

export async function createUser(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("users:manage");
  const parsed = userSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[i.path.join(".") || "form"] = i.message;
    return { ok: false, message: "Check the form fields.", fieldErrors };
  }
  const data = parsed.data;
  if (!data.password) return { ok: false, message: "Password is required for new users.", fieldErrors: { password: "Required" } };

  const emailClash = await prisma.user.findUnique({ where: { email: data.email } });
  if (emailClash) return { ok: false, message: "A user with this email already exists.", fieldErrors: { email: "Email already in use" } };

  const created = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      role: data.role as UserRole,
      isActive: data.isActive,
      passwordHash: await bcrypt.hash(data.password, 12),
      ...(data.createAuthorProfile
        ? {
            authorProfile: {
              create: {
                name: data.name,
                email: data.email,
                slug: `${slugify(data.name)}-${randomBytes(2).toString("hex")}`,
                position: data.position || null,
              },
            },
          }
        : {}),
    },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.USER_CREATE, entityType: "User", entityId: created.id, metadata: { email: data.email, role: data.role } });
  revalidatePath("/admin/users");
  return { ok: true, data: { id: created.id }, message: "User created" };
}

export async function updateUser(id: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("users:manage");
  const parsed = userSchema.partial().safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[i.path.join(".") || "form"] = i.message;
    return { ok: false, message: "Check the form fields.", fieldErrors };
  }
  const data = parsed.data;

  if (id === user.id && data.isActive === false) return { ok: false, message: "You cannot deactivate your own account." };
  if (data.role && id === user.id && data.role !== user.role) {
    return { ok: false, message: "You cannot change your own role." };
  }

  await prisma.user.update({
    where: { id },
    data: {
      name: data.name ?? undefined,
      email: data.email ?? undefined,
      role: (data.role as UserRole) ?? undefined,
      isActive: data.isActive ?? undefined,
      ...(data.password ? { passwordHash: await bcrypt.hash(data.password, 12) } : {}),
    },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.USER_UPDATE, entityType: "User", entityId: id, metadata: { fields: Object.keys(data) } });
  revalidatePath("/admin/users");
  return { ok: true, message: "User updated" };
}

export async function deleteUser(id: string): Promise<ActionResult> {
  const user = await requirePermission("users:manage");
  if (id === user.id) return { ok: false, message: "You cannot delete your own account." };
  const target = await prisma.user.findUnique({ where: { id }, include: { authorProfile: true } });
  if (!target) return { ok: false, message: "User not found" };
  const articles = target.authorProfile
    ? await prisma.article.count({ where: { authorId: target.authorProfile.id, deletedAt: null } })
    : 0;
  if (articles > 0) return { ok: false, message: `This user's author profile still has ${articles} article(s). Reassign them first.` };
  await prisma.user.delete({ where: { id } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.USER_DELETE, entityType: "User", entityId: id, metadata: { email: target.email } });
  revalidatePath("/admin/users");
  return { ok: true, message: "User deleted" };
}

// ---------------------------------------------------------------------------
// Password reset (forgot password flow)
// ---------------------------------------------------------------------------

export async function requestPasswordReset(email: string): Promise<ActionResult> {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalized } });
  // Always appear successful to prevent account enumeration
  if (!user) return { ok: true, message: "If that account exists, a reset link has been created." };

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await prisma.passwordResetToken.create({
    data: { tokenHash, userId: user.id, expiresAt: new Date(Date.now() + 30 * 60_000) },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.PASSWORD_RESET_REQUEST, entityType: "User", entityId: user.id });

  const link = `${siteUrl()}/admin/reset-password?token=${token}`;
  const mail = await sendMail({
    to: user.email,
    subject: "Reset your BUZZROOM password",
    text: `Reset your password with this link (valid 30 minutes): ${link}`,
    html: `<p>Reset your password with this link (valid 30 minutes):</p><p><a href="${link}">${link}</a></p>`,
  });
  if (!mail.sent) {
    // Honest handling: no SMTP configured → surface the link to server logs and the UI message.
    console.info(`[auth] password reset link for ${user.email}: ${link}`);
    return { ok: true, message: "No email provider is configured, so the reset link is shown here: " + link };
  }
  return { ok: true, message: "If that account exists, a reset link has been sent." };
}

export async function resetPassword(token: string, password: string): Promise<ActionResult> {
  if (password.length < 10) return { ok: false, message: "Use at least 10 characters." };
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { ok: false, message: "This reset link is invalid or has expired." };
  }
  await prisma.user.update({
    where: { id: record.userId },
    data: { passwordHash: await bcrypt.hash(password, 12), failedLoginAttempts: 0, lockedUntil: null },
  });
  await prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
  await logAudit({ userId: record.userId, action: AUDIT_ACTIONS.PASSWORD_RESET, entityType: "User", entityId: record.userId });
  return { ok: true, message: "Password updated — you can log in now." };
}

// ---------------------------------------------------------------------------
// Site settings (SUPER_ADMIN)
// ---------------------------------------------------------------------------

export async function saveGeneralSettings(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("settings:manage");
  const parsed = generalSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid settings" };
  await setSetting("settings.general", "general", parsed.data, user.id);
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.SETTINGS_UPDATE, entityType: "SiteSetting", entityId: "general" });
  revalidatePath("/", "layout");
  return { ok: true, message: "General settings saved" };
}

export async function saveBrandSettings(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("settings:manage");
  const parsed = brandSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid settings" };
  await setSetting("settings.brand", "brand", parsed.data, user.id);
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.SETTINGS_UPDATE, entityType: "SiteSetting", entityId: "brand" });
  revalidatePath("/", "layout");
  return { ok: true, message: "Brand settings saved" };
}

export async function saveSeoSettings(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("settings:manage");
  const parsed = seoSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid settings" };
  await setSetting("settings.seo", "seo", { ...parsed.data, socialImageMediaId: parsed.data.socialImageMediaId || null }, user.id);
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.SETTINGS_UPDATE, entityType: "SiteSetting", entityId: "seo" });
  revalidatePath("/", "layout");
  return { ok: true, message: "SEO settings saved" };
}

export async function saveEditorialSettings(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("settings:manage");
  const parsed = editorialSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid settings" };
  await setSetting("settings.editorial", "editorial", { ...parsed.data, defaultAuthorId: parsed.data.defaultAuthorId || null }, user.id);
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.SETTINGS_UPDATE, entityType: "SiteSetting", entityId: "editorial" });
  revalidatePath("/", "layout");
  return { ok: true, message: "Editorial settings saved" };
}

// ---------------------------------------------------------------------------
// Homepage configuration
// ---------------------------------------------------------------------------

export async function saveHomepageConfig(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("homepage:manage");
  const parsed = homepageConfigSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid configuration" };
  const data = { ...parsed.data, heroArticleId: parsed.data.heroArticleId || null };

  const existing = await getHomepageConfig();
  await prisma.homepageConfiguration.upsert({
    where: { id: "default" },
    create: { id: "default", data: data as never, updatedById: user.id },
    update: { data: data as never, updatedById: user.id },
  });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.HOMEPAGE_UPDATE, entityType: "HomepageConfiguration", entityId: "default", metadata: { hero: data.heroArticleId, prev: existing.heroArticleId } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Homepage configuration saved" };
}

// ---------------------------------------------------------------------------
// Newsletter + inbox
// ---------------------------------------------------------------------------

export async function addSubscriber(input: { email: string; name?: string }): Promise<ActionResult> {
  const user = await requirePermission("newsletter:manage");
  const email = input.email.trim().toLowerCase();
  const clash = await prisma.newsletterSubscriber.findUnique({ where: { email } });
  if (clash) return { ok: false, message: "This email is already on the list." };
  await prisma.newsletterSubscriber.create({ data: { email, name: input.name || null, source: "admin" } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.NEWSLETTER_ADD, entityType: "NewsletterSubscriber", metadata: { email } });
  revalidatePath("/admin/newsletter");
  return { ok: true, message: "Subscriber added" };
}

export async function removeSubscriber(id: string): Promise<ActionResult> {
  const user = await requirePermission("newsletter:manage");
  await prisma.newsletterSubscriber.delete({ where: { id } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.NEWSLETTER_REMOVE, entityType: "NewsletterSubscriber", entityId: id });
  revalidatePath("/admin/newsletter");
  return { ok: true, message: "Subscriber removed" };
}

export async function updateInboxStatus(id: string, status: "NEW" | "READ" | "REPLIED" | "ARCHIVED"): Promise<ActionResult> {
  const user = await requirePermission("inbox:manage");
  await prisma.contactSubmission.update({ where: { id }, data: { status } });
  await logAudit({ userId: user.id, action: AUDIT_ACTIONS.INBOX_UPDATE, entityType: "ContactSubmission", entityId: id, metadata: { status } });
  revalidatePath("/admin/inbox");
  return { ok: true, message: "Updated" };
}

export async function deleteContactSubmission(id: string): Promise<ActionResult> {
  const user = await requirePermission("inbox:manage");
  await prisma.contactSubmission.delete({ where: { id } });
  await logAudit({ userId: user.id, action: "inbox.delete", entityType: "ContactSubmission", entityId: id });
  revalidatePath("/admin/inbox");
  return { ok: true, message: "Deleted" };
}

// ---------------------------------------------------------------------------
// Permission introspection helpers (used by settings/users UI)
// ---------------------------------------------------------------------------

export async function rolePermissionMatrix(): Promise<Record<string, { label: string; keys: PermissionKey[] }>> {
  await requirePermission("users:manage");
  const out: Record<string, { label: string; keys: PermissionKey[] }> = {};
  for (const role of Object.keys(ROLE_LABELS) as UserRole[]) {
    out[role] = { label: ROLE_LABELS[role], keys: permissionsForRole(role) };
  }
  return out;
}

export async function permissionCatalogue(): Promise<Array<{ key: PermissionKey; description: string }>> {
  await requirePermission("users:manage");
  return (Object.entries(PERMISSIONS) as Array<[PermissionKey, string]>).map(([key, description]) => ({ key, description }));
}

export async function mailProviderStatus(): Promise<{ configured: boolean }> {
  return { configured: isMailConfigured() };
}
