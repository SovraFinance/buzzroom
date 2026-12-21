import { PERMISSIONS, type PermissionKey } from "./permissions";
import type { UserRole } from "@prisma/client";

export const SITE_NAME = "BUZZROOM";
export const SITE_TAGLINE = "The Internet Has A Lot To Say.";

export const ARTICLE_STATUSES = [
  "DRAFT",
  "PENDING_REVIEW",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED",
] as const;

export const USER_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "EDITOR",
  "AUTHOR",
  "CONTRIBUTOR",
  "MEDIA_MANAGER",
];

export const PERMISSION_KEYS = Object.keys(PERMISSIONS) as PermissionKey[];

export const CATEGORY_COLOR_PRESETS = [
  "#7657FF",
  "#D9FF57",
  "#FF713D",
  "#4263FF",
  "#FF65B7",
  "#00B39F",
  "#F2C94C",
  "#15152A",
  "#E5484D",
  "#30A46C",
];

export const EVENT_KIND_META: Record<string, { label: string; color: string }> = {
  CONCERT: { label: "Concert", color: "#7657FF" },
  FESTIVAL: { label: "Festival", color: "#FF65B7" },
  MOVIE: { label: "Movie", color: "#FF713D" },
  CULTURAL: { label: "Cultural", color: "#4263FF" },
  OTHER: { label: "Event", color: "#00B39F" },
};

export const STATUS_META: Record<
  string,
  { label: string; tone: "neutral" | "info" | "success" | "warning" | "danger" | "purple" }
> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  PENDING_REVIEW: { label: "Pending review", tone: "warning" },
  APPROVED: { label: "Approved", tone: "purple" },
  SCHEDULED: { label: "Scheduled", tone: "info" },
  PUBLISHED: { label: "Published", tone: "success" },
  ARCHIVED: { label: "Archived", tone: "danger" },
};

export const EDITOR_STATUS_TONES: Record<string, string> = {
  DRAFT: "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200",
  PENDING_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  APPROVED: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300",
  SCHEDULED: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  PUBLISHED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  ARCHIVED: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
};

export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export const ALLOWED_VIDEO_MIME = ["video/mp4"] as const;
export const ALLOWED_MIME = [...ALLOWED_IMAGE_MIME, ...ALLOWED_VIDEO_MIME] as string[];
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "mp4"];
