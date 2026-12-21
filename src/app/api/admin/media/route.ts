import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiPermission } from "@/lib/http";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "dashboard:view");
  if ("error" in auth) return auth.error;

  const sp = request.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const kind = sp.get("kind");
  const folderId = sp.get("folderId");
  const limit = Math.min(60, Math.max(1, Number(sp.get("limit") ?? 30)));
  const cursor = sp.get("cursor");

  const where: Prisma.MediaAssetWhereInput = { deletedAt: null };
  if (q) where.OR = [{ originalName: { contains: q, mode: "insensitive" } }, { alt: { contains: q, mode: "insensitive" } }];
  if (kind === "IMAGE" || kind === "VIDEO") where.kind = kind;
  if (folderId === "none") where.folderId = null;
  else if (folderId) where.folderId = folderId;

  const assets = await prisma.mediaAsset.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      kind: true,
      mimeType: true,
      size: true,
      width: true,
      height: true,
      originalName: true,
      alt: true,
      caption: true,
      folderId: true,
      createdAt: true,
    },
  });

  const hasMore = assets.length > limit;
  const page = hasMore ? assets.slice(0, limit) : assets;

  return NextResponse.json({
    items: page.map((a) => ({ ...a, url: `/api/media/${a.id}` })),
    nextCursor: hasMore ? page[page.length - 1]?.id ?? null : null,
  });
}
