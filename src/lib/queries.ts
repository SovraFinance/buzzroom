import { cache } from "react";
import { prisma } from "@/lib/db";
import { Prisma, type Article, type Category } from "@prisma/client";
import { getHomepageConfig, type HomepageConfig } from "@/lib/settings";

export const ARTICLE_CARD_INCLUDE = {
  author: true,
  category: true,
  coverMedia: true,
  tags: { include: { tag: true } },
} satisfies Prisma.ArticleInclude;

export type ArticleCard = Prisma.ArticleGetPayload<{ include: typeof ARTICLE_CARD_INCLUDE }>;

export function publishedWhere(): Prisma.ArticleWhereInput {
  return {
    status: "PUBLISHED",
    publishedAt: { lte: new Date() },
    deletedAt: null,
  };
}

export async function listPublishedArticles(options: {
  page?: number;
  perPage?: number;
  categoryId?: string;
  categorySlug?: string;
  authorId?: string;
  tagSlug?: string;
  excludeIds?: string[];
  orderBy?: "newest" | "views";
}): Promise<{ items: ArticleCard[]; total: number }> {
  const page = Math.max(1, options.page ?? 1);
  const perPage = Math.min(48, Math.max(1, options.perPage ?? 12));
  const where: Prisma.ArticleWhereInput = { ...publishedWhere() };
  if (options.categoryId) where.categoryId = options.categoryId;
  if (options.categorySlug) where.category = { slug: options.categorySlug, isActive: true, deletedAt: null };
  if (options.authorId) where.authorId = options.authorId;
  if (options.tagSlug) where.tags = { some: { tag: { slug: options.tagSlug } } };
  if (options.excludeIds?.length) where.id = { notIn: options.excludeIds };

  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where,
      include: ARTICLE_CARD_INCLUDE,
      orderBy: options.orderBy === "views" ? { viewCount: "desc" } : [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.article.count({ where }),
  ]);
  return { items, total };
}

// per-request memoization: the article page and its generateMetadata both need the
// article — without cache() that is the same heavy query twice per render
export const getArticleBySlug = cache(async (slug: string): Promise<ArticleCard | null> => {
  return prisma.article.findFirst({
    where: { slug, ...publishedWhere() },
    include: ARTICLE_CARD_INCLUDE,
  });
});

export async function getArticleById(id: string) {
  return prisma.article.findUnique({
    where: { id },
    include: ARTICLE_CARD_INCLUDE,
  });
}

export async function getHeroArticles(config?: HomepageConfig): Promise<{
  hero: ArticleCard | null;
  secondary: ArticleCard[];
}> {
  const cfg = config ?? (await getHomepageConfig());
  const ids = [cfg.heroArticleId, ...cfg.secondaryArticleIds].filter((x): x is string => Boolean(x));
  const explicit = ids.length
    ? await prisma.article.findMany({ where: { id: { in: ids }, ...publishedWhere() }, include: ARTICLE_CARD_INCLUDE })
    : [];
  const byId = new Map(explicit.map((a) => [a.id, a]));
  const hero = (cfg.heroArticleId && byId.get(cfg.heroArticleId)) || null;
  const secondary = cfg.secondaryArticleIds
    .map((id) => byId.get(id))
    .filter((a): a is ArticleCard => Boolean(a) && a!.id !== hero?.id)
    .slice(0, 3);

  if (!hero) {
    const featured = await prisma.article.findFirst({
      where: { ...publishedWhere(), isFeatured: true },
      include: ARTICLE_CARD_INCLUDE,
      orderBy: { publishedAt: "desc" },
    });
    if (featured) return { hero: featured, secondary: dedupe(secondary, featured.id).slice(0, 3) };
    const fallback = await listPublishedArticles({ perPage: 4 });
    const [first, ...rest] = fallback.items;
    return { hero: first ?? null, secondary: rest.slice(0, 3) };
  }
  if (secondary.length < 2) {
    const filler = await listPublishedArticles({
      perPage: 5 - secondary.length + 1,
      excludeIds: [hero.id, ...secondary.map((a) => a.id)],
    });
    secondary.push(...filler.items.slice(0, Math.max(0, 3 - secondary.length)));
  }
  return { hero, secondary: secondary.slice(0, 3) };
}

function dedupe(items: ArticleCard[], excludeId?: string): ArticleCard[] {
  const seen = new Set<string>();
  if (excludeId) seen.add(excludeId);
  return items.filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)));
}

export async function getBreakingArticles(limit = 4): Promise<ArticleCard[]> {
  const cfg = await getHomepageConfig();
  if (cfg.breakingArticleIds.length) {
    const explicit = await prisma.article.findMany({
      where: { id: { in: cfg.breakingArticleIds }, ...publishedWhere() },
      include: ARTICLE_CARD_INCLUDE,
      orderBy: { publishedAt: "desc" },
      take: limit,
    });
    if (explicit.length) return explicit;
  }
  return prisma.article.findMany({
    where: { ...publishedWhere(), isBreaking: true },
    include: ARTICLE_CARD_INCLUDE,
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
}

export async function getTrendingArticles(limit = 8): Promise<ArticleCard[]> {
  const cfg = await getHomepageConfig();
  if (cfg.trendingArticleIds.length) {
    const explicit = await prisma.article.findMany({
      where: { id: { in: cfg.trendingArticleIds }, ...publishedWhere() },
      include: ARTICLE_CARD_INCLUDE,
      take: limit,
    });
    if (explicit.length) return orderByIds(explicit, cfg.trendingArticleIds).slice(0, limit);
  }
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const recent = await prisma.article.findMany({
    where: { ...publishedWhere(), publishedAt: { gte: weekAgo } },
    include: ARTICLE_CARD_INCLUDE,
    orderBy: { viewCount: "desc" },
    take: limit,
  });
  if (recent.length >= limit) return recent;
  const older = await prisma.article.findMany({
    where: { ...publishedWhere(), publishedAt: { lt: weekAgo } },
    include: ARTICLE_CARD_INCLUDE,
    orderBy: { viewCount: "desc" },
    take: limit - recent.length,
  });
  return [...recent, ...older];
}

function orderByIds(items: ArticleCard[], ids: string[]): ArticleCard[] {
  const map = new Map(items.map((a) => [a.id, a]));
  return ids.map((id) => map.get(id)).filter((a): a is ArticleCard => Boolean(a));
}

export async function getPopularArticles(limit = 5): Promise<ArticleCard[]> {
  const cfg = await getHomepageConfig();
  if (cfg.popularOverrideIds.length) {
    const explicit = await prisma.article.findMany({
      where: { id: { in: cfg.popularOverrideIds }, ...publishedWhere() },
      include: ARTICLE_CARD_INCLUDE,
    });
    if (explicit.length) return orderByIds(explicit, cfg.popularOverrideIds).slice(0, limit);
  }
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const week = await prisma.article.findMany({
    where: { ...publishedWhere(), publishedAt: { gte: weekAgo } },
    include: ARTICLE_CARD_INCLUDE,
    orderBy: { viewCount: "desc" },
    take: limit,
  });
  if (week.length >= limit) return week;
  const allTime = await prisma.article.findMany({
    where: publishedWhere(),
    include: ARTICLE_CARD_INCLUDE,
    orderBy: { viewCount: "desc" },
    take: limit,
  });
  return dedupe([...week, ...allTime]).slice(0, limit);
}

export async function getCategoriesForHomepage(): Promise<Array<{ category: Category; articles: ArticleCard[] }>> {
  const cfg = await getHomepageConfig();
  const categories = await prisma.category.findMany({
    where: { isActive: true, deletedAt: null, showOnHomepage: true },
    orderBy: { displayOrder: "asc" },
  });
  const ordered = cfg.categorySlugs.length
    ? [
        ...cfg.categorySlugs
          .map((slug) => categories.find((c) => c.slug === slug))
          .filter((c): c is Category => Boolean(c)),
        ...categories.filter((c) => !cfg.categorySlugs.includes(c.slug)),
      ]
    : categories;

  const sections = await Promise.all(
    ordered.slice(0, 7).map(async (category) => ({
      category,
      articles: await prisma.article.findMany({
        where: { ...publishedWhere(), categoryId: category.id },
        include: ARTICLE_CARD_INCLUDE,
        orderBy: [{ publishedAt: "desc" }],
        take: 5,
      }),
    })),
  );
  return sections.filter((s) => s.articles.length > 0);
}

export async function getPublicCategories(): Promise<Category[]> {
  return prisma.category.findMany({
    where: { isActive: true, deletedAt: null },
    orderBy: { displayOrder: "asc" },
  });
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  return prisma.category.findFirst({ where: { slug, isActive: true, deletedAt: null } });
}

export async function getPopularTags(limit = 12) {
  const rows = await prisma.articleTag.groupBy({
    by: ["tagId"],
    where: { article: publishedWhere() },
    _count: { tagId: true },
    orderBy: { _count: { tagId: "desc" } },
    take: limit,
  });
  const tags = await prisma.tag.findMany({ where: { id: { in: rows.map((r) => r.tagId) } } });
  const byId = new Map(tags.map((t) => [t.id, t]));
  return rows.map((r) => ({ tag: byId.get(r.tagId)!, count: r._count.tagId })).filter((x) => x.tag);
}

export async function getRelatedArticles(article: Article, limit = 3): Promise<ArticleCard[]> {
  const tagIds = await prisma.articleTag.findMany({ where: { articleId: article.id }, select: { tagId: true } });
  const related = await prisma.article.findMany({
    where: {
      ...publishedWhere(),
      id: { not: article.id },
      OR: [
        { categoryId: article.categoryId },
        ...(tagIds.length ? [{ tags: { some: { tagId: { in: tagIds.map((t) => t.tagId) } } } }] : []),
      ],
    },
    include: ARTICLE_CARD_INCLUDE,
    orderBy: [{ publishedAt: "desc" }],
    take: limit,
  });
  return related;
}

export async function getAdjacentArticles(article: Article): Promise<{ prev: ArticleCard | null; next: ArticleCard | null }> {
  const [prev, next] = await Promise.all([
    prisma.article.findFirst({
      where: { ...publishedWhere(), publishedAt: { lt: article.publishedAt ?? undefined } },
      include: ARTICLE_CARD_INCLUDE,
      orderBy: { publishedAt: "desc" },
    }),
    prisma.article.findFirst({
      where: { ...publishedWhere(), publishedAt: { gt: article.publishedAt ?? undefined } },
      include: ARTICLE_CARD_INCLUDE,
      orderBy: { publishedAt: "asc" },
    }),
  ]);
  return { prev, next };
}

export interface SearchParamsInput {
  q?: string;
  category?: string;
  tag?: string;
  author?: string;
  page?: number;
  perPage?: number;
}

export async function searchArticles(params: SearchParamsInput): Promise<{
  items: ArticleCard[];
  total: number;
  query: string;
}> {
  const q = (params.q ?? "").trim();
  const page = Math.max(1, params.page ?? 1);
  const perPage = Math.min(24, Math.max(1, params.perPage ?? 12));
  const where: Prisma.ArticleWhereInput = { ...publishedWhere() };

  if (params.category) where.category = { slug: params.category };
  if (params.tag) where.tags = { some: { tag: { slug: params.tag } } };
  if (params.author) where.author = { slug: params.author };

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { subtitle: { contains: q, mode: "insensitive" } },
      { excerpt: { contains: q, mode: "insensitive" } },
      { plainText: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
      { author: { name: { contains: q, mode: "insensitive" } } },
      { tags: { some: { tag: { name: { contains: q, mode: "insensitive" } } } } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where,
      include: ARTICLE_CARD_INCLUDE,
      orderBy: [{ publishedAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.article.count({ where }),
  ]);
  return { items, total, query: q };
}

export async function searchSuggestions(q: string, limit = 6) {
  const { items } = await searchArticles({ q, perPage: limit });
  return items.map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    category: a.category.name,
    categoryColor: a.category.color,
    coverUrl: a.coverMediaId ? `/api/media/${a.coverMediaId}` : null,
  }));
}

export async function getAuthorBySlug(slug: string) {
  return prisma.author.findFirst({ where: { slug, isActive: true, deletedAt: null } });
}

export async function getTagBySlug(slug: string) {
  return prisma.tag.findUnique({ where: { slug } });
}

export async function getAllPublishedSlugs() {
  return prisma.article.findMany({
    where: publishedWhere(),
    select: { slug: true, updatedAt: true, publishedAt: true },
  });
}

export async function getTrendingTickerItems(): Promise<Array<{ label: string; href: string; kind: "tag" | "topic" | "article" }>> {
  const [tags, trending] = await Promise.all([getPopularTags(6), getTrendingArticles(4)]);
  const items: Array<{ label: string; href: string; kind: "tag" | "topic" | "article" }> = [];
  for (const t of tags) items.push({ label: `#${t.tag.name}`, href: `/tag/${t.tag.slug}`, kind: "tag" });
  for (const a of trending) items.push({ label: a.title, href: `/article/${a.slug}`, kind: "article" });
  return items;
}

// ---------------------------------------------------------------------------
// Microblogs (Quick Reads)
// ---------------------------------------------------------------------------

const MICROBLOG_INCLUDE = {
  author: true,
  category: true,
  cover: true,
  slides: { orderBy: { order: "asc" as const } },
} satisfies Prisma.MicroblogInclude;

export type MicroblogCard = Prisma.MicroblogGetPayload<{ include: typeof MICROBLOG_INCLUDE }>;

export function microblogWhere(): Prisma.MicroblogWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null };
}

export async function listMicroblogs(limit = 12, excludeIds?: string[]): Promise<MicroblogCard[]> {
  return prisma.microblog.findMany({
    where: { ...microblogWhere(), ...(excludeIds?.length ? { id: { notIn: excludeIds } } : {}) },
    include: MICROBLOG_INCLUDE,
    orderBy: [{ publishedAt: "desc" }],
    take: limit,
  });
}

export async function getMicroblogBySlug(slug: string): Promise<MicroblogCard | null> {
  return prisma.microblog.findFirst({ where: { slug, ...microblogWhere() }, include: MICROBLOG_INCLUDE });
}

export async function getMicroblogById(id: string) {
  return prisma.microblog.findUnique({ where: { id }, include: MICROBLOG_INCLUDE });
}

// ---------------------------------------------------------------------------
// Quizzes (Playground)
// ---------------------------------------------------------------------------

const QUIZ_INCLUDE = {
  questions: { orderBy: { order: "asc" as const }, include: { answers: { orderBy: { order: "asc" as const } } } },
  results: { orderBy: { order: "asc" as const }, include: { image: true } },
} satisfies Prisma.QuizInclude;

export type QuizFull = Prisma.QuizGetPayload<{ include: typeof QUIZ_INCLUDE }>;

export function quizWhere(): Prisma.QuizWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null };
}

export async function listQuizzes(limit = 12): Promise<QuizFull[]> {
  return prisma.quiz.findMany({
    where: quizWhere(),
    include: { ...QUIZ_INCLUDE, _count: { select: { attempts: true } } },
    orderBy: [{ publishedAt: "desc" }],
    take: limit,
  }) as unknown as Promise<QuizFull[]>;
}

export async function getQuizBySlug(slug: string): Promise<QuizFull | null> {
  return prisma.quiz.findFirst({ where: { slug, ...quizWhere() }, include: QUIZ_INCLUDE });
}

export async function getQuizById(id: string) {
  return prisma.quiz.findUnique({ where: { id }, include: QUIZ_INCLUDE });
}

// ---------------------------------------------------------------------------
// Events (What's On)
// ---------------------------------------------------------------------------

const EVENT_INCLUDE = { cover: true } satisfies Prisma.EventInclude;
export type EventCard = Prisma.EventGetPayload<{ include: typeof EVENT_INCLUDE }>;

export function eventWhere(): Prisma.EventWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null };
}

export async function listEvents(opts: { limit?: number; upcoming?: boolean; featuredFirst?: boolean } = {}) {
  const where: Prisma.EventWhereInput = { ...eventWhere() };
  if (opts.upcoming) where.startsAt = { gte: new Date(Date.now() - 6 * 3600_000) };
  return prisma.event.findMany({
    where,
    include: EVENT_INCLUDE,
    orderBy: opts.upcoming ? { startsAt: "asc" } : [{ isFeatured: "desc" }, { startsAt: "desc" }],
    take: opts.limit ?? 12,
  });
}

export async function getEventBySlug(slug: string): Promise<EventCard | null> {
  return prisma.event.findFirst({ where: { slug, ...eventWhere() }, include: EVENT_INCLUDE });
}

// ---------------------------------------------------------------------------
// Videos (Watch This)
// ---------------------------------------------------------------------------

const VIDEO_INCLUDE = { category: true, thumbnail: true } satisfies Prisma.VideoInclude;
export type VideoCard = Prisma.VideoGetPayload<{ include: typeof VIDEO_INCLUDE }>;

export function videoWhere(): Prisma.VideoWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null };
}

export async function listVideos(limit = 12, opts: { featuredFirst?: boolean; categoryId?: string } = {}) {
  return prisma.video.findMany({
    where: { ...videoWhere(), ...(opts.categoryId ? { categoryId: opts.categoryId } : {}) },
    include: VIDEO_INCLUDE,
    orderBy: opts.featuredFirst ? [{ isFeatured: "desc" }, { publishedAt: "desc" }] : { publishedAt: "desc" },
    take: limit,
  });
}

export async function getVideoBySlug(slug: string): Promise<VideoCard | null> {
  return prisma.video.findFirst({ where: { slug, ...videoWhere() }, include: VIDEO_INCLUDE });
}
