import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getTagBySlug, listPublishedArticles } from "@/lib/queries";
import { GridCard } from "@/components/public/article-card";

export const revalidate = 60;

// ISR: tag pages prerender at build; unknown tags render on demand and cache
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const rows = await prisma.tag.findMany({ select: { slug: true } });
  return rows.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) return { title: "Tag not found" };
  return {
    title: `#${tag.name}`,
    description: tag.description ?? `Stories tagged #${tag.name} on BUZZROOM.`,
    alternates: { canonical: `/tag/${tag.slug}` },
  };
}

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) notFound();

  const { items, total } = await listPublishedArticles({ tagSlug: slug, perPage: 18 });

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-12">
        <nav className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-accent">Home</Link>
          <span className="mx-1.5 text-line">/</span>
          <span className="text-fg">#{tag.name}</span>
        </nav>
        <h1 className="font-heavy text-5xl tracking-tight text-accent sm:text-6xl">#{tag.name}</h1>
        {tag.description && <p className="mt-4 max-w-2xl font-display text-lg text-muted">{tag.description}</p>}
        <p className="mt-4 text-sm text-muted">{total} tagged {total === 1 ? "story" : "stories"}</p>
      </header>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-16 text-center">
          <h2 className="font-heavy text-2xl">No stories with this tag yet</h2>
          <p className="mt-2 text-muted">Check back soon.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <GridCard key={a.id} article={a} />
          ))}
        </div>
      )}
    </div>
  );
}
