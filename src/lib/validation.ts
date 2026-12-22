import { z } from "zod";
import { ARTICLE_STATUSES, USER_ROLES, PERMISSION_KEYS } from "./constants";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const articleBaseSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(220),
  slug: z
    .string()
    .trim()
    .max(90)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers and dashes")
    .optional()
    .or(z.literal("")),
  subtitle: z.string().trim().max(300).optional().nullable(),
  excerpt: z.string().trim().max(500).optional().nullable(),
  content: z.string().max(500_000).default(""),
  coverMediaId: z.string().trim().optional().nullable(),
  coverCaption: z.string().trim().max(400).optional().nullable(),
  socialMediaId: z.string().trim().optional().nullable(),
  seoTitle: z.string().trim().max(70).optional().nullable(),
  seoDescription: z.string().trim().max(200).optional().nullable(),
  categoryId: z.string().min(1, "Pick a category"),
  authorId: z.string().min(1, "Pick an author"),
  tagIds: z.array(z.string()).max(12).default([]),
  isFeatured: z.boolean().default(false),
  isBreaking: z.boolean().default(false),
});

export const articleDraftSchema = articleBaseSchema.partial({ categoryId: true, authorId: true }).extend({
  categoryId: z.string().trim().optional().nullable(),
  authorId: z.string().trim().optional().nullable(),
});

export const publishSchema = z.object({
  publishedAt: z.coerce.date().optional().nullable(),
});

export const scheduleSchema = z.object({
  scheduledAt: z.coerce.date().refine((d) => d.getTime() > Date.now() - 60_000, "Scheduled time must be in the future"),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(60),
  slug: z
    .string()
    .trim()
    .max(70)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(600).optional().nullable(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a hex color")
    .default("#FF5A36"),
  icon: z.string().trim().max(40).optional().nullable(),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
  showOnHomepage: z.boolean().default(true),
  imageMediaId: z.string().trim().optional().nullable(),
  seoTitle: z.string().trim().max(70).optional().nullable(),
  seoDescription: z.string().trim().max(200).optional().nullable(),
});

export const tagSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(50),
  slug: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(400).optional().nullable(),
});

export const authorSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug")
    .optional()
    .or(z.literal("")),
  bio: z.string().trim().max(1200).optional().nullable(),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  position: z.string().trim().max(120).optional().nullable(),
  avatarMediaId: z.string().trim().optional().nullable(),
  socials: z
    .object({
      twitter: z.string().trim().url().optional().or(z.literal("")),
      instagram: z.string().trim().url().optional().or(z.literal("")),
      tiktok: z.string().trim().url().optional().or(z.literal("")),
      youtube: z.string().trim().url().optional().or(z.literal("")),
      linkedin: z.string().trim().url().optional().or(z.literal("")),
      website: z.string().trim().url().optional().or(z.literal("")),
    })
    .optional(),
  isActive: z.boolean().default(true),
});

export const mediaMetaSchema = z.object({
  alt: z.string().trim().max(300).optional().nullable(),
  caption: z.string().trim().max(500).optional().nullable(),
  folderId: z.string().trim().optional().nullable(),
});

export const mediaFolderSchema = z.object({
  name: z.string().trim().min(1).max(60),
  parentId: z.string().trim().optional().nullable(),
});

export const userSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: z.enum(USER_ROLES as [string, ...string[]]),
  password: z.string().min(10, "Use at least 10 characters").optional().or(z.literal("")),
  isActive: z.boolean().default(true),
  createAuthorProfile: z.boolean().default(false),
  position: z.string().trim().max(120).optional().nullable(),
});

export const newsletterAddSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  name: z.string().trim().max(80).optional().nullable(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  subject: z.string().trim().min(3, "Subject is required").max(150),
  message: z.string().trim().min(10, "Message is too short").max(5000),
  // honeypot — must be empty
  website: z.string().max(0).optional().or(z.literal("")),
});

export const newsletterPublicSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  name: z.string().trim().max(80).optional().nullable(),
});

export const homepageConfigSchema = z.object({
  heroArticleId: z.string().trim().optional().nullable(),
  secondaryArticleIds: z.array(z.string()).max(4).default([]),
  breakingArticleIds: z.array(z.string()).max(6).default([]),
  trendingArticleIds: z.array(z.string()).max(10).default([]),
  popularOverrideIds: z.array(z.string()).max(6).default([]),
  categorySlugs: z.array(z.string()).max(8).default([]),
  microblogIds: z.array(z.string()).max(12).default([]),
  quizIds: z.array(z.string()).max(8).default([]),
  eventIds: z.array(z.string()).max(10).default([]),
  videoIds: z.array(z.string()).max(10).default([]),
  latestLimit: z.coerce.number().int().min(6).max(30).default(12),
});

export const generalSettingsSchema = z.object({
  siteName: z.string().trim().min(2).max(60),
  tagline: z.string().trim().max(120),
  description: z.string().trim().max(400),
  siteUrl: z.string().trim().url().or(z.literal("")),
  contactEmail: z.string().trim().email().or(z.literal("")),
  contactPhone: z.string().trim().max(40).optional().or(z.literal("")),
  address: z.string().trim().max(200).optional().or(z.literal("")),
});

export const brandSettingsSchema = z.object({
  socials: z.object({
    twitter: z.string().trim().max(200).optional().or(z.literal("")),
    instagram: z.string().trim().max(200).optional().or(z.literal("")),
    tiktok: z.string().trim().max(200).optional().or(z.literal("")),
    youtube: z.string().trim().max(200).optional().or(z.literal("")),
    linkedin: z.string().trim().max(200).optional().or(z.literal("")),
  }),
  defaultTheme: z.enum(["light", "dark", "system"]),
});

export const seoSettingsSchema = z.object({
  defaultTitle: z.string().trim().max(70).optional().or(z.literal("")),
  defaultDescription: z.string().trim().max(300).optional().or(z.literal("")),
  socialImageMediaId: z.string().trim().optional().nullable(),
  indexSite: z.boolean().default(true),
});

export const editorialSettingsSchema = z.object({
  defaultAuthorId: z.string().trim().optional().nullable(),
  articlesPerPage: z.coerce.number().int().min(6).max(48).default(12),
  showReadingTime: z.boolean().default(true),
  showViewCounts: z.boolean().default(false),
});

export const reviewSchema = z.object({
  articleId: z.string().min(1),
  note: z.string().trim().max(1000).optional().nullable(),
});

export const statusSchema = z.enum(ARTICLE_STATUSES as unknown as [string, ...string[]]);
export const roleSchema = z.enum(USER_ROLES as [string, ...string[]]);
export const permissionKeySchema = z.enum(PERMISSION_KEYS as [string, ...string[]]);

export const microblogSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(140),
  slug: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(600).optional().nullable(),
  coverMediaId: z.string().trim().optional().nullable(),
  socialMediaId: z.string().trim().optional().nullable(),
  seoTitle: z.string().trim().max(70).optional().nullable(),
  seoDescription: z.string().trim().max(200).optional().nullable(),
  categoryId: z.string().trim().optional().nullable(),
  authorId: z.string().trim().optional().nullable(),
  isFeatured: z.boolean().default(false),
  slides: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().trim().max(120).optional().nullable(),
        body: z.string().trim().max(1200).default(""),
        mediaId: z.string().trim().optional().nullable(),
      }),
    )
    .max(12)
    .default([]),
});

export const quizSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(140),
  slug: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(600).optional().nullable(),
  kind: z.enum(["PERSONALITY", "KNOWLEDGE"]),
  coverMediaId: z.string().trim().optional().nullable(),
  seoTitle: z.string().trim().max(70).optional().nullable(),
  seoDescription: z.string().trim().max(200).optional().nullable(),
  isFeatured: z.boolean().default(false),
  questions: z
    .array(
      z.object({
        id: z.string().optional(),
        prompt: z.string().trim().min(2).max(300),
        answers: z
          .array(
            z.object({
              id: z.string().optional(),
              text: z.string().trim().min(1).max(160),
              isCorrect: z.boolean().default(false),
              resultKey: z.string().optional().nullable(), // client-side stable key; server maps to result id
            }),
          )
          .min(2)
          .max(6),
      }),
    )
    .min(1)
    .max(15),
  results: z
    .array(
      z.object({
        id: z.string().optional(),
        key: z.string().trim().min(1).max(40), // stable key used by answers; server maps to created result id
        title: z.string().trim().min(1).max(140),
        description: z.string().trim().max(600).default(""),
        imageMediaId: z.string().trim().optional().nullable(),
        minScore: z.coerce.number().int().min(0).max(999).optional().nullable(),
      }),
    )
    .min(1)
    .max(8),
});

export const eventSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  slug: z
    .string()
    .trim()
    .max(110)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(4000).optional().nullable(),
  coverMediaId: z.string().trim().optional().nullable(),
  kind: z.enum(["CONCERT", "FESTIVAL", "MOVIE", "CULTURAL", "OTHER"]),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date().optional().nullable(),
  venue: z.string().trim().max(160).optional().nullable(),
  location: z.string().trim().max(160).optional().nullable(),
  ticketUrl: z.string().trim().url().max(400).optional().nullable().or(z.literal("")),
  isFeatured: z.boolean().default(false),
});

export const videoSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  slug: z
    .string()
    .trim()
    .max(110)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(2000).optional().nullable(),
  youtubeUrl: z.string().trim().max(400).optional().or(z.literal("")),
  externalUrl: z.string().trim().max(400).optional().or(z.literal("")),
  thumbnailMediaId: z.string().trim().optional().nullable(),
  categoryId: z.string().trim().optional().nullable(),
  isFeatured: z.boolean().default(false),
});

export const socialPostSchema = z.object({
  platform: z.enum(["YOUTUBE", "TIKTOK", "INSTAGRAM"]),
  title: z.string().trim().min(2, "Title is required").max(200),
  creatorName: z.string().trim().min(1).max(120),
  creatorHandle: z.string().trim().min(1).max(80),
  profileUrl: z.string().trim().url("Enter a valid profile URL").max(400),
  contentUrl: z.string().trim().url("Enter a valid content URL").max(500),
  caption: z.string().trim().max(600).optional().nullable(),
  contentType: z.enum(["VIDEO", "REEL", "CAROUSEL", "IMAGE"]),
  durationLabel: z.string().trim().max(20).optional().nullable(),
  categoryId: z.string().trim().optional().nullable(),
  isFeatured: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(10, "Use at least 10 characters"),
});

// ---------------------------------------------------------------------------
// Slideshows (homepage hero + per-category featured stories)
// ---------------------------------------------------------------------------

export const slideshowSettingsSchema = z.object({
  autoplayEnabled: z.boolean().default(true),
  autoplayInterval: z.coerce.number().int().min(3).max(15).default(5),
  transitionType: z.enum(["slide", "fade"]).default("slide"),
  isActive: z.boolean().default(true),
});

export const slideshowSlideInputSchema = z.object({
  articleId: z.string().trim().min(1),
  customTitle: z.string().trim().max(160).optional().nullable(),
  customSubtitle: z.string().trim().max(300).optional().nullable(),
  eyebrow: z.string().trim().max(60).optional().nullable(),
  displayImageMediaId: z.string().trim().optional().nullable(),
  isActive: z.boolean().default(true),
  startsAt: z.string().datetime({ offset: true }).optional().nullable(),
  endsAt: z.string().datetime({ offset: true }).optional().nullable(),
});

export const slideshowSlideUpdateSchema = slideshowSlideInputSchema
  .omit({ articleId: true })
  .partial();

export const slideshowReorderSchema = z.object({
  slideshowId: z.string().trim().min(1),
  slideIds: z.array(z.string().trim().min(1)).min(1).max(20),
});
