import type { PrismaClient } from "@prisma/client";

/**
 * Editorial slideshow seed data — shared by the full reseed (prisma/seed-media.ts)
 * and the non-destructive production seeder (scripts/seed-slideshows.ts).
 *
 * Articles are resolved dynamically by category (must be published with a cover),
 * so the same logic works against a fresh local database and the production data.
 */

export interface SlideSeed {
  eyebrow?: string;
  customTitle?: string;
  customSubtitle?: string;
}

export interface SlideshowSeedDefinition {
  placement: "HOMEPAGE" | "CATEGORY";
  categorySlug?: string; // required for CATEGORY
  autoplayEnabled: boolean;
  autoplayInterval: number;
  transitionType: "slide" | "fade";
  isActive: boolean;
  slideCount: number;
  slides: SlideSeed[];
}

export const SLIDESHOW_SEEDS: SlideshowSeedDefinition[] = [
  {
    placement: "HOMEPAGE",
    autoplayEnabled: true,
    autoplayInterval: 5,
    transitionType: "slide",
    isActive: true,
    slideCount: 5,
    slides: [
      { eyebrow: "Big read" },
      { eyebrow: "Editor's pick" },
      { eyebrow: "The drop" },
      { eyebrow: "Culture shift" },
      { eyebrow: "Trending now" },
    ],
  },
  {
    placement: "CATEGORY",
    categorySlug: "news",
    autoplayEnabled: true,
    autoplayInterval: 6,
    transitionType: "slide",
    isActive: true,
    slideCount: 3,
    slides: [{ eyebrow: "On the wire" }, { eyebrow: "Verified" }, { eyebrow: "Developing" }],
  },
  {
    placement: "CATEGORY",
    categorySlug: "entertainment",
    autoplayEnabled: true,
    autoplayInterval: 6,
    transitionType: "slide",
    isActive: true,
    slideCount: 3,
    slides: [{ eyebrow: "Screen time" }, { eyebrow: "Watchlist" }, { eyebrow: "Fan favourite" }],
  },
];

export async function seedSlideshows(prisma: PrismaClient): Promise<{ created: number; skipped: string[] }> {
  const skipped: string[] = [];
  let created = 0;

  for (const def of SLIDESHOW_SEEDS) {
    const categorySlug = def.categorySlug ?? null;
    if (def.placement === "CATEGORY" && !categorySlug) continue;

    if (def.placement === "CATEGORY" && categorySlug) {
      const category = await prisma.category.findFirst({ where: { slug: categorySlug, deletedAt: null, isActive: true } });
      if (!category) {
        skipped.push(`${categorySlug}: category missing`);
        continue;
      }
    }

    const pool = await prisma.article.findMany({
      where: {
        ...{ status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null },
        ...(def.placement === "CATEGORY" && categorySlug
          ? { category: { slug: categorySlug, isActive: true, deletedAt: null } }
          : {}),
        coverMediaId: { not: null },
      },
      orderBy: [{ isFeatured: "desc" }, { viewCount: "desc" }, { publishedAt: "desc" }],
      take: def.slideCount + 4,
      select: { id: true },
    });

    const picked = pool.slice(0, def.slideCount);
    if (picked.length === 0) {
      skipped.push(`${categorySlug ?? "homepage"}: no eligible articles with covers`);
      continue;
    }

    const data = {
      autoplayEnabled: def.autoplayEnabled,
      autoplayInterval: def.autoplayInterval,
      transitionType: def.transitionType,
      isActive: def.isActive,
    };

    let categoryId: string | null = null;
    if (def.placement === "CATEGORY" && categorySlug) {
      categoryId = (await prisma.category.findFirst({ where: { slug: categorySlug }, select: { id: true } }))?.id ?? null;
      if (!categoryId) {
        skipped.push(`${categorySlug}: category missing`);
        continue;
      }
    }

    const existing = await prisma.slideshow.findFirst({
      where: def.placement === "HOMEPAGE" ? { placement: "HOMEPAGE" } : { placement: "CATEGORY", categoryId },
    });
    const slideshow = existing
      ? await prisma.slideshow.update({ where: { id: existing.id }, data })
      : await prisma.slideshow.create({
          data: def.placement === "HOMEPAGE" ? { placement: "HOMEPAGE", ...data } : { placement: "CATEGORY", categoryId: categoryId!, ...data },
        });

    // remove stale slides then insert fresh editorial picks (order preserved)
    await prisma.slideshowSlide.deleteMany({ where: { slideshowId: slideshow.id } });
    let order = 0;
    for (const [i, article] of picked.entries()) {
      const meta = def.slides[i] ?? {};
      await prisma.slideshowSlide.create({
        data: {
          slideshowId: slideshow.id,
          articleId: article.id,
          eyebrow: meta.eyebrow ?? null,
          customTitle: meta.customTitle ?? null,
          customSubtitle: meta.customSubtitle ?? null,
          displayOrder: order++,
          isActive: true,
        },
      });
    }
    created += 1;
  }

  return { created, skipped };
}
