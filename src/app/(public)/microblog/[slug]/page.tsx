import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getMicroblogBySlug, listMicroblogs } from "@/lib/queries";
import { SlideViewer } from "@/components/public/slide-viewer";
import { ShareButtons } from "@/components/public/share-buttons";
import { CategoryBadge } from "@/components/public/article-card";
import { formatDate, absoluteUrl } from "@/lib/utils";

export const revalidate = 60;

// ISR: published quick reads prerender at build; new ones render on demand and cache
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const rows = await prisma.microblog.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null },
    select: { slug: true },
  });
  return rows.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const mb = await getMicroblogBySlug(slug);
  if (!mb) return { title: "Microblog not found" };
  return {
    title: mb.seoTitle ?? mb.title,
    description: mb.seoDescription ?? mb.description ?? undefined,
    alternates: { canonical: `/microblog/${mb.slug}` },
    openGraph: { title: mb.title, description: mb.description ?? undefined, type: "article" },
    twitter: { card: "summary_large_image", title: mb.title },
  };
}

export default async function MicroblogPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const mb = await getMicroblogBySlug(slug);
  if (!mb) notFound();

  const related = (await listMicroblogs(4)).filter((m) => m.id !== mb.id).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: mb.title,
    description: mb.description ?? undefined,
    author: mb.author ? { "@type": "Person", name: mb.author.name } : undefined,
    datePublished: mb.publishedAt?.toISOString(),
    mainEntityOfPage: absoluteUrl(`/microblog/${mb.slug}`),
  };

  return (
    <article className="pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
        <nav className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-purple">Home</Link>
          <span className="mx-1.5 text-line">/</span>
          <Link href="/microblog" className="hover:text-purple">Quick Reads</Link>
          <span className="mx-1.5 text-line">/</span>
          <span className="inline-block max-w-[55%] truncate align-middle text-fg">{mb.title}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-full bg-lime px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-night">
            Quick read · {mb.slides.length} slides
          </span>
          {mb.category && <CategoryBadge name={mb.category.name} slug={mb.category.slug} color={mb.category.color} />}
        </div>

        <h1 className="mt-6 font-heavy text-4xl leading-[1.03] tracking-tight sm:text-5xl">{mb.title}</h1>
        {mb.description && <p className="mt-4 font-display text-xl text-muted">{mb.description}</p>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
          <p className="text-sm text-muted">
            {mb.author && (
              <>
                <Link href={`/author/${mb.author.slug}`} className="font-bold text-fg hover:text-purple">
                  {mb.author.name}
                </Link>{" "}
                ·{" "}
              </>
            )}
            {formatDate(mb.publishedAt)}
          </p>
          <ShareButtons title={mb.title} path={`/microblog/${mb.slug}`} />
        </div>
      </header>

      <section className="mx-auto mt-10 px-4 sm:px-6" aria-label="Slides">
        <SlideViewer
          slides={mb.slides.map((s) => ({
            id: s.id,
            title: s.title,
            body: s.body,
            mediaId: s.mediaId,
          }))}
        />
      </section>

      {/* More quick reads */}
      {related.length > 0 && (
        <section className="mx-auto mt-16 max-w-4xl px-4 sm:px-6" aria-label="More quick reads">
          <h2 className="mb-6 font-heavy text-2xl tracking-tight">More Quick Reads</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((m) => (
              <Link key={m.id} href={`/microblog/${m.slug}`} className="group rounded-2xl border border-line bg-surface p-5 transition-all hover:-translate-y-1 hover:border-purple">
                <span className="rounded-full bg-purple/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-purple">
                  {m.slides.length} slides
                </span>
                <h3 className="mt-3 font-display font-bold leading-snug group-hover:text-purple">{m.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
