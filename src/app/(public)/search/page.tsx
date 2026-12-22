import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { searchArticles, getPublicCategories, getPopularTags } from "@/lib/queries";
import { GridCard } from "@/components/public/article-card";

export const metadata: Metadata = {
  title: "Search",
  description: "Search BUZZROOM stories, topics and authors.",
  robots: { index: false },
};

const PER_PAGE = 9;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; tag?: string; author?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const [{ items, total, query }, categories, tags] = await Promise.all([
    searchArticles({ q: sp.q, category: sp.category, tag: sp.tag, author: sp.author, page, perPage: PER_PAGE }),
    getPublicCategories(),
    getPopularTags(14),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  const buildHref = (overrides: Record<string, string | undefined>) => {
    const merged = { ...sp, ...overrides };
    const usp = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) if (v) usp.set(k, v);
    return `/search?${usp.toString()}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-10">
        <h1 className="font-heavy text-5xl tracking-tight sm:text-6xl">Search</h1>
        <form action="/search" className="mt-8 flex max-w-2xl gap-2">
          <input
            name="q"
            defaultValue={query}
            placeholder="Search stories, topics, authors…"
            className="h-13 min-w-0 flex-1 rounded-full border border-line bg-surface px-6 py-3 text-base outline-none transition-colors focus:border-accent"
          />
          <button type="submit" className="rounded-full bg-accent px-6 py-3 font-display font-bold text-white">
            Search
          </button>
        </form>

        {/* Filters */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Link
            href={buildHref({ category: undefined, tag: undefined, author: undefined, page: undefined })}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
              !sp.category && !sp.tag && !sp.author ? "border-accent bg-accent text-white" : "border-line hover:border-accent hover:text-accent"
            }`}
          >
            All
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={buildHref({ category: c.slug, tag: undefined, author: undefined, page: undefined })}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                sp.category === c.slug ? "text-white" : "border-line hover:border-accent hover:text-accent"
              }`}
              style={sp.category === c.slug ? { backgroundColor: c.color, borderColor: c.color } : undefined}
            >
              {c.name}
            </Link>
          ))}
        </div>
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {tags.map(({ tag }) => (
              <Link
                key={tag.id}
                href={buildHref({ tag: tag.slug, category: undefined, page: undefined })}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  sp.tag === tag.slug ? "bg-cobalt text-white" : "bg-surface-2 hover:text-accent"
                }`}
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}
      </header>

      <p className="mb-8 text-sm text-muted" role="status">
        {total === 0
          ? "No results"
          : `${total} ${total === 1 ? "result" : "results"}${query ? ` for “${query}”` : ""}`}
      </p>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-16 text-center">
          <SearchX className="mx-auto h-12 w-12 text-muted" />
          <h2 className="mt-4 font-heavy text-2xl">Nothing found</h2>
          <p className="mt-2 max-w-md mx-auto text-muted">
            Try different keywords, remove filters, or browse a section above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <GridCard key={a.id} article={a} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: totalPages }).map((_, i) => {
            const p = i + 1;
            const active = p === page;
            return (
              <Link
                key={p}
                href={buildHref({ page: String(p) })}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "grid h-10 w-10 place-items-center rounded-xl bg-accent font-display font-bold text-white"
                    : "grid h-10 w-10 place-items-center rounded-xl border border-line font-display font-bold hover:border-accent hover:text-accent"
                }
              >
                {p}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
