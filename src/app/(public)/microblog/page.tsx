import type { Metadata } from "next";
import { listMicroblogs } from "@/lib/queries";
import { SectionHeading } from "@/components/public/section-heading";
import { MicroblogCarousel } from "@/components/public/microblog-carousel";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { formatRelative } from "@/lib/utils";
import type { MicroblogItem } from "@/components/public/microblog-carousel";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Quick Reads",
  description: "BUZZROOM microblogs: swipeable stories in a few taps — memes, music, moments.",
  alternates: { canonical: "/microblog" },
};

export default async function MicroblogIndexPage() {
  const items = await listMicroblogs(20);
  const microblogItems: MicroblogItem[] = items.map((m) => ({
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
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-12">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-lime px-3 py-1 text-xs font-bold uppercase tracking-[0.25em] text-night">
          Microblogs
        </p>
        <h1 className="font-heavy text-5xl tracking-tight sm:text-6xl">
          Quick <span className="text-purple">Reads</span>
        </h1>
        <p className="mt-4 max-w-2xl font-display text-lg text-muted">
          Swipe-sized stories: memes, moments and lists you can finish before your coffee cools.
        </p>
      </header>

      <ScrollReveal>
        <MicroblogCarousel items={microblogItems} />
      </ScrollReveal>

      {/* Detail-style list */}
      <section className="mt-16" aria-label="All quick reads">
        <SectionHeading kicker="Archive" title="Latest Quick Reads" accent="#FF65B7" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((m, i) => (
            <ScrollReveal key={m.id} delay={i * 0.04}>
              <a href={`/microblog/${m.slug}`} className="group block rounded-3xl border border-line bg-surface p-5 transition-all hover:-translate-y-1 hover:border-pink">
                <span className="rounded-full bg-pink/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-pink">
                  {m.slides.length} slides
                </span>
                <h2 className="mt-3 font-display text-lg font-bold leading-snug group-hover:text-pink">{m.title}</h2>
                {m.description && <p className="mt-2 line-clamp-2 text-sm text-muted">{m.description}</p>}
                <p className="mt-3 text-xs text-muted">
                  {m.author?.name ?? "BUZZROOM"} · {m.category?.name ?? "Culture"}
                </p>
              </a>
            </ScrollReveal>
          ))}
        </div>
      </section>
    </div>
  );
}
