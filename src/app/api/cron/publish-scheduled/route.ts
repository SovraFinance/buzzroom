import { NextRequest, NextResponse } from "next/server";
import { publishDueScheduledArticles } from "@/lib/scheduler";

/**
 * Cron endpoint for hosting platforms (Vercel Cron, GitHub Actions, etc.):
 *   GET /api/cron/publish-scheduled
 *   Authorization: Bearer <CRON_SECRET>
 *
 * On single-node deployments the in-process scheduler (instrumentation.ts)
 * already handles this; this endpoint exists for platform-native cron.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? request.nextUrl.searchParams.get("secret");
  if (!secret || provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await publishDueScheduledArticles();
  return NextResponse.json({ ok: true, ...result, ranAt: new Date().toISOString() });
}
