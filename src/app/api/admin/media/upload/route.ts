import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiPermission } from "@/lib/http";
import { getStorage, validateFileContent, getPixelDimensions, buildStorageKey } from "@/lib/storage";
import { ALLOWED_MIME, ALLOWED_EXTENSIONS, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { randomBytes } from "crypto";
import { logAudit, AUDIT_ACTIONS } from "@/lib/audit";

export const runtime = "nodejs";
export const maxDuration = 60;

interface UploadResult {
  ok: boolean;
  asset?: {
    id: string;
    url: string;
    originalName: string;
    mimeType: string;
    kind: "IMAGE" | "VIDEO";
    width: number | null;
    height: number | null;
    size: number;
    alt: string | null;
    caption: string | null;
  };
  error?: string;
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission(request, "media:upload");
  if ("error" in auth) return auth.error;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload payload" }, { status: 400 });
  }

  const files = formData.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) return NextResponse.json({ error: "No files provided" }, { status: 400 });
  if (files.length > 20) return NextResponse.json({ error: "Upload at most 20 files at a time" }, { status: 400 });

  const folderId = (formData.get("folderId") as string | null) || null;
  const results: UploadResult[] = [];

  for (const file of files) {
    const result = await processFile(file, folderId, auth.user.id);
    results.push(result);
  }

  const failures = results.filter((r) => !r.ok);
  revalidatePathSafe();
  return NextResponse.json({ results }, { status: failures.length === results.length ? 400 : 200 });
}

async function revalidatePathSafe() {
  try {
    const { revalidatePath } = await import("next/cache");
    revalidatePath("/admin/media");
  } catch {
    /* not in a request scope */
  }
}

async function processFile(file: File, folderId: string | null, userId: string): Promise<UploadResult> {
  // 1. extension check (cheap, before reading)
  const originalName = file.name.slice(0, 200);
  const ext = originalName.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return { ok: false, error: `Unsupported file type ".${ext}" (allowed: JPG, PNG, WebP, GIF, MP4)` };
  }

  // 2. size check
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: `${originalName} exceeds the 25 MB limit` };
  }
  if (file.size === 0) return { ok: false, error: `${originalName} is empty` };

  // 3. declared MIME check
  const mime = file.type || "";
  if (!ALLOWED_MIME.includes(mime)) {
    return { ok: false, error: `Unsupported content type "${mime || "unknown"}"` };
  }

  // 4. content checks
  const buffer = Buffer.from(await file.arrayBuffer());
  const contentCheck = validateFileContent(buffer, mime, originalName);
  if (!contentCheck.ok) return { ok: false, error: `${originalName}: ${contentCheck.reason}` };

  // 5. dimensions
  const isImage = mime.startsWith("image/");
  const dims = isImage ? getPixelDimensions(buffer) : null;

  // 6. folder validation
  if (folderId) {
    const folder = await prisma.mediaFolder.findUnique({ where: { id: folderId } });
    if (!folder) return { ok: false, error: "Target folder does not exist" };
  }

  const id = randomBytes(12).toString("hex");
  const storageKey = buildStorageKey(originalName, id);
  await getStorage().put(storageKey, buffer);

  const asset = await prisma.mediaAsset.create({
    data: {
      id,
      kind: isImage ? "IMAGE" : "VIDEO",
      mimeType: mime,
      size: buffer.length,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
      originalName,
      storageKey,
      folderId,
      uploadedById: userId,
    },
  });

  await logAudit({
    userId,
    action: AUDIT_ACTIONS.MEDIA_UPLOAD,
    entityType: "MediaAsset",
    entityId: asset.id,
    metadata: { name: originalName, size: buffer.length },
  });

  return {
    ok: true,
    asset: {
      id: asset.id,
      url: `/api/media/${asset.id}`,
      originalName: asset.originalName,
      mimeType: asset.mimeType,
      kind: asset.kind,
      width: asset.width,
      height: asset.height,
      size: asset.size,
      alt: null,
      caption: null,
    },
  };
}
