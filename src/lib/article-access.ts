import { hasPermission, type PermissionKey } from "@/lib/permissions";
import type { ArticleStatus, UserRole } from "@prisma/client";

export interface AccessUser {
  id: string;
  role: UserRole;
  /** The user's public author profile id, when linked. */
  authorId?: string | null;
}

export interface AccessArticle {
  authorId: string;
  createdById?: string | null;
  status: ArticleStatus;
  reviewNote?: string | null;
}

export function canViewAllArticles(role: UserRole): boolean {
  return hasPermission(role, "articles:view:all");
}

/** Ownership = article authored by the user's author profile OR created by the CMS user. */
export function isOwnedByUser(user: AccessUser, article: AccessArticle): boolean {
  if (user.authorId && article.authorId === user.authorId) return true;
  return article.createdById != null && article.createdById === user.id;
}

/** Who may open/edit which article in the editor. */
export function canEditArticle(user: AccessUser, article: AccessArticle): boolean {
  if (hasPermission(user.role, "articles:edit:any")) return true;
  if (!isOwnedByUser(user, article)) return false;
  if (!hasPermission(user.role, "articles:edit:own")) return false;

  switch (article.status) {
    case "DRAFT":
      return true;
    case "PENDING_REVIEW":
      // Authors keep editing until an editor takes over.
      return hasPermission(user.role, "articles:submit");
    case "APPROVED":
    case "SCHEDULED":
    case "PUBLISHED":
    case "ARCHIVED":
      return false; // editors/admins handled by edit:any above
    default:
      return false;
  }
}

/** Contributors may keep editing an article that was sent back for revisions. */
export function isRevisionRequested(article: Pick<AccessArticle, "status" | "reviewNote">): boolean {
  return article.status === "DRAFT" && Boolean(article.reviewNote);
}

export function canSubmitArticle(user: AccessUser, article: AccessArticle): boolean {
  if (!isOwnedByUser(user, article) && !hasPermission(user.role, "articles:edit:any")) return false;
  if (!hasPermission(user.role, "articles:submit")) return false;
  return article.status === "DRAFT";
}

export function canReview(user: AccessUser): boolean {
  return hasPermission(user.role, "articles:review");
}

export function canPublish(user: AccessUser): boolean {
  return hasPermission(user.role, "articles:publish");
}

export function canDeleteArticle(user: AccessUser, article: AccessArticle): boolean {
  if (!hasPermission(user.role, "articles:delete")) return false;
  if (hasPermission(user.role, "articles:edit:any")) return true;
  return isOwnedByUser(user, article);
}

export function permissionOr403(key: PermissionKey): { ok: boolean } {
  return { ok: hasPermission(null as unknown as UserRole, key) };
}
