import { NextRequest, NextResponse } from "next/server";
import { listPublishedArticles } from "@/lib/queries";
import { enforceRateLimit } from "@/lib/http";
import { formatRelative } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const limited = enforceRateLimit(request, "feed", 60, 60_000);
  if (limited) return limited;

  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? 1) || 1);
  const perPage = Math.min(12, Math.max(3, Number(request.nextUrl.searchParams.get("perPage") ?? 9) || 9));

  const { items, total } = await listPublishedArticles({ page, perPage });

  return NextResponse.json(
    {
      items: items.map((a) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        excerpt: a.excerpt,
        category: { name: a.category.name, color: a.category.color },
        author: { name: a.author.name, slug: a.author.slug },
        coverMediaId: a.coverMediaId,
        publishedLabel: formatRelative(a.publishedAt ?? a.createdAt),
        readingTime: a.readingTime,
      })),
      hasMore: page * perPage < total,
    },
    { headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=300" } },
  );
}
