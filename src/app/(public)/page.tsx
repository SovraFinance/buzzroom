import Link from "next/link";
import { ArrowRight, Flame, Newspaper } from "lucide-react";
import {
  getHeroArticles,
  getBreakingArticles,
  getTrendingTickerItems,
  getCategoriesForHomepage,
  listPublishedArticles,
  getPopularArticles,
} from "@/lib/queries";
import { getSiteSettings } from "@/lib/settings";
import { FeatureCard, TallCard, CompactCard, GridCard, ListRow } from "@/components/public/article-card";
import { SectionHeading } from "@/components/public/section-heading";
import { TrendingTicker } from "@/components/public/trending-ticker";
import { NewsletterForm } from "@/components/public/newsletter-form";
import { siteUrl } from "@/lib/utils";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, heroData, breaking, ticker, categorySections, latest, popular] = await Promise.all([
    getSiteSettings(),
    getHeroArticles(),
    getBreakingArticles(3),
    getTrendingTickerItems(),
    getCategoriesForHomepage(),
    listPublishedArticles({ perPage: 9, excludeIds: [] }),
    getPopularArticles(5),
  ]);

  const heroIds = [heroData.hero?.id, ...heroData.secondary.map((a) => a.id)].filter(
    (x): x is string => Boolean(x),
  );
  const featured = await listPublishedArticles({ perPage: 6, excludeIds: heroIds });
  const latestFiltered = latest.items.filter((a) => !heroIds.includes(a.id)).slice(0, 6);
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    name: settings.siteName,
    url: settings.siteUrl || siteUrl("/"),
    slogan: settings.tagline,
    description: settings.description,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />

      {/* Brand marquee strip */}
      <div className="overflow-hidden border-b border-line bg-acid py-3 text-night dark:bg-acid dark:text-night">
        <div className="ticker-fade overflow-hidden">
          <div className="marquee-track flex w-max items-center gap-8 font-heavy text-lg uppercase tracking-tight sm:text-xl">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="flex shrink-0 items-center gap-8">
                Stories That Move The Internet.
                <span aria-hidden className="text-accent">✦</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Breaking strip */}
      {breaking.length > 0 && (
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-widest text-white">
              <Newspaper className="h-3.5 w-3.5" /> Breaking
            </span>
            {breaking.map((a) => (
              <Link
                key={a.id}
                href={`/article/${a.slug}`}
                className="font-display text-sm font-bold hover:text-accent"
              >
                {a.title} →
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* HERO */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6" aria-label="Featured story">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {heroData.hero ? (
              <FeatureCard article={heroData.hero} priority className="h-full min-h-[440px] sm:min-h-[560px]" />
            ) : (
              <div className="grid h-[440px] place-items-center rounded-3xl border border-line bg-surface font-heavy text-xl text-muted">
                No stories yet — publish one from the CMS.
              </div>
            )}
          </div>
          <div className="flex flex-col gap-8 lg:col-span-4">
            {heroData.secondary.slice(0, 2).map((a) => (
              <TallCard key={a.id} article={a} className="flex-1" />
            ))}
          </div>
        </div>
      </section>

      <TrendingTicker items={ticker} />

      {/* FEATURED STORIES */}
      {featured.items.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-label="Featured stories">
          <SectionHeading kicker="Editor's picks" title="Featured Stories" href="/search" />
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {featured.items[0] && <FeatureCard article={featured.items[0]} className="min-h-[380px] h-full" />}
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-5">
              {featured.items.slice(1, 3).map((a) => (
                <TallCard key={a.id} article={a} />
              ))}
            </div>
          </div>
          {featured.items.length > 3 && (
            <div className="mt-10 grid gap-x-8 gap-y-6 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-3">
              {featured.items.slice(3, 6).map((a) => (
                <CompactCard key={a.id} article={a} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* CATEGORY DISCOVERY */}
      {categorySections.map(({ category, articles }) => (
        <section key={category.id} className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-label={category.name}>
          <SectionHeading
            kicker={category.name}
            title={category.name}
            href={`/category/${category.slug}`}
            accent={category.color}
          />
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              {articles[0] && <TallCard article={articles[0]} priority={false} />}
            </div>
            <div className="divide-y divide-line lg:col-span-7">
              {articles.slice(1, 5).map((a) => (
                <div key={a.id} className="py-5 first:pt-0 last:pb-0">
                  <CompactCard article={a} />
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* LATEST + POPULAR */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-label="Latest stories">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <SectionHeading kicker="Fresh off the press" title="Latest Stories" href="/search" />
            <div className="grid gap-6 sm:grid-cols-2">
              {latestFiltered.map((a) => (
                <GridCard key={a.id} article={a} />
              ))}
            </div>
          </div>
          <aside className="lg:col-span-4">
            <div className="sticky top-24">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-muted">
                <Flame className="h-4 w-4 text-accent" /> Popular this week
              </div>
              <h2 className="mb-4 font-heavy text-2xl tracking-tight">The buzziest reads</h2>
              <div className="rounded-2xl border border-line bg-surface p-5">
                {popular.map((a, i) => (
                  <ListRow key={a.id} article={a} index={i} />
                ))}
              </div>
              <Link
                href="/search"
                className="mt-4 inline-flex items-center gap-1.5 font-display text-sm font-bold text-accent"
              >
                Browse everything <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section id="newsletter" className="scroll-mt-24" aria-label="Newsletter">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-cobalt px-6 py-16 text-white sm:px-12">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rotate-12 rounded-3xl bg-acid/90"
            />
            <div aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-accent/80 blur-2xl" />
            <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-white/70">
                  The BUZZROOM newsletter
                </p>
                <h2 className="mt-3 font-heavy text-4xl leading-[1.02] tracking-tight sm:text-5xl">
                  The internet&apos;s loudest stories, weekly.
                </h2>
                <p className="mt-4 max-w-md text-white/80">
                  Culture, tech and business — decoded for people who live online. One email every Friday.
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-6 backdrop-blur">
                <NewsletterForm />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
