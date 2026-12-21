import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStorage } from "@/lib/storage";
import { createHash } from "crypto";

/**
 * Serves media assets from the storage adapter.
 * Public read access by design (published site needs these files); admin
 * management of the library is protected separately under /api/admin/*.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = await prisma.mediaAsset.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, mimeType: true, storageKey: true, originalName: true },
  });
  if (!asset) return new NextResponse("Not found", { status: 404 });

  const buffer = await getStorage().get(asset.storageKey);
  if (!buffer) return new NextResponse("Not found", { status: 404 });

  const etag = `"${createHash("sha1").update(buffer).digest("hex").slice(0, 24)}"`;
  if (request.headers.get("if-none-match") === etag) {
    return new NextResponse(null, { status: 304, headers: { ETag: etag } });
  }

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": asset.mimeType,
      "Content-Length": String(buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: etag,
      "Content-Disposition": `inline; filename="${asset.originalName.replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
