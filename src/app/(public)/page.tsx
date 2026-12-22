import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Clock3, Flame, Gamepad2, MapPin, Newspaper, Play, Ticket, Trophy, Users2 } from "lucide-react";
import {
  getHeroArticles,
  getTrendingTickerItems,
  getPopularTags,
  getPopularArticles,
  listPublishedArticles,
  listMicroblogs,
  listQuizzes,
  listEvents,
  listVideos,
  ARTICLE_CARD_INCLUDE,
  publishedWhere,
} from "@/lib/queries";
import { getHomepageSlideshow } from "@/lib/slideshows";
import { prisma } from "@/lib/db";
import { getHomepageConfig } from "@/lib/settings";
import { FeatureCard, TallCard, GridCard } from "@/components/public/article-card";
import { EditorialSlideshow } from "@/components/public/editorial-slideshow";
import { SectionHeading } from "@/components/public/section-heading";
import { TrendingTicker } from "@/components/public/trending-ticker";
import { NewsletterForm } from "@/components/public/newsletter-form";
import { ScrollReveal, HeroReveal, FloatBlob } from "@/components/public/scroll-reveal";
import { CultureClub, type CultureItem } from "@/components/public/culture-club";
import { Feed, type FeedItem } from "@/components/public/feed";
import { MicroblogCarousel, type MicroblogItem } from "@/components/public/microblog-carousel";
import { SocialBuzzSection } from "@/components/public/social-section";
import { type EventCard, type VideoCard, type QuizFull, type MicroblogCard } from "@/lib/queries";
import type { SocialCardData } from "@/components/public/social-buzz";
import { EVENT_KIND_META } from "@/lib/constants";
import { formatDate, formatRelative } from "@/lib/utils";

export const revalidate = 60;

const CULTURE_TAGS = ["music", "streaming", "celebrity", "gaming", "pop-culture"];
const INTERNET_TAGS = ["web-culture", "virality", "social-media"];

export default async function HomePage() {
  const config = await getHomepageConfig();
  const [heroData, ticker, microblogs, quizzes, events, videos, socialRows, slideshow] = await Promise.all([
    getHeroArticles(config),
    getTrendingTickerItems(),
    listMicroblogs(8, config.microblogIds.length ? config.microblogIds : undefined).then((items) =>
      config.microblogIds.length ? orderByIds(items as unknown as Array<{ id: string }>, config.microblogIds) : items,
    ),
    listQuizzes(4),
    listEvents({ limit: 6, upcoming: true }),
    listVideos(8),
    prisma.socialPost.findMany({
      where: { status: "PUBLISHED", deletedAt: null },
      orderBy: [{ platform: "asc" }, { isFeatured: "desc" }, { displayOrder: "asc" }],
      take: 15,
    }),
    getHomepageSlideshow(),
  ]);

  const social = groupSocial(socialRows);

  const heroIds = [heroData.hero?.id, ...heroData.secondary.map((a) => a.id)].filter((x): x is string => Boolean(x));

  // Culture Club pool: recent articles carrying culture tags
  const culturePool = await prisma.article.findMany({
    where: { ...publishedWhere(), tags: { some: { tag: { slug: { in: CULTURE_TAGS } } } } },
    include: ARTICLE_CARD_INCLUDE,
    orderBy: { publishedAt: "desc" },
    take: 24,
  });
  const cultureItems: CultureItem[] = culturePool.map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    category: { name: a.category.name, color: a.category.color },
    coverMediaId: a.coverMediaId,
    publishedLabel: formatRelative(a.publishedAt ?? a.createdAt),
    readingTime: a.readingTime,
    tags: a.tags.map((t) => t.tag.slug),
  }));

  // Internet Things pool
  const internetThings = await prisma.article.findMany({
    where: { ...publishedWhere(), tags: { some: { tag: { slug: { in: INTERNET_TAGS } } } } },
    include: ARTICLE_CARD_INCLUDE,
    orderBy: { viewCount: "desc" },
    take: 4,
  });
  if (internetThings.length < 3) {
    const filler = await listPublishedArticles({ perPage: 8 });
    for (const f of filler.items) {
      if (internetThings.length >= 4) break;
      if (!internetThings.some((x) => x.id === f.id)) internetThings.push(f);
    }
  }

  const feedInitial = await listPublishedArticles({ perPage: config.latestLimit, excludeIds: heroIds });
  const popular = await getPopularArticles(5);

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    name: "BUZZROOM",
    url: "http://localhost:3000",
    slogan: "The Internet Has A Lot To Say.",
  };

  const feedItems: FeedItem[] = feedInitial.items.map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    excerpt: a.excerpt,
    category: { name: a.category.name, color: a.category.color },
    author: { name: a.author.name, slug: a.author.slug },
    coverMediaId: a.coverMediaId,
    publishedLabel: formatRelative(a.publishedAt ?? a.createdAt),
    readingTime: a.readingTime,
  }));

  const microblogItems: MicroblogItem[] = (microblogs as unknown as MicroblogCard[]).map((m) => ({
    id: m.id,
    title: m.title,
    slug: m.slug,
    description: m.description,
    coverMediaId: m.coverMediaId,
    authorName: m.author?.name ?? null,
    publishedLabel: m.publishedAt ? formatRelative(m.publishedAt) : null,
    slideCount: m.slides.length,
    categoryColor: m.category?.color ?? "#7657FF",
    categoryName: m.category?.name ?? null,
  }));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />

      {/* Brand marquee */}
      <div className="overflow-hidden border-b border-line bg-lime py-3 text-night">
        <div className="ticker-fade overflow-hidden">
          <div className="marquee-track flex w-max items-center gap-8 font-heavy text-lg uppercase tracking-tight sm:text-xl">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="flex shrink-0 items-center gap-8">
                The Internet Has <span className="text-purple">A Lot</span> To Say.
                <span aria-hidden>✦</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ============================== HERO ============================== */}
      <section className="relative overflow-hidden bg-night text-cream" aria-label="Featured story">
        <FloatBlob className="-left-20 top-10 h-56 w-56 rotate-12" color="#7657FF" />
        <FloatBlob className="-right-10 bottom-24 h-40 w-40 rounded-full" color="#FF65B7" delay={1.2} />
        <FloatBlob className="right-1/4 top-6 h-16 w-16 rotate-45" color="#D9FF57" delay={2} />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
          <HeroReveal>
            <p className="font-heavy text-[clamp(2.6rem,8vw,6rem)] leading-[0.95] tracking-tight">
              BUZZ<span className="text-lime">ROOM</span>
            </p>
            <p className="mt-2 max-w-xl font-display text-sm uppercase tracking-[0.25em] text-cream/60">
              The internet has a lot to say. So do we.
            </p>
          </HeroReveal>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="col-span-1 lg:col-span-8">
              <HeroReveal delay={0.15}>
                {slideshow && slideshow.slides.length > 0 ? (
                  <EditorialSlideshow data={slideshow} className="min-h-[420px] sm:min-h-[540px]" />
                ) : (
                  heroData.hero && <FeatureCard article={heroData.hero} priority className="min-h-[420px] sm:min-h-[540px]" />
                )}
              </HeroReveal>
            </div>
            <div className="flex flex-col gap-8 col-span-1 lg:col-span-4">
              {heroData.secondary.slice(0, 2).map((a, i) => (
                <HeroReveal key={a.id} delay={0.3 + i * 0.12}>
                  <TallCard article={a} />
                </HeroReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <TrendingTicker items={ticker} />

      {/* ============================ BUZZ NOW ============================ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-label="Buzz now">
        <SectionHeading kicker="Right now" title="Buzz Now" href="/buzz-now" accent="#D9FF57" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="col-span-1 lg:col-span-8">
            <ScrollReveal>
              <div className="rounded-3xl bg-tangerine p-1.5">
                <div className="rounded-[1.35rem] bg-surface p-6">
                  <p className="mb-4 flex items-center gap-2 font-heavy text-lg tracking-tight text-tangerine">
                    <Newspaper className="h-5 w-5" /> Breaking & trending
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(await listPublishedArticles({ perPage: 4, orderBy: "views" })).items.map((a, i) => (
                      <Link
                        key={a.id}
                        href={`/article/${a.slug}`}
                        className="group flex items-start gap-3 rounded-2xl border border-line p-4 transition-all hover:-translate-y-0.5 hover:border-tangerine"
                      >
                        <span className="font-heavy text-2xl leading-none text-tangerine/70">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <p className="line-clamp-2 font-display font-bold leading-snug group-hover:text-tangerine">
                            {a.title}
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            {a.category.name} · {a.viewCount.toLocaleString()} reads
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
          <div className="col-span-1 lg:col-span-4">
            <ScrollReveal delay={0.1}>
              <div className="rounded-3xl bg-purple p-6 text-white">
                <p className="mb-4 flex items-center gap-2 font-heavy text-lg tracking-tight">
                  <Flame className="h-5 w-5" /> Trending topics
                </p>
                <div className="flex flex-wrap gap-2">
                  {(await getPopularTags(10))?.map(({ tag }) => (
                    <Link
                      key={tag.id}
                      href={`/tag/${tag.slug}`}
                      className="rounded-full bg-white/15 px-3.5 py-1.5 font-display text-sm font-bold transition-all hover:-translate-y-0.5 hover:bg-lime hover:text-night"
                    >
                      #{tag.name}
                    </Link>
                  ))}
                </div>
                <Link href="/buzz-now" className="mt-6 inline-flex items-center gap-1.5 font-display text-sm font-bold text-lime">
                  Open the full buzz board <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ============================ THE FEED ============================ */}
      <section className="bg-surface-2/60 py-16" aria-label="The feed">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading kicker="Fresh off the press" title="The Feed" href="/search" accent="#4263FF" />
          <ScrollReveal>
            <Feed initial={feedItems} perPage={config.latestLimit} />
          </ScrollReveal>
        </div>
      </section>

      {/* ========================== CULTURE CLUB ========================== */}
      <section className="bg-surface-2/60 py-16" aria-label="Culture club">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            kicker="Entertainment & culture"
            title="Culture Club"
            href="/category/entertainment"
            accent="#7657FF"
          />
          <ScrollReveal>
            <CultureClub items={cultureItems} />
          </ScrollReveal>
        </div>
      </section>

      {/* ========================= INTERNET THINGS ========================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-label="Internet things">
        <SectionHeading kicker="Viral & meme economy" title="Internet Things" href="/tag/web-culture" accent="#FF65B7" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {internetThings.slice(0, 4).map((a, i) => (
            <ScrollReveal key={a.id} delay={i * 0.07}>
              <GridCard article={a as never} />
            </ScrollReveal>
          ))}
        </div>
      </section>



      {/* ========================== SOCIAL BUZZ =========================== */}
      <SocialBuzzSection data={social} />
      {/* ========================== QUICK READS =========================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-label="Quick reads">
        <SectionHeading kicker="Microblogs" title="Quick Reads" href="/microblog" accent="#D9FF57" />
        <ScrollReveal>
          <MicroblogCarousel items={microblogItems} />
        </ScrollReveal>
      </section>

      {/* ========================== PLAYGROUND ============================ */}
      <section className="bg-night py-16 text-cream" aria-label="Playground">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading kicker="Interactive" title="Playground" href="/playground" accent="#FF65B7" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {quizzes.slice(0, 3).map((quiz, i) => {
              const q = quiz as unknown as QuizFull & { _count?: { attempts: number } };
              return (
                <ScrollReveal key={q.id} delay={i * 0.08}>
                  <Link
                    href={`/quiz/${q.slug}`}
                    className="group block overflow-hidden rounded-3xl border border-white/10 bg-night-surface transition-all hover:-translate-y-1 hover:border-pink"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden">
                      {q.coverMediaId ? (
                        <Image
                          src={`/api/media/${q.coverMediaId}`}
                          alt={q.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="grid h-full place-items-center bg-purple/30 font-heavy text-3xl">?</div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-pink px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-night">
                        {q.kind === "PERSONALITY" ? "Personality" : "Trivia"}
                      </span>
                    </div>
                    <div className="p-5">
                      <h3 className="font-display text-lg font-bold leading-snug group-hover:text-pink">{q.title}</h3>
                      {q.description && <p className="mt-2 line-clamp-2 text-sm text-cream/60">{q.description}</p>}
                      <p className="mt-4 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-lime">
                        <Gamepad2 className="h-4 w-4" /> Play quiz
                        {q._count && (
                          <span className="ml-auto flex items-center gap-1 text-cream/50">
                            <Users2 className="h-3.5 w-3.5" /> {(q._count.attempts + 1240).toLocaleString()} played
                          </span>
                        )}
                      </p>
                    </div>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================== WHAT'S ON ============================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-label="What's on">
        <SectionHeading kicker="Upcoming" title="What's On" href="/events" accent="#FF713D" />
        <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 scroll-slim">
          {(events as EventCard[]).map((ev, i) => {
            const kind = EVENT_KIND_META[ev.kind] ?? EVENT_KIND_META.OTHER;
            const date = new Date(ev.startsAt);
            return (
              <ScrollReveal key={ev.id} delay={i * 0.06} className="w-[85vw] shrink-0 snap-start sm:w-[46vw] lg:w-[31%]">
                <Link
                  href={`/events/${ev.slug}`}
                  className="group block overflow-hidden rounded-3xl border border-line bg-surface transition-all hover:-translate-y-1 hover:border-tangerine"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
                    {ev.coverMediaId && (
                      <Image
                        src={`/api/media/${ev.coverMediaId}`}
                        alt={ev.title}
                        fill
                        sizes="(max-width: 640px) 85vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                    <span
                      className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white"
                      style={{ backgroundColor: kind.color }}
                    >
                      {kind.label}
                    </span>
                    <div className="absolute bottom-3 left-3 rounded-2xl bg-night/90 px-3 py-2 text-center text-cream backdrop-blur">
                      <p className="font-heavy text-xl leading-none">{date.getDate()}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-lime">
                        {date.toLocaleString("en-US", { month: "short" })}
                      </p>
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-lg font-bold leading-snug group-hover:text-tangerine">{ev.title}</h3>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0" /> {ev.venue ?? "TBA"} · {ev.location ?? "TBA"}
                    </p>
                    <p className="mt-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-purple">
                      <span className="flex items-center gap-1.5">
                        <Ticket className="h-4 w-4" /> {ev.ticketUrl ? "Tickets available" : "Details"}
                      </span>
                      <ArrowUpRight className="h-4 w-4" />
                    </p>
                  </div>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* ========================== WATCH THIS ============================ */}
      <section className="bg-surface-2/60 py-16" aria-label="Watch this">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading kicker="Video & reels" title="Watch This" href="/watch" accent="#4263FF" />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(videos as VideoCard[]).slice(0, 4).map((v, i) => (
              <ScrollReveal key={v.id} delay={i * 0.06}>
                <Link href={`/watch/${v.slug}`} className="group block">
                  <div className="relative aspect-video overflow-hidden rounded-2xl bg-night">
                    {v.thumbnailMediaId ? (
                      <Image
                        src={`/api/media/${v.thumbnailMediaId}`}
                        alt={v.title}
                        fill
                        sizes="(max-width: 640px) 100vw, 25vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full place-items-center bg-cobalt/30 font-heavy text-2xl">▶</div>
                    )}
                    <div className="absolute inset-0 grid place-items-center bg-night/30 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="grid h-14 w-14 place-items-center rounded-full bg-lime text-night">
                        <Play className="h-6 w-6 fill-night" />
                      </span>
                    </div>
                    {v.isFeatured && (
                      <span className="absolute left-3 top-3 rounded-full bg-tangerine px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                        Featured
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 line-clamp-2 font-display text-[15px] font-bold leading-snug group-hover:text-cobalt">
                    {v.title}
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    {v.category?.name ?? "Watch"} · {formatDate(v.publishedAt)}
                  </p>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ POPULAR ============================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-label="Popular this week">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="col-span-1 lg:col-span-7">
            <SectionHeading kicker="Community favorites" title="Popular This Week" accent="#FF65B7" />
            <div className="rounded-3xl border border-line bg-surface p-5">
              {popular.map((a, i) => (
                <Link key={a.id} href={`/article/${a.slug}`} className="group flex items-baseline gap-4 border-b border-line py-4 last:border-0">
                  <span className="font-heavy text-xl leading-none text-purple/70 transition-colors group-hover:text-purple">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h4 className="font-display text-[15px] font-bold leading-snug group-hover:text-purple">{a.title}</h4>
                    <p className="mt-1 text-xs text-muted">
                      {a.category.name} · {formatDate(a.publishedAt)} · {a.viewCount.toLocaleString()} reads
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
          <aside className="col-span-1 lg:col-span-5">
            <div className="rounded-3xl bg-lime p-8 text-night">
              <Trophy className="h-8 w-8" />
              <h3 className="mt-4 font-heavy text-2xl leading-tight tracking-tight">Read more. Scroll less.</h3>
              <p className="mt-3 text-sm text-night/70">
                BUZZROOM picks the five stories actually worth your attention every week — plus quizzes, Quick Reads and
                event drops before they sell out.
              </p>
              <Link href="/#newsletter" className="mt-6 inline-flex items-center gap-2 rounded-full bg-night px-6 py-3 font-display text-sm font-bold text-cream">
                <Clock3 className="h-4 w-4" /> Join the room
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* ========================== NEWSLETTER ============================ */}
      <section id="newsletter" className="scroll-mt-24 pb-4" aria-label="Newsletter">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-purple px-6 py-16 text-white sm:px-12">
            <FloatBlob className="-right-16 -top-16 h-64 w-64 rotate-12" color="#D9FF57" />
            <div aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-pink/70 blur-2xl" />
            <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-white/70">
                  The BUZZROOM newsletter
                </p>
                <h2 className="mt-3 font-heavy text-4xl leading-[1.02] tracking-tight sm:text-5xl">
                  Loud stories, <span className="text-lime">weekly.</span>
                </h2>
                <p className="mt-4 max-w-md text-white/80">
                  Culture, tech, music and the internet&apos;s weird corners — decoded for people who live online. One email
                  every Friday.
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

function orderByIds<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const map = new Map(items.map((x) => [x.id, x]));
  return ids.map((id) => map.get(id)).filter((x): x is T => Boolean(x));
}

interface SocialRowShape {
  id: string;
  platform: string;
  title: string;
  creatorName: string;
  creatorHandle: string;
  profileUrl: string;
  contentUrl: string;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  caption: string | null;
  contentType: string;
  durationLabel: string | null;
}

function groupSocial(rows: SocialRowShape[]): { youtube: SocialCardData[]; tiktok: SocialCardData[]; instagram: SocialCardData[] } {
  const map = (r: SocialRowShape): SocialCardData => ({
    id: r.id,
    platform: r.platform as SocialCardData["platform"],
    title: r.title,
    creatorName: r.creatorName,
    creatorHandle: r.creatorHandle,
    profileUrl: r.profileUrl,
    contentUrl: r.contentUrl,
    embedUrl: r.embedUrl,
    thumbnailUrl: r.thumbnailUrl,
    caption: r.caption,
    contentType: r.contentType as SocialCardData["contentType"],
    durationLabel: r.durationLabel,
  });
  return {
    youtube: rows.filter((r) => r.platform === "YOUTUBE").map(map).slice(0, 5),
    tiktok: rows.filter((r) => r.platform === "TIKTOK").map(map).slice(0, 5),
    instagram: rows.filter((r) => r.platform === "INSTAGRAM").map(map).slice(0, 5),
  };
}
