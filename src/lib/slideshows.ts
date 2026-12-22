import { prisma } from "@/lib/db";
import { publishedWhere, ARTICLE_CARD_INCLUDE } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export interface SlideshowSlideData {
  slideId: string;
  articleId: string;
  href: string;
  title: string;
  subtitle: string | null;
  eyebrow: string | null;
  category: { name: string; color: string };
  imageMediaId: string | null;
  imageAlt: string;
  author: { name: string; slug: string };
  publishedLabel: string;
  readingTime: number;
}

export interface SlideshowData {
  slideshowId: string;
  placement: "HOMEPAGE" | "CATEGORY";
  categoryId: string | null;
  autoplayEnabled: boolean;
  autoplayInterval: number; // seconds
  transitionType: "slide" | "fade";
  slides: SlideshowSlideData[];
}

function clampInterval(seconds: number): number {
  return Math.min(15, Math.max(3, Math.round(seconds) || 5));
}

/** A slide is publicly eligible when it is active, inside its schedule window and its article is published. */
export function slideEligibilityWhere(now = new Date()) {
  return {
    deletedAt: null,
    isActive: true,
    OR: [{ startsAt: null }, { startsAt: { lte: now } }],
    AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
  };
}

async function loadSlideshow(where: Prisma.SlideshowWhereInput): Promise<SlideshowData | null> {
  const now = new Date();
  const slideshow = await prisma.slideshow.findFirst({
    where,
    include: {
      slides: {
        where: slideEligibilityWhere(now),
        orderBy: { displayOrder: "asc" },
        take: 10,
        include: {
          article: { include: ARTICLE_CARD_INCLUDE },
          displayImage: true,
        },
      },
    },
  });
  if (!slideshow) return null;

  const slides: SlideshowSlideData[] = slideshow.slides
    .filter((slide) => slide.article.status === "PUBLISHED" && slide.article.deletedAt === null && (slide.article.publishedAt?.getTime() ?? Infinity) <= now.getTime())
    .map((slide) => ({
      slideId: slide.id,
      articleId: slide.articleId,
      href: `/article/${slide.article.slug}`,
      title: slide.customTitle?.trim() || slide.article.title,
      subtitle: slide.customSubtitle?.trim() || slide.article.excerpt || null,
      eyebrow: slide.eyebrow?.trim() || null,
      category: { name: slide.article.category.name, color: slide.article.category.color },
      imageMediaId: slide.displayImageMediaId ?? slide.article.coverMediaId,
      imageAlt: slide.displayImage?.caption || slide.displayImage?.alt || slide.article.coverCaption || slide.article.title,
      author: { name: slide.article.author.name, slug: slide.article.author.slug },
      // formatted on the server so SSR and hydration render identical text (no TZ drift)
      publishedLabel: formatDate(slide.article.publishedAt ?? slide.article.createdAt),
      readingTime: slide.article.readingTime,
    }));

  return {
    slideshowId: slideshow.id,
    placement: slideshow.placement,
    categoryId: slideshow.categoryId,
    autoplayEnabled: slideshow.autoplayEnabled && slides.length > 1,
    autoplayInterval: clampInterval(slideshow.autoplayInterval),
    transitionType: slideshow.transitionType === "fade" ? "fade" : "slide",
    slides,
  };
}

/** The homepage editorial slideshow (only publicly eligible slides). */
export async function getHomepageSlideshow(): Promise<SlideshowData | null> {
  return loadSlideshow({ placement: "HOMEPAGE", isActive: true });
}

/** The editorial slideshow for a category page (only that category's eligible slides). */
export async function getCategorySlideshow(categoryId: string): Promise<SlideshowData | null> {
  return loadSlideshow({ placement: "CATEGORY", categoryId, isActive: true, category: { deletedAt: null } });
}

/** CMS fetch: every slide including inactive/expired ones, for the manager. */
export async function getSlideshowForAdmin(where: Prisma.SlideshowWhereInput) {
  return prisma.slideshow.findFirst({
    where,
    include: {
      slides: {
        where: { deletedAt: null },
        orderBy: { displayOrder: "asc" },
        include: {
          article: { include: { category: true, author: true } },
          displayImage: true,
        },
      },
    },
  });
}

export function homepageSlideshowWhere() {
  return { placement: "HOMEPAGE" as const };
}

export function categorySlideshowWhere(categoryId: string) {
  return { placement: "CATEGORY" as const, categoryId };
}

export { publishedWhere };
