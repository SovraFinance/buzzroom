import type { UserRole } from "@prisma/client";

/**
 * Code-first permission catalogue.
 *
 * The Permission and Role rows in the database mirror this catalogue (see
 * prisma/seed.ts). Checks are performed against this map so authorization is
 * always enforced server-side, even before any DB round-trip.
 */
export const PERMISSIONS = {
  "dashboard:view": "View the admin dashboard",
  "articles:view:all": "View all articles, including other authors' drafts",
  "articles:create": "Create new articles",
  "articles:edit:own": "Edit own articles (status rules apply)",
  "articles:edit:any": "Edit any article regardless of owner",
  "articles:submit": "Submit articles for review",
  "articles:review": "Approve or request revisions",
  "articles:publish": "Publish and schedule articles",
  "articles:unpublish": "Unpublish live articles",
  "articles:archive": "Archive articles",
  "articles:delete": "Delete articles",
  "categories:manage": "Manage categories",
  "tags:manage": "Manage tags",
  "authors:manage": "Manage author profiles",
  "media:upload": "Upload media",
  "media:manage": "Manage media library metadata",
  "media:delete": "Delete media assets",
  "homepage:manage": "Manage homepage editorial configuration",
  "newsletter:manage": "Manage newsletter subscribers",
  "inbox:manage": "Manage contact submissions",
  "users:manage": "Manage CMS users and roles",
  "settings:manage": "Manage site settings",
  "audit:view": "View audit log",
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

const AUTHOR_SET: PermissionKey[] = [
  "dashboard:view",
  "articles:create",
  "articles:edit:own",
  "articles:submit",
  "media:upload",
];

const CONTRIBUTOR_SET: PermissionKey[] = ["dashboard:view", "articles:create", "articles:edit:own", "articles:submit"];

const MEDIA_MANAGER_SET: PermissionKey[] = ["dashboard:view", "media:upload", "media:manage", "media:delete"];

const EDITOR_SET: PermissionKey[] = [
  ...AUTHOR_SET,
  "articles:view:all",
  "articles:edit:any",
  "articles:review",
  "articles:publish",
  "articles:unpublish",
  "articles:archive",
  "homepage:manage",
  "media:manage",
];

const ADMIN_SET: PermissionKey[] = [
  ...EDITOR_SET,
  "articles:delete",
  "categories:manage",
  "tags:manage",
  "authors:manage",
  "newsletter:manage",
  "inbox:manage",
  "audit:view",
];

const SUPER_ADMIN_SET: PermissionKey[] = [...ADMIN_SET, "users:manage", "settings:manage"];

export const ROLE_PERMISSIONS: Record<UserRole, PermissionKey[]> = {
  SUPER_ADMIN: SUPER_ADMIN_SET,
  ADMIN: ADMIN_SET,
  EDITOR: [...EDITOR_SET],
  AUTHOR: AUTHOR_SET,
  CONTRIBUTOR: CONTRIBUTOR_SET,
  MEDIA_MANAGER: MEDIA_MANAGER_SET,
};

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  EDITOR: "Editor",
  AUTHOR: "Author",
  CONTRIBUTOR: "Contributor",
  MEDIA_MANAGER: "Media Manager",
};

export function permissionsForRole(role: UserRole): PermissionKey[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(role: UserRole | undefined | null, key: PermissionKey): boolean {
  if (!role) return false;
  return permissionsForRole(role).includes(key);
}

export function hasAnyPermission(role: UserRole | undefined | null, keys: PermissionKey[]): boolean {
  return keys.some((k) => hasPermission(role, k));
}
