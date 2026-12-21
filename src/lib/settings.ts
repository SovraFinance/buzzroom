import { prisma } from "@/lib/db";
import { SITE_NAME, SITE_TAGLINE } from "./constants";

export interface SiteSettings {
  siteName: string;
  tagline: string;
  description: string;
  siteUrl: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  socials: { twitter: string; instagram: string; tiktok: string; youtube: string; linkedin: string };
  defaultTheme: "light" | "dark" | "system";
  seoDefaultTitle: string;
  seoDefaultDescription: string;
  seoSocialImageMediaId: string | null;
  indexSite: boolean;
  defaultAuthorId: string | null;
  articlesPerPage: number;
  showReadingTime: boolean;
  showViewCounts: boolean;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: SITE_NAME,
  tagline: SITE_TAGLINE,
  description:
    "BUZZROOM is a next-generation digital magazine covering internet culture, tech, business, entertainment and the lifestyle that moves the internet.",
  siteUrl: "",
  contactEmail: "hello@buzzroom.test",
  contactPhone: "",
  address: "",
  socials: { twitter: "", instagram: "", tiktok: "", youtube: "", linkedin: "" },
  defaultTheme: "light",
  seoDefaultTitle: "",
  seoDefaultDescription: "",
  seoSocialImageMediaId: null,
  indexSite: true,
  defaultAuthorId: null,
  articlesPerPage: 12,
  showReadingTime: true,
  showViewCounts: false,
};

export interface HomepageConfig {
  heroArticleId: string | null;
  secondaryArticleIds: string[];
  breakingArticleIds: string[];
  trendingArticleIds: string[];
  popularOverrideIds: string[];
  categorySlugs: string[];
  microblogIds: string[];
  quizIds: string[];
  eventIds: string[];
  videoIds: string[];
  latestLimit: number;
}

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfig = {
  heroArticleId: null,
  secondaryArticleIds: [],
  breakingArticleIds: [],
  trendingArticleIds: [],
  popularOverrideIds: [],
  categorySlugs: [],
  microblogIds: [],
  quizIds: [],
  eventIds: [],
  videoIds: [],
  latestLimit: 12,
};

export async function getSiteSettings(): Promise<SiteSettings> {
  const rows = await prisma.siteSetting.findMany({ where: { key: { startsWith: "settings." } } });
  const merged: SiteSettings = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    const value = row.value as Record<string, unknown>;
    if (row.key === "settings.general") Object.assign(merged, value);
    if (row.key === "settings.brand") {
      if (value.socials) merged.socials = { ...merged.socials, ...(value.socials as Record<string, string>) };
      if (typeof value.defaultTheme === "string") merged.defaultTheme = value.defaultTheme as SiteSettings["defaultTheme"];
    }
    if (row.key === "settings.seo") {
      if (typeof value.defaultTitle === "string") merged.seoDefaultTitle = value.defaultTitle;
      if (typeof value.defaultDescription === "string") merged.seoDefaultDescription = value.defaultDescription;
      if (typeof value.socialImageMediaId === "string") merged.seoSocialImageMediaId = value.socialImageMediaId;
      if (typeof value.indexSite === "boolean") merged.indexSite = value.indexSite;
    }
    if (row.key === "settings.editorial") {
      if (typeof value.defaultAuthorId === "string") merged.defaultAuthorId = value.defaultAuthorId;
      if (typeof value.articlesPerPage === "number") merged.articlesPerPage = value.articlesPerPage;
      if (typeof value.showReadingTime === "boolean") merged.showReadingTime = value.showReadingTime;
      if (typeof value.showViewCounts === "boolean") merged.showViewCounts = value.showViewCounts;
    }
  }
  return merged;
}

export async function getHomepageConfig(): Promise<HomepageConfig> {
  const row = await prisma.homepageConfiguration.findUnique({ where: { id: "default" } });
  if (!row) return { ...DEFAULT_HOMEPAGE_CONFIG };
  const parsed = row.data as Partial<HomepageConfig>;
  return {
    ...DEFAULT_HOMEPAGE_CONFIG,
    ...parsed,
    secondaryArticleIds: Array.isArray(parsed.secondaryArticleIds) ? parsed.secondaryArticleIds : [],
    breakingArticleIds: Array.isArray(parsed.breakingArticleIds) ? parsed.breakingArticleIds : [],
    trendingArticleIds: Array.isArray(parsed.trendingArticleIds) ? parsed.trendingArticleIds : [],
    popularOverrideIds: Array.isArray(parsed.popularOverrideIds) ? parsed.popularOverrideIds : [],
    categorySlugs: Array.isArray(parsed.categorySlugs) ? parsed.categorySlugs : [],
    microblogIds: Array.isArray(parsed.microblogIds) ? parsed.microblogIds : [],
    quizIds: Array.isArray(parsed.quizIds) ? parsed.quizIds : [],
    eventIds: Array.isArray(parsed.eventIds) ? parsed.eventIds : [],
    videoIds: Array.isArray(parsed.videoIds) ? parsed.videoIds : [],
  };
}

export async function setSetting(key: string, group: string, value: unknown, userId?: string) {
  await prisma.siteSetting.upsert({
    where: { key },
    create: { key, group, value: value as never, updatedById: userId },
    update: { value: value as never, group, updatedById: userId },
  });
}
