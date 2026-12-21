import { prisma } from "@/lib/db";

export interface AuditEntry {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

/** Best-effort audit logging — never blocks the primary operation. */
export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        metadata: (entry.metadata ?? undefined) as never,
        ipAddress: entry.ipAddress ?? null,
      },
    });
  } catch (error) {
    console.error("[audit] failed to write entry", entry.action, error);
  }
}

export const AUDIT_ACTIONS = {
  LOGIN: "auth.login",
  LOGIN_FAILED: "auth.login_failed",
  LOGOUT: "auth.logout",
  ARTICLE_CREATE: "article.create",
  ARTICLE_UPDATE: "article.update",
  ARTICLE_SUBMIT: "article.submit",
  ARTICLE_APPROVE: "article.approve",
  ARTICLE_REJECT: "article.request_revisions",
  ARTICLE_PUBLISH: "article.publish",
  ARTICLE_SCHEDULE: "article.schedule",
  ARTICLE_UNPUBLISH: "article.unpublish",
  ARTICLE_ARCHIVE: "article.archive",
  ARTICLE_DELETE: "article.delete",
  ARTICLE_DUPLICATE: "article.duplicate",
  AUTO_PUBLISH: "article.auto_publish_scheduled",
  CATEGORY_CREATE: "category.create",
  CATEGORY_UPDATE: "category.update",
  CATEGORY_DELETE: "category.delete",
  TAG_CREATE: "tag.create",
  TAG_UPDATE: "tag.update",
  TAG_DELETE: "tag.delete",
  AUTHOR_CREATE: "author.create",
  AUTHOR_UPDATE: "author.update",
  AUTHOR_DELETE: "author.delete",
  MEDIA_UPLOAD: "media.upload",
  MEDIA_UPDATE: "media.update",
  MEDIA_DELETE: "media.delete",
  FOLDER_CREATE: "media.folder_create",
  FOLDER_DELETE: "media.folder_delete",
  HOMEPAGE_UPDATE: "homepage.update",
  NEWSLETTER_ADD: "newsletter.add",
  NEWSLETTER_REMOVE: "newsletter.remove",
  NEWSLETTER_EXPORT: "newsletter.export",
  INBOX_UPDATE: "inbox.update",
  USER_CREATE: "user.create",
  USER_UPDATE: "user.update",
  USER_DELETE: "user.delete",
  SETTINGS_UPDATE: "settings.update",
  PASSWORD_RESET_REQUEST: "auth.password_reset_request",
  PASSWORD_RESET: "auth.password_reset",
} as const;
