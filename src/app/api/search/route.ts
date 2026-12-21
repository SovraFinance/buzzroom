import { NextRequest, NextResponse } from "next/server";
import { searchSuggestions } from "@/lib/queries";
import { enforceRateLimit } from "@/lib/http";

export async function GET(request: NextRequest) {
  const limited = enforceRateLimit(request, "search", 30, 60_000);
  if (limited) return limited;

  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const limit = Math.min(10, Math.max(1, Number(request.nextUrl.searchParams.get("limit") ?? 6)));
  if (q.length < 2) return NextResponse.json({ items: [] });

  const items = await searchSuggestions(q, limit);
  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "private, max-age=15" } },
  );
}
