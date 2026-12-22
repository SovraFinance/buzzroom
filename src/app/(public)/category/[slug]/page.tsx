import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getCategoryBySlug, listPublishedArticles } from "@/lib/queries";
import { getCategorySlideshow } from "@/lib/slideshows";
import { FeatureCard, GridCard, CompactCard } from "@/components/public/article-card";
import { EditorialSlideshow } from "@/components/public/editorial-slideshow";
import { SectionHeading } from "@/components/public/section-heading";
import { NewsletterForm } from "@/components/public/newsletter-form";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.seoTitle ?? `${category.name} stories`,
    description: category.seoDescription ?? category.description ?? undefined,
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: { title: `${category.name} · BUZZROOM`, description: category.description ?? undefined },
  };
}

const PER_PAGE = 9;

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam ?? 1) || 1);

  const category = await getCategoryBySlug(slug);
  if (!category || !category.isActive) notFound();

  // The category's own editorial slideshow (independent from every other category).
  const slideshow = await getCategorySlideshow(category.id);
  const slideArticleIds = slideshow?.slides.map((s) => s.articleId) ?? [];
  const showSlideshow = page === 1 && !!slideshow && slideshow.slides.length > 0;

  const { items, total } = await listPublishedArticles({
    categorySlug: slug,
    page,
    perPage: PER_PAGE,
    // a story shown in the slideshow shouldn't repeat in the grid below it
    excludeIds: slideArticleIds.length > 0 ? slideArticleIds : undefined,
  });
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  const [lead, ...rest] = items;
  // when the slideshow fills the featured slot, every listed story flows into the grid
  const gridItems = showSlideshow ? items : rest.slice(0, 6);
  const railItems = rest.slice(6);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      {/* Category header */}
      <header className="mb-12">
        <nav className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-accent">Home</Link> <span className="mx-1.5 text-line">/</span>
          <span className="text-fg">{category.name}</span>
        </nav>
        <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-muted">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color }} />
          Section
        </p>
        <h1
          className="font-heavy text-[clamp(1.9rem,8vw,3.75rem)] tracking-tight"
          style={{ color: category.color }}
        >
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-4 max-w-2xl font-display text-lg text-muted">{category.description}</p>
        )}
        <p className="mt-4 text-sm text-muted">
          {total} {total === 1 ? "story" : "stories"} · Page {page} of {totalPages}
        </p>
      </header>

      {items.length === 0 && !showSlideshow ? (
        <div className="rounded-3xl border border-line bg-surface p-16 text-center">
          <h2 className="font-heavy text-2xl">Nothing here yet</h2>
          <p className="mt-2 text-muted">This section is waiting for its first story.</p>
        </div>
      ) : (
        <>
          {/* Featured story of the category — CMS slideshow when configured, editorial lead otherwise */}
          {page === 1 && (showSlideshow && slideshow ? (
            <section className="mb-14" aria-label={`${category.name} featured stories`}>
              <EditorialSlideshow data={slideshow} className="min-h-[420px]" />
            </section>
          ) : (
            lead && (
              <section className="mb-14" aria-label={`${category.name} featured`}>
                <FeatureCard article={lead} priority className="min-h-[420px]" />
              </section>
            )
          ))}

          {/* Article grid */}
          {gridItems.length > 0 && (
            <section className="mb-14" aria-label={`${category.name} articles`}>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {gridItems.map((a) => (
                  <GridCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}

          {/* Rail */}
          {railItems.length > 0 && (
            <section className="mb-14 rounded-3xl border border-line bg-surface p-6" aria-label="More from this section">
              <SectionHeading kicker="More" title="Latest in this section" className="mb-6" accent={category.color} />
              <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                {railItems.map((a) => (
                  <CompactCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1;
                const active = p === page;
                return (
                  <Link
                    key={p}
                    href={`/category/${category.slug}?page=${p}`}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "grid h-10 w-10 place-items-center rounded-xl font-display font-bold text-white"
                        : "grid h-10 w-10 place-items-center rounded-xl border border-line font-display font-bold hover:border-accent hover:text-accent"
                    }
                    style={active ? { backgroundColor: category.color } : undefined}
                  >
                    {p}
                  </Link>
                );
              })}
            </nav>
          )}
        </>
      )}

      {/* Newsletter mini */}
      <section className="mt-16 rounded-3xl bg-night px-6 py-10 text-night-text sm:px-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-heavy text-3xl tracking-tight">Never miss a beat</h2>
            <p className="mt-2 text-night-text/70">Get the best of {category.name} in your inbox every week.</p>
          </div>
          <NewsletterForm compact />
        </div>
      </section>
    </div>
  );
}
