import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { enforceRateLimit } from "@/lib/http";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const limited = enforceRateLimit(request, "view", 60, 60_000);
  if (limited) return limited;
  const { id } = await params;

  try {
    await prisma.article.update({
      where: { id, status: "PUBLISHED", deletedAt: null },
      data: { viewCount: { increment: 1 } },
    });
  } catch {
    // unknown id — ignore silently
  }
  return NextResponse.json({ ok: true });
}
