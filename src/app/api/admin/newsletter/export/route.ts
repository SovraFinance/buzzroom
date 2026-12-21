import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiPermission } from "@/lib/http";
import { logAudit, AUDIT_ACTIONS } from "@/lib/audit";

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "newsletter:manage");
  if ("error" in auth) return auth.error;

  const subscribers = await prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "asc" } });
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [
    ["email", "name", "status", "source", "created_at", "unsubscribed_at"].join(","),
    ...subscribers.map((s) =>
      [esc(s.email), esc(s.name ?? ""), esc(s.status), esc(s.source), s.createdAt.toISOString(), s.unsubscribedAt?.toISOString() ?? ""].join(","),
    ),
  ];

  await logAudit({ userId: auth.user.id, action: AUDIT_ACTIONS.NEWSLETTER_EXPORT, entityType: "NewsletterSubscriber", metadata: { count: subscribers.length } });

  return new NextResponse(rows.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="buzzroom-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
