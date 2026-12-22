import type { Metadata } from "next";
import Link from "next/link";
import { Flame, Hash, TrendingUp, Zap } from "lucide-react";
import {
  listPublishedArticles,
  getPopularTags,
  getBreakingArticles,
  getPopularArticles,
  getTrendingArticles,
} from "@/lib/queries";
import { SectionHeading } from "@/components/public/section-heading";
import { GridCard, CompactCard } from "@/components/public/article-card";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { formatDate } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Buzz Now",
  description: "Breaking stories, trending reads and the topics moving the internet right now.",
  alternates: { canonical: "/buzz-now" },
};

export default async function BuzzNowPage() {
  const [breaking, trending, popular, tags, mostViewed] = await Promise.all([
    getBreakingArticles(4),
    getTrendingArticles(8),
    getPopularArticles(5),
    getPopularTags(16),
    listPublishedArticles({ perPage: 6, orderBy: "views" }).then((r) => r.items),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-12">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-lime px-3 py-1 text-xs font-bold uppercase tracking-[0.25em] text-night">
          <Flame className="h-3.5 w-3.5" /> Live from the feed
        </p>
        <h1 className="font-heavy text-5xl tracking-tight sm:text-6xl">
          Buzz <span className="text-purple">Now</span>
        </h1>
        <p className="mt-4 max-w-2xl font-display text-lg text-muted">
          What the internet is arguing about, sharing and listening to this hour.
        </p>
      </header>

      {/* Breaking strip */}
      {breaking.length > 0 && (
        <section className="mb-14" aria-label="Breaking">
          <div className="rounded-3xl bg-tangerine p-1.5">
            <div className="rounded-[1.35rem] bg-surface p-6">
              <p className="mb-4 flex items-center gap-2 font-heavy text-lg text-tangerine">
                <Zap className="h-5 w-5" /> Breaking now
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {breaking.map((a) => (
                  <Link
                    key={a.id}
                    href={`/article/${a.slug}`}
                    className="group rounded-2xl border border-line p-4 transition-all hover:-translate-y-0.5 hover:border-tangerine"
                  >
                    <p className="font-display font-bold leading-snug group-hover:text-tangerine">{a.title}</p>
                    <p className="mt-1 text-xs text-muted">
                      {a.category.name} · {formatDate(a.publishedAt)}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Trending grid */}
      <section className="mb-16" aria-label="Trending stories">
        <SectionHeading kicker="Most shared" title="Trending stories" accent="#7657FF" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trending.slice(0, 6).map((a, i) => (
            <ScrollReveal key={a.id} delay={i * 0.05}>
              <GridCard article={a} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Most viewed */}
        <section className="col-span-1 lg:col-span-7" aria-label="Most read">
          <SectionHeading kicker="By the numbers" title="Most read today" accent="#FF713D" />
          <div className="rounded-3xl border border-line bg-surface p-5">
            {mostViewed.map((a, i) => (
              <Link key={a.id} href={`/article/${a.slug}`} className="group flex items-baseline gap-4 border-b border-line py-4 last:border-0">
                <span className="font-heavy text-xl leading-none text-tangerine/70">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h4 className="font-display text-[15px] font-bold leading-snug group-hover:text-tangerine">{a.title}</h4>
                  <p className="mt-1 text-xs text-muted">
                    {a.category.name} · {a.viewCount.toLocaleString()} reads
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-10">
            <SectionHeading kicker="This week" title="Popular with the room" accent="#FF65B7" />
            <div className="space-y-4">
              {popular.map((a) => (
                <CompactCard key={a.id} article={a} />
              ))}
            </div>
          </div>
        </section>

        {/* Topics */}
        <aside className="col-span-1 lg:col-span-5">
          <div className="sticky top-24 space-y-8">
            <div className="rounded-3xl bg-purple p-6 text-white">
              <p className="mb-4 flex items-center gap-2 font-heavy text-lg">
                <Hash className="h-5 w-5" /> Trending topics
              </p>
              <div className="flex flex-wrap gap-2">
                {tags.map(({ tag, count }) => (
                  <Link
                    key={tag.id}
                    href={`/tag/${tag.slug}`}
                    className="rounded-full bg-white/15 px-3.5 py-1.5 font-display text-sm font-bold transition-all hover:-translate-y-0.5 hover:bg-lime hover:text-night"
                  >
                    #{tag.name} <span className="text-white/60">{count}</span>
                  </Link>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-line bg-surface p-6">
              <p className="mb-4 flex items-center gap-2 font-heavy text-lg">
                <TrendingUp className="h-5 w-5 text-cobalt" /> Trend meter
              </p>
              <div className="space-y-3">
                {trending.slice(0, 5).map((a) => {
                  const max = trending[0]?.viewCount || 1;
                  return (
                    <Link key={a.id} href={`/article/${a.slug}`} className="group block">
                      <p className="truncate text-sm font-semibold group-hover:text-cobalt">{a.title}</p>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                        <div className="h-full rounded-full bg-cobalt" style={{ width: `${Math.max(6, (a.viewCount / max) * 100)}%` }} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
