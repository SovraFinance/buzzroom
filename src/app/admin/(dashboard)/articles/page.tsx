import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { ArticlesTable, type ArticleRow } from "@/components/admin/articles-table";
import { SectionTitle, Button } from "@/components/admin/ui";
import { Plus } from "lucide-react";
import { ARTICLE_STATUSES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PER_PAGE = 20;

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string; mine?: string; denied?: string }>;
}) {
  const user = await requirePermission("dashboard:view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const canSeeAll = hasPermission(user.role, "articles:view:all");
  const mineOnly = sp.mine === "1" || !canSeeAll;

  const where = {
    deletedAt: null,
    ...(mineOnly ? { createdById: user.id } : {}),
    ...(sp.status && ARTICLE_STATUSES.includes(sp.status as never) ? { status: sp.status as never } : {}),
    ...(sp.q
      ? {
          OR: [
            { title: { contains: sp.q, mode: "insensitive" as const } },
            { excerpt: { contains: sp.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      include: { category: true, author: true },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.article.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const rows: ArticleRow[] = articles.map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    status: a.status,
    category: { name: a.category.name, color: a.category.color },
    authorName: a.author.name,
    isMine: a.createdById === user.id,
    coverMediaId: a.coverMediaId,
    viewCount: a.viewCount,
    publishedAt: a.publishedAt?.toISOString() ?? null,
    scheduledAt: a.scheduledAt?.toISOString() ?? null,
    updatedAt: a.updatedAt.toISOString(),
    reviewNote: a.reviewNote,
  }));

  const statusTab = (label: string, key?: string) => {
    const active = key ? sp.status === key : !sp.status;
    const params = new URLSearchParams();
    if (key) params.set("status", key);
    if (mineOnly && canSeeAll) params.set("mine", "1");
    if (sp.q) params.set("q", sp.q);
    return (
      <Link
        key={label}
        href={`/admin/articles${params.toString() ? `?${params}` : ""}`}
        className={cn(
          "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
          active ? "bg-night text-white dark:bg-white dark:text-night" : "text-muted hover:bg-surface-2",
        )}
      >
        {label}
      </Link>
    );
  };

  return (
    <>
      <SectionTitle
        title="Articles"
        subtitle={`${total} article(s)${mineOnly ? " — created by you" : ""}`}
        action={
          hasPermission(user.role, "articles:create") ? (
            <Link href="/admin/articles/new">
              <Button className="h-10"><Plus className="h-4 w-4" /> New article</Button>
            </Link>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {statusTab("All")}
        {ARTICLE_STATUSES.map((s) => statusTab(s.replace("_", " ").toLowerCase(), s))}
        {canSeeAll && (
          <Link
            href={`/admin/articles${sp.mine === "1" ? (sp.status ? `?status=${sp.status}` : "") : `${sp.status ? `?status=${sp.status}&` : "?"}mine=1`}`}
            className={cn(
              "ml-auto rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
              mineOnly ? "bg-accent text-white" : "text-muted hover:bg-surface-2",
            )}
          >
            {mineOnly ? "Showing only mine" : "Only mine"}
          </Link>
        )}
      </div>

      <form action="/admin/articles" className="mb-4 flex max-w-md gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input
          name="q"
          defaultValue={sp.q}
          placeholder="Search by title or excerpt…"
          className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-accent"
        />
        <button type="submit" className="h-10 rounded-lg bg-night px-4 text-sm font-semibold text-white dark:bg-white dark:text-night">
          Search
        </button>
      </form>

      <ArticlesTable rows={rows} permissions={{
        canEditAny: hasPermission(user.role, "articles:edit:any"),
        canSubmit: hasPermission(user.role, "articles:submit"),
        canReview: hasPermission(user.role, "articles:review"),
        canPublish: hasPermission(user.role, "articles:publish"),
        canArchive: hasPermission(user.role, "articles:archive"),
        canUnpublish: hasPermission(user.role, "articles:unpublish"),
        canDelete: hasPermission(user.role, "articles:delete"),
      }} />

      {totalPages > 1 && (
        <nav className="mt-6 flex justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: totalPages }).map((_, i) => {
            const p = i + 1;
            const params = new URLSearchParams();
            if (sp.status) params.set("status", sp.status);
            if (sp.q) params.set("q", sp.q);
            if (mineOnly) params.set("mine", "1");
            params.set("page", String(p));
            return (
              <Link
                key={p}
                href={`/admin/articles?${params}`}
                className={cn(
                  "grid h-9 w-9 place-items-center rounded-lg font-display text-sm font-bold",
                  p === page ? "bg-accent text-white" : "border border-line hover:border-accent",
                )}
              >
                {p}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
