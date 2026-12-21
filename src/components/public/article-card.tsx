import Link from "next/link";
import Image from "next/image";
import type { ArticleCard as ArticleCardType } from "@/lib/queries";
import { formatDate, truncate, cn, countWords, htmlToPlainText } from "@/lib/utils";

export function CategoryBadge({
  name,
  slug,
  color,
  className,
}: {
  name: string;
  slug: string;
  color: string;
  className?: string;
}) {
  return (
    <Link
      href={`/category/${slug}`}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-night transition-transform hover:-translate-y-0.5",
        className,
      )}
      style={{ backgroundColor: color }}
      aria-label={`Category: ${name}`}
    >
      {name}
    </Link>
  );
}

export function MetaLine({
  author,
  date,
  readingTime,
  showAuthor = true,
  className,
}: {
  author?: { name: string; slug: string };
  date?: Date | string | null;
  readingTime?: number | null;
  showAuthor?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted", className)}>
      {showAuthor && author && (
        <Link href={`/authors/${author.slug}`} className="font-semibold text-fg hover:text-accent">
          {author.name}
        </Link>
      )}
      {date && <span>{formatDate(date)}</span>}
      {typeof readingTime === "number" && <span>· {readingTime} min read</span>}
    </div>
  );
}

function Cover({
  article,
  sizes,
  priority,
  className,
}: {
  article: ArticleCardType;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!article.coverMediaId) {
    return (
      <div
        className={cn("grid h-full w-full place-items-center bg-surface-2", className)}
        aria-hidden
      >
        <span className="font-heavy text-3xl opacity-20">{article.title.slice(0, 1)}</span>
      </div>
    );
  }
  return (
    <Image
      src={`/api/media/${article.coverMediaId}`}
      alt={article.coverCaption ?? article.title}
      fill
      sizes={sizes}
      priority={priority}
      className={cn("object-cover", className)}
    />
  );
}

/** Big asymmetric hero/feature card used in the homepage hero + category pages. */
export function FeatureCard({
  article,
  priority,
  className,
}: {
  article: ArticleCardType;
  priority?: boolean;
  className?: string;
}) {
  return (
    <article className={cn("group relative overflow-hidden rounded-3xl bg-night text-white", className)}>
      <Link href={`/article/${article.slug}`} className="absolute inset-0 z-10" aria-label={article.title} />
      <div className="relative h-full min-h-[420px] w-full">
        <Cover
          article={article}
          priority={priority}
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 66vw, 60vw"
          className="opacity-90 transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-night"
              style={{ backgroundColor: article.category.color }}
            >
              {article.category.name}
            </span>
            {article.isFeatured && (
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
                Featured
              </span>
            )}
            {article.isBreaking && (
              <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Breaking
              </span>
            )}
          </div>
          <h2 className="mt-4 max-w-3xl font-heavy text-3xl leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
            {article.title}
          </h2>
          {article.excerpt && (
            <p className="mt-3 max-w-2xl font-display text-sm text-white/75 sm:text-base">
              {truncate(article.excerpt, 160)}
            </p>
          )}
          <MetaLine
            author={article.author}
            date={article.publishedAt}
            readingTime={article.readingTime}
            className="mt-4 text-white/70 [&_a]:text-white"
          />
        </div>
      </div>
    </article>
  );
}

/** Vertical image card. */
export function TallCard({
  article,
  priority,
  className,
}: {
  article: ArticleCardType;
  priority?: boolean;
  className?: string;
}) {
  return (
    <article className={cn("group flex flex-col", className)}>
      <Link href={`/article/${article.slug}`} className="relative block aspect-[3/2] overflow-hidden rounded-2xl bg-surface-2">
        <Cover
          article={article}
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="transition-transform duration-700 group-hover:scale-[1.05]"
        />
      </Link>
      <div className="mt-4">
        <span
          className="text-[11px] font-bold uppercase tracking-wider"
          style={{ color: article.category.color }}
        >
          {article.category.name}
        </span>
        <h3 className="mt-1.5 font-display text-lg font-bold leading-snug tracking-tight">
          <Link href={`/article/${article.slug}`} className="transition-colors hover:text-accent">
            {article.title}
          </Link>
        </h3>
        {article.excerpt && (
          <p className="mt-2 line-clamp-2 text-sm text-muted">{truncate(article.excerpt, 120)}</p>
        )}
        <MetaLine author={article.author} date={article.publishedAt} readingTime={article.readingTime} className="mt-3" />
      </div>
    </article>
  );
}

/** Compact horizontal card for secondary stories / latest feed rows. */
export function CompactCard({
  article,
  number,
  className,
}: {
  article: ArticleCardType;
  number?: number;
  className?: string;
}) {
  return (
    <article className={cn("group flex gap-4", className)}>
      {typeof number === "number" && (
        <span className="font-heavy w-8 shrink-0 pt-1 text-2xl leading-none text-accent">
          {String(number).padStart(2, "0")}
        </span>
      )}
      <Link
        href={`/article/${article.slug}`}
        className="relative block h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:h-24 sm:w-32"
      >
        <Cover article={article} sizes="128px" className="transition-transform duration-500 group-hover:scale-105" />
      </Link>
      <div className="min-w-0">
        <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: article.category.color }}>
          {article.category.name}
        </span>
        <h3 className="mt-1 line-clamp-2 font-display text-[15px] font-bold leading-snug">
          <Link href={`/article/${article.slug}`} className="transition-colors hover:text-accent">
            {article.title}
          </Link>
        </h3>
        <MetaLine author={article.author} date={article.publishedAt} className="mt-1.5" showAuthor={false} />
      </div>
    </article>
  );
}

/** Simple text list row used in sidebars. */
export function ListRow({ article, index }: { article: ArticleCardType; index: number }) {
  return (
    <article className="group flex items-baseline gap-4 border-b border-line py-4 last:border-0">
      <span className="font-heavy text-xl leading-none text-accent/70 transition-colors group-hover:text-accent">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div>
        <h4 className="font-display text-[15px] font-bold leading-snug">
          <Link href={`/article/${article.slug}`} className="transition-colors hover:text-accent">
            {article.title}
          </Link>
        </h4>
        <p className="mt-1 text-xs text-muted">
          {article.category.name} · {formatDate(article.publishedAt)}
        </p>
      </div>
    </article>
  );
}

/** Standard grid card for category pages & search results. */
export function GridCard({ article, priority }: { article: ArticleCardType; priority?: boolean }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-shadow hover:shadow-lg">
      <Link href={`/article/${article.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-surface-2">
        <Cover
          article={article}
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="transition-transform duration-700 group-hover:scale-[1.04]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: article.category.color }}>
          {article.category.name}
        </span>
        <h3 className="mt-1.5 font-display text-lg font-bold leading-snug tracking-tight">
          <Link href={`/article/${article.slug}`} className="transition-colors hover:text-accent">
            {article.title}
          </Link>
        </h3>
        {article.excerpt && <p className="mt-2 line-clamp-3 text-sm text-muted">{truncate(article.excerpt, 150)}</p>}
        <div className="mt-auto pt-4">
          <MetaLine author={article.author} date={article.publishedAt} readingTime={article.readingTime} />
        </div>
      </div>
    </article>
  );
}

export function excerptForCard(article: { excerpt?: string | null; content: string }): string {
  if (article.excerpt) return article.excerpt;
  const plain = htmlToPlainText(article.content);
  return truncate(plain, 160);
}

export function wordCountForCard(article: { content: string }): number {
  return countWords(htmlToPlainText(article.content));
}
