import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { sanitizeArticleHtml, formatDate, formatDateTime, absoluteUrl } from "@/lib/utils";
import { getArticleBySlug, getRelatedArticles, getAdjacentArticles, getPopularArticles } from "@/lib/queries";
import { CategoryBadge, TallCard, ListRow } from "@/components/public/article-card";
import { ReadingProgress } from "@/components/public/reading-progress";
import { ShareButtons } from "@/components/public/share-buttons";
import { ViewTracker } from "@/components/public/view-tracker";
import { ArrowLeft, ArrowRight, CalendarClock } from "lucide-react";

// Article pages use ISR (60s) with on-demand invalidation: the publish, unpublish,
// archive and update actions call revalidatePath("/", "layout"), so freshly published
// stories appear immediately while steady-state views are served from the CDN edge.
// generateStaticParams prerenders known slugs at build; unknown/new slugs render on
// demand and are cached by the ISR fallback.
export const revalidate = 60;

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null },
    select: { slug: true },
  });
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "Story not found" };
  const title = article.seoTitle ?? article.title;
  const description = article.seoDescription ?? article.excerpt ?? undefined;
  const ogImage = article.socialMediaId
    ? `/api/media/${article.socialMediaId}`
    : article.coverMediaId
      ? `/api/media/${article.coverMediaId}`
      : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/article/${article.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: article.publishedAt?.toISOString(),
      authors: [article.author.name],
      images: ogImage ? [{ url: ogImage }] : undefined,
      section: article.category.name,
      tags: article.tags.map((t) => t.tag.name),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const [related, adjacent, popular] = await Promise.all([
    getRelatedArticles(article, 3),
    getAdjacentArticles(article),
    getPopularArticles(5),
  ]);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt ?? undefined,
    image: article.coverMediaId ? [absoluteUrl(`/api/media/${article.coverMediaId}`)] : undefined,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: (article.updatedContentAt ?? article.updatedAt).toISOString(),
    author: { "@type": "Person", name: article.author.name, url: absoluteUrl(`/author/${article.author.slug}`) },
    publisher: { "@type": "Organization", name: "BUZZROOM", url: absoluteUrl("/") },
    mainEntityOfPage: absoluteUrl(`/article/${article.slug}`),
    articleSection: article.category.name,
    keywords: article.tags.map((t) => t.tag.name).join(", "),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: article.category.name, item: absoluteUrl(`/category/${article.category.slug}`) },
      { "@type": "ListItem", position: 3, name: article.title, item: absoluteUrl(`/article/${article.slug}`) },
    ],
  };

  return (
    <article className="pb-20">
      <ViewTracker articleId={article.id} />
      <ReadingProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      {/* Header */}
      <header className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
        <nav className="mb-8 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-accent">Home</Link>
          <span className="mx-1.5 text-line">/</span>
          <Link href={`/category/${article.category.slug}`} className="hover:text-accent">
            {article.category.name}
          </Link>
          <span className="mx-1.5 text-line">/</span>
          <span className="inline-block max-w-[55%] truncate align-middle text-fg">{article.title}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          <CategoryBadge name={article.category.name} slug={article.category.slug} color={article.category.color} />
          {article.isBreaking && (
            <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Breaking
            </span>
          )}
        </div>

        <h1 className="mt-6 font-heavy text-4xl leading-[1.03] tracking-tight sm:text-5xl lg:text-[3.4rem]">
          {article.title}
        </h1>
        {article.subtitle && (
          <p className="mt-5 font-display text-xl leading-relaxed text-muted sm:text-2xl">{article.subtitle}</p>
        )}

        {/* Byline */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-6 border-y border-line py-5">
          <div className="flex items-center gap-3">
            {article.author.avatarMediaId ? (
              <div className="relative h-11 w-11 overflow-hidden rounded-full bg-surface-2">
                <Image src={`/api/media/${article.author.avatarMediaId}`} alt={article.author.name} fill sizes="44px" className="object-cover" />
              </div>
            ) : (
              <div className="grid h-11 w-11 place-items-center rounded-full bg-accent font-heavy text-white">
                {article.author.name.slice(0, 1)}
              </div>
            )}
            <div>
              <Link href={`/author/${article.author.slug}`} className="font-display font-bold hover:text-accent">
                {article.author.name}
              </Link>
              <p className="text-xs text-muted">
                {article.author.position ? `${article.author.position} · ` : ""}
                Published {formatDate(article.publishedAt)}
                {article.readingTime ? ` · ${article.readingTime} min read` : ""}
              </p>
            </div>
          </div>
          <ShareButtons title={article.title} path={`/article/${article.slug}`} />
        </div>
      </header>

      {/* Hero image */}
      {article.coverMediaId && (
        <figure className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
          <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-surface-2">
            <Image
              src={`/api/media/${article.coverMediaId}`}
              alt={article.coverCaption ?? article.title}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 768px) 100vw, 1152px"
              className="object-cover"
            />
          </div>
          {article.coverCaption && (
            <figcaption className="mt-3 text-center text-xs text-muted">{article.coverCaption}</figcaption>
          )}
        </figure>
      )}

      {/* Body + sidebar */}
      <div className="mx-auto mt-12 grid grid-cols-1 max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <div className="col-span-1 lg:col-span-8">
          <div id="article-body" className="editorial-body" dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(article.content) }} />

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="mt-12 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-bold uppercase tracking-widest text-muted">Tags</span>
              {article.tags.map(({ tag }) => (
                <Link
                  key={tag.id}
                  href={`/tag/${tag.slug}`}
                  className="rounded-full border border-line px-3.5 py-1.5 font-display text-sm font-semibold transition-colors hover:border-accent hover:text-accent"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}

          {/* Prev / next */}
          <nav className="mt-12 grid grid-cols-1 gap-4 border-t border-line pt-8 sm:grid-cols-2" aria-label="Article navigation">
            {adjacent.prev ? (
              <Link
                href={`/article/${adjacent.prev.slug}`}
                className="group rounded-2xl border border-line p-5 transition-colors hover:border-accent"
              >
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-muted">
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous
                </span>
                <p className="mt-2 line-clamp-2 font-display font-bold group-hover:text-accent">{adjacent.prev.title}</p>
              </Link>
            ) : <span />}
            {adjacent.next ? (
              <Link
                href={`/article/${adjacent.next.slug}`}
                className="group rounded-2xl border border-line p-5 text-right transition-colors hover:border-accent"
              >
                <span className="flex items-center justify-end gap-1.5 text-xs font-bold uppercase tracking-widest text-muted">
                  Next <ArrowRight className="h-3.5 w-3.5" />
                </span>
                <p className="mt-2 line-clamp-2 font-display font-bold group-hover:text-accent">{adjacent.next.title}</p>
              </Link>
            ) : null}
          </nav>

          {/* Related */}
          {related.length > 0 && (
            <section className="mt-16" aria-label="Related stories">
              <h2 className="mb-6 font-heavy text-2xl tracking-tight">Related stories</h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                {related.map((a) => (
                  <TallCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="col-span-1 lg:col-span-4">
          <div className="sticky top-24 space-y-8">
            {/* Author card */}
            <div className="rounded-2xl border border-line bg-surface p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-muted">Written by</p>
              <div className="mt-4 flex items-center gap-4">
                {article.author.avatarMediaId ? (
                  <div className="relative h-14 w-14 overflow-hidden rounded-full bg-surface-2">
                    <Image src={`/api/media/${article.author.avatarMediaId}`} alt={article.author.name} fill sizes="56px" className="object-cover" />
                  </div>
                ) : (
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-cobalt font-heavy text-white">
                    {article.author.name.slice(0, 1)}
                  </div>
                )}
                <div>
                  <Link href={`/author/${article.author.slug}`} className="font-display text-lg font-bold hover:text-accent">
                    {article.author.name}
                  </Link>
                  <p className="text-xs text-muted">{article.author.position}</p>
                </div>
              </div>
              {article.author.bio && <p className="mt-4 line-clamp-4 text-sm text-muted">{article.author.bio}</p>}
              <Link
                href={`/author/${article.author.slug}`}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 font-display text-sm font-bold hover:border-accent hover:text-accent"
              >
                All stories by {article.author.name.split(" ")[0]} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Popular */}
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h3 className="mb-2 flex items-center gap-2 font-heavy text-lg tracking-tight">
                <span className="h-2.5 w-2.5 rounded-full bg-accent" /> Popular this week
              </h3>
              {popular.map((a, i) => (
                <ListRow key={a.id} article={a} index={i} />
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Schedule note for clarity when updated */}
      {article.updatedContentAt && article.updatedContentAt.getTime() - (article.publishedAt?.getTime() ?? 0) > 86_400_000 && (
        <p className="mx-auto mt-10 flex max-w-4xl items-center gap-2 px-4 text-xs text-muted sm:px-6">
          <CalendarClock className="h-3.5 w-3.5" /> Last updated {formatDateTime(article.updatedContentAt)}
        </p>
      )}
    </article>
  );
}
