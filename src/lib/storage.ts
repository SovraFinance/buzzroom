import { promises as fs } from "fs";
import path from "path";
import { prisma } from "@/lib/db";

/**
 * Media storage abstraction.
 *
 * - "local" driver: files are persisted on disk under MEDIA_STORAGE_DIR
 *   (NOT inside the Next.js public folder and NOT a temp dir), served through
 *   /api/media/[id] so cache headers and access control stay under our control.
 * - Future drivers (S3/R2) only need to implement the same interface.
 */
export interface StorageDriver {
  name: string;
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
  resolveAbsolutePath(key: string): string;
}

class LocalDriver implements StorageDriver {
  name = "local";
  constructor(private baseDir: string) {}

  private safePath(key: string): string {
    const full = path.resolve(this.baseDir, key);
    if (!full.startsWith(path.resolve(this.baseDir))) {
      throw new Error("Invalid storage key");
    }
    return full;
  }

  async put(key: string, data: Buffer): Promise<void> {
    const full = this.safePath(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  }

  async get(key: string): Promise<Buffer | null> {
    try {
      const full = this.safePath(key);
      return await fs.readFile(full);
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await fs.unlink(this.safePath(key));
    } catch {
      /* already gone */
    }
  }

  resolveAbsolutePath(key: string): string {
    return this.safePath(key);
  }
}

class DatabaseDriver implements StorageDriver {
  name = "database";

  async put(key: string, data: Buffer): Promise<void> {
    await prisma.$executeRawUnsafe(
      `INSERT INTO media_blobs (storage_key, bytes) VALUES ($1, $2)
       ON CONFLICT (storage_key) DO UPDATE SET bytes = EXCLUDED.bytes`,
      key,
      data,
    );
  }

  async get(key: string): Promise<Buffer | null> {
    const rows = await prisma.$queryRawUnsafe<Array<{ bytes: Buffer }>>(
      `SELECT bytes FROM media_blobs WHERE storage_key = $1`,
      key,
    );
    if (!rows.length) return null;
    return Buffer.from(rows[0].bytes);
  }

  async delete(key: string): Promise<void> {
    await prisma.$executeRawUnsafe(`DELETE FROM media_blobs WHERE storage_key = $1`, key);
  }

  resolveAbsolutePath(key: string): string {
    return `database://${key}`;
  }
}

function resolveBaseDir(): string {
  const configured = process.env.MEDIA_STORAGE_DIR ?? "./storage/uploads";
  return path.isAbsolute(configured) ? configured : path.resolve(process.cwd(), configured);
}

let driver: StorageDriver | null = null;

export function getStorage(): StorageDriver {
  if (!driver) {
    const name = (process.env.MEDIA_STORAGE_DRIVER ?? "local").toLowerCase();
    if (name === "database") {
      driver = new DatabaseDriver();
    } else {
      if (name !== "local") {
        console.warn(`[storage] unknown driver "${name}", falling back to local disk`);
      }
      driver = new LocalDriver(resolveBaseDir());
    }
  }
  return driver;
}

// ---------------------------------------------------------------------------
// File validation (MIME ↔ extension ↔ magic bytes)
// ---------------------------------------------------------------------------

const MAGIC: Record<string, (b: Buffer) => boolean> = {
  "image/jpeg": (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) =>
    b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/gif": (b) => b.subarray(0, 3).toString("latin1") === "GIF",
  "image/webp": (b) =>
    b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP",
  "video/mp4": (b) => b.length > 12 && b.subarray(4, 8).toString("latin1") === "ftyp",
};

export function validateFileContent(buffer: Buffer, mimeType: string, filename: string): {
  ok: boolean;
  reason?: string;
} {  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const expectedExt: Record<string, string[]> = {
    "image/jpeg": ["jpg", "jpeg"],
    "image/png": ["png"],
    "image/webp": ["webp"],
    "image/gif": ["gif"],
    "video/mp4": ["mp4"],
  };
  if (!expectedExt[mimeType]?.includes(ext)) {
    return { ok: false, reason: `Extension ".${ext}" does not match content type ${mimeType}` };
  }
  const check = MAGIC[mimeType];
  if (!check || !check(buffer)) {
    return { ok: false, reason: "File contents do not match the declared media type" };
  }
  return { ok: true };
}

/** Parse pixel dimensions for PNG / JPEG / GIF / WebP without native deps. */
export function getPixelDimensions(buffer: Buffer): { width: number; height: number } | null {
  try {
    // PNG
    if (buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47) {
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
    }
    // GIF
    if (buffer.subarray(0, 3).toString("latin1") === "GIF") {
      return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
    }
    // WebP
    if (buffer.subarray(0, 4).toString("latin1") === "RIFF" && buffer.subarray(8, 12).toString("latin1") === "WEBP") {
      const chunk = buffer.subarray(12, 16).toString("latin1");
      if (chunk === "VP8X" && buffer.length > 30) {
        return {
          width: buffer.readUIntLE(24, 3) + 1,
          height: buffer.readUIntLE(27, 3) + 1,
        };
      }
      if (chunk === "VP8L" && buffer.length > 21) {
        const bits = buffer.readUInt32LE(21);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
      if (chunk === "VP8 " && buffer.length > 30) {
        // find the start code 0x9d 0x01 0x2a within the frame header
        for (let i = 20; i < 30; i++) {
          if (buffer[i] === 0x9d && buffer[i + 1] === 0x01 && buffer[i + 2] === 0x2a) {
            return { width: buffer.readUInt16LE(i + 3) & 0x3fff, height: buffer.readUInt16LE(i + 5) & 0x3fff };
          }
        }
      }
      return null;
    }
    // JPEG — scan for SOF markers
    if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = buffer[offset + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
        }
        const size = buffer.readUInt16BE(offset + 2);
        offset += 2 + size;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function buildStorageKey(originalName: string, id: string): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const safe = originalName
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${yyyy}/${mm}/${id}-${safe || "file"}`;
}
