"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { X, Search, UploadCloud, LoaderCircle, Check, Film } from "lucide-react";
import { Button } from "./ui";
import { formatBytes } from "@/lib/utils";

export interface MediaAssetDTO {
  id: string;
  url: string;
  kind: "IMAGE" | "VIDEO";
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  originalName: string;
  alt: string | null;
  caption: string | null;
  folderId: string | null;
  createdAt: string;
}

export function useMediaLibrary(options: { kind?: "IMAGE" | "VIDEO"; open: boolean; onUploadError?: (message: string) => void }) {
  const [items, setItems] = useState<MediaAssetDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [uploading, setUploading] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    async (search: string, kind: "IMAGE" | "VIDEO" | undefined, replace: boolean, after?: string | null) => {
      setLoading(true);
      const usp = new URLSearchParams({ limit: "24" });
      if (search) usp.set("q", search);
      if (kind) usp.set("kind", kind);
      if (after) usp.set("cursor", after);
      try {
        const res = await fetch(`/api/admin/media?${usp.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as { items: MediaAssetDTO[]; nextCursor: string | null };
          setItems((prev) => (replace ? data.items : [...prev, ...data.items]));
          setCursor(data.nextCursor);
          setHasMore(Boolean(data.nextCursor));
        }
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (options.open) void load(query, options.kind, true, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.open]);

  async function upload(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    setUploading(list.length);
    const fd = new FormData();
    for (const f of list) fd.append("files", f);
    try {
      const res = await fetch("/api/admin/media/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { results?: Array<{ ok: boolean; asset?: MediaAssetDTO; error?: string }> };
      const uploaded = (data.results ?? []).filter((r) => r.ok && r.asset).map((r) => r.asset!) as MediaAssetDTO[];
      if (uploaded.length) setItems((prev) => [...uploaded, ...prev]);
      const failed = (data.results ?? []).filter((r) => !r.ok);
      if (failed.length) options.onUploadError?.(failed.map((f) => f.error).join("\n"));
    } finally {
      setUploading(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return { items, loading, query, setQuery, cursor, hasMore, load, upload, uploading, inputRef };
}

interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAssetDTO) => void;
  kind?: "IMAGE" | "VIDEO";
  title?: string;
}

export function MediaPicker({ open, onClose, onSelect, kind, title = "Choose media" }: MediaPickerProps) {
  const lib = useMediaLibrary({ kind, open });  const [search, setSearch] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={onClose} aria-label="Close" />
      <div className="relative flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <h2 className="font-heavy text-lg tracking-tight">{title}</h2>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && lib.load(search, kind, true, null)}
                placeholder="Search media…"
                className="h-9 w-48 rounded-lg border border-line bg-bg pl-9 pr-3 text-sm outline-none focus:border-accent"
              />
            </div>
            <Button variant="secondary" onClick={() => lib.inputRef.current?.click()} disabled={lib.uploading > 0}>
              {lib.uploading > 0 ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              Upload
            </Button>
            <input
              ref={lib.inputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4"
              className="hidden"
              onChange={(e) => e.target.files && lib.upload(e.target.files)}
            />
            <button onClick={onClose} className="rounded-full p-1.5 hover:bg-surface-2" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 flex-1 gap-3 overflow-y-auto p-5 scroll-slim sm:grid-cols-3 md:grid-cols-4">
          {lib.items.map((asset) => (
            <button
              key={asset.id}
              onClick={() => {
                onSelect(asset);
                onClose();
              }}
              className="group relative overflow-hidden rounded-xl border border-line text-left transition-all hover:border-accent"
            >
              {asset.kind === "IMAGE" ? (
                <Image
                  src={asset.url}
                  alt={asset.alt ?? asset.originalName}
                  width={300}
                  height={200}
                  unoptimized
                  className="aspect-[3/2] w-full object-cover transition-transform group-hover:scale-105"
                />
              ) : (
                <div className="grid aspect-[3/2] w-full place-items-center bg-night text-white">
                  <Film className="h-8 w-8" />
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6">
                <p className="truncate text-xs font-semibold text-white">{asset.originalName}</p>
                <p className="text-[10px] text-white/60">
                  {asset.width && asset.height ? `${asset.width}×${asset.height} · ` : ""}
                  {formatBytes(asset.size)}
                </p>
              </div>
              <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-accent text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Check className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
          {!lib.loading && lib.items.length === 0 && (
            <div className="col-span-full py-16 text-center text-sm text-muted">
              No media yet. Upload your first images with the Upload button.
            </div>
          )}
          {lib.loading && (
            <div className="col-span-full grid place-items-center py-10">
              <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
            </div>
          )}
        </div>

        {lib.hasMore && (
          <div className="border-t border-line p-3 text-center">
            <Button variant="outline" onClick={() => lib.load(lib.query, kind, false, lib.cursor)}>
              Load more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** A button-style trigger that shows the selected asset. */
export function MediaSelectField({
  label,
  value,
  onChange,
  kind,
  hint,
}: {
  label: string;
  value: string | null;
  onChange: (asset: MediaAssetDTO | null) => void;
  kind?: "IMAGE" | "VIDEO";
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<MediaAssetDTO | null>(null);

  useEffect(() => {
    // hydrate preview for an existing value
    if (value && !preview) {
      void (async () => {
        try {
          const res = await fetch(`/api/admin/media?limit=60`);
          if (res.ok) {
            const data = (await res.json()) as { items: MediaAssetDTO[] };
            const found = data.items.find((a) => a.id === value);
            if (found) setPreview(found);
          }
        } catch {
          /* ignore */
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div>
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">{label}</span>
      <div className="flex items-center gap-3">
        {preview && kind !== "VIDEO" ? (
          <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-line">
            <Image src={preview.url} alt={preview.alt ?? ""} fill sizes="96px" unoptimized className="object-cover" />
          </div>
        ) : (
          <div className="grid h-16 w-24 shrink-0 place-items-center rounded-lg border border-dashed border-line text-xs text-muted">
            {kind === "VIDEO" ? "MP4" : "No image"}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Button type="button" variant="outline" onClick={() => setOpen(true)}>
            {preview ? "Replace" : "Choose from library"}
          </Button>
          {preview && (
            <Button type="button" variant="ghost" onClick={() => { setPreview(null); onChange(null); }}>
              Remove
            </Button>
          )}
        </div>
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        kind={kind}
        onSelect={(asset) => {
          setPreview(asset);
          onChange(asset);
        }}
      />
    </div>
  );
}
