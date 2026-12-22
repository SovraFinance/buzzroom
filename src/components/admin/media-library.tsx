"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  UploadCloud,
  LoaderCircle,
  Trash2,
  Copy,
  FolderPlus,
  Search,
  Film,
  X,
  Check,
} from "lucide-react";
import { Button, Card, Toast, Input, Field } from "./ui";
import { type MediaAssetDTO, useMediaLibrary } from "./media-picker";
import { runAdminAction } from "./action-client";
import { formatBytes, formatRelative, cn } from "@/lib/utils";
import { deleteMedia, updateMediaMeta, createMediaFolder, deleteMediaFolder } from "@/lib/actions/media";

export interface MediaFolderDTO {
  id: string;
  name: string;
}

export function MediaLibrary({
  canManage,
  canDelete,
  folders: initialFolders,
}: {
  canManage: boolean;
  canDelete: boolean;
  folders: MediaFolderDTO[];
}) {
  const [kindFilter, setKindFilter] = useState<"ALL" | "IMAGE" | "VIDEO">("ALL");
  const [folderFilter, setFolderFilter] = useState<string | null>(null);
  const [folders, setFolders] = useState(initialFolders);
  const [selected, setSelected] = useState<MediaAssetDTO | null>(null);
  const [editing, setEditing] = useState<{ alt: string; caption: string; folderId: string } | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [newFolder, setNewFolder] = useState("");
  const [folderBusy, setFolderBusy] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [metaBusy, setMetaBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lib = useMediaLibrary({ open: true, onUploadError: (message) => showToast(message, "error") });
  const [search, setSearch] = useState("");

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message, tone }), 3500);
  };

  useEffect(() => {
    void lib.load(search, kindFilter === "ALL" ? undefined : kindFilter, true, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kindFilter]);

  async function doDelete(asset: MediaAssetDTO) {
    if (!window.confirm(`Delete “${asset.originalName}” permanently?`)) return;
    if (deletingId) return; // duplicate-submission guard
    setDeletingId(asset.id);
    const res = await runAdminAction(() => deleteMedia(asset.id), {
      setBusy: (b) => setDeletingId(b ? asset.id : ""),
      toast: showToast,
    });
    if (!res) return; // response lost — refresh the list to reveal the committed state
    showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
    if (res.ok) {
      setSelected(null);
      void lib.load(search, kindFilter === "ALL" ? undefined : kindFilter, true, null);
    }
  }

  async function saveMeta() {
    if (!selected || !editing) return;
    if (metaBusy) return; // duplicate-submission guard
    const res = await runAdminAction(
      () =>
        updateMediaMeta(selected.id, {
          alt: editing.alt || null,
          caption: editing.caption || null,
          folderId: editing.folderId || null,
        }),
      { setBusy: setMetaBusy, toast: showToast },
    );
    if (!res) return; // response lost — refresh the list to reveal the committed state
    showToast(res.message ?? (res.ok ? "Updated" : "Failed"), res.ok ? "success" : "error");
    if (res.ok) {
      setEditing(null);
      void lib.load(search, kindFilter === "ALL" ? undefined : kindFilter, true, null);
    }
  }

  async function addFolder() {
    if (!newFolder.trim() || folderBusy) return; // duplicate-submission guard
    const res = await runAdminAction(() => createMediaFolder({ name: newFolder.trim(), parentId: null }), {
      setBusy: setFolderBusy,
      toast: showToast,
    });
    if (!res) return; // response lost — a reload reveals the committed state
    showToast(res.message ?? (res.ok ? "Folder created" : "Failed"), res.ok ? "success" : "error");
    if (res.ok && res.data?.id) {
      setFolders((f) => [...f, { id: res.data!.id, name: newFolder.trim() }]);
      setNewFolder("");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
      {/* Sidebar: filters + folders */}
      <aside className="space-y-4">
        <Card>
          <h3 className="mb-3 font-heavy text-sm tracking-tight uppercase">Filter</h3>
          <div className="flex flex-col gap-1.5">
            {(["ALL", "IMAGE", "VIDEO"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setKindFilter(k)}
                className={cn(
                  "rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors",
                  kindFilter === k ? "bg-accent text-white" : "text-muted hover:bg-surface-2",
                )}
              >
                {k === "ALL" ? "All media" : k === "IMAGE" ? "Images" : "Videos"}
              </button>
            ))}
          </div>
        </Card>

        {canManage && (
          <Card>
            <h3 className="mb-3 font-heavy text-sm tracking-tight uppercase">Folders</h3>
            <div className="space-y-1">
              <button
                onClick={() => setFolderFilter(null)}
                className={cn("block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold", folderFilter === null ? "bg-surface-2" : "text-muted hover:bg-surface-2")}
              >
                All files
              </button>
              {folders.map((f) => (
                <div key={f.id} className="group flex items-center">
                  <button
                    onClick={() => setFolderFilter(f.id)}
                    className={cn("flex-1 truncate rounded-lg px-3 py-2 text-left text-sm font-semibold", folderFilter === f.id ? "bg-surface-2" : "text-muted hover:bg-surface-2")}
                  >
                    {f.name}
                  </button>
                  <button
                    onClick={async () => {
                      if (!window.confirm(`Delete folder “${f.name}”?`)) return;
                      if (folderBusy) return; // duplicate-submission guard
                      const res = await runAdminAction(() => deleteMediaFolder(f.id), {
                        setBusy: setFolderBusy,
                        toast: showToast,
                      });
                      if (!res) return; // response lost — a reload reveals the committed state
                      showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                      if (res.ok) setFolders((prev) => prev.filter((x) => x.id !== f.id));
                    }}
                    className="grid h-7 w-7 place-items-center rounded-lg text-muted opacity-0 transition-opacity hover:text-rose-600 group-hover:opacity-100"
                    aria-label={`Delete folder ${f.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-1.5">
              <Input value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder="New folder…" className="h-9" />
              <Button variant="outline" onClick={addFolder} className="h-9 shrink-0" aria-label="Create folder">
                <FolderPlus className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        )}
      </aside>

      {/* Grid */}
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && lib.load(search, kindFilter === "ALL" ? undefined : kindFilter, true, null)}
              placeholder="Search by name or alt text…"
              className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm outline-none focus:border-accent"
            />
          </div>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={lib.uploading > 0}>
            {lib.uploading > 0 ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
            {lib.uploading > 0 ? `Uploading ${lib.uploading}…` : "Upload files"}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4"
            className="hidden"
            onChange={async (e) => {
              if (!e.target.files?.length) return;
              await lib.upload(e.target.files);
              void lib.load("", kindFilter === "ALL" ? undefined : kindFilter, true, null);
            }}
          />
        </div>

        {lib.items.length === 0 && !lib.loading ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={async (e) => {
              e.preventDefault();
              if (e.dataTransfer.files.length) {
                await lib.upload(e.dataTransfer.files);
                void lib.load("", undefined, true, null);
              }
            }}
            className="rounded-2xl border-2 border-dashed border-line bg-surface p-16 text-center"
          >
            <UploadCloud className="mx-auto h-10 w-10 text-muted" />
            <h3 className="mt-4 font-heavy text-lg">Drag & drop files here</h3>
            <p className="mt-1 text-sm text-muted">JPG, PNG, WebP, GIF and MP4 up to 25 MB each.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {lib.items.map((asset) => (
              <button
                key={asset.id}
                onClick={() => {
                  setSelected(asset);
                  setEditing({ alt: asset.alt ?? "", caption: asset.caption ?? "", folderId: asset.folderId ?? "" });
                }}
                className="group relative overflow-hidden rounded-xl border border-line text-left transition-all hover:border-accent hover:shadow-md"
              >
                {asset.kind === "IMAGE" ? (
                  <Image src={asset.url} alt={asset.alt ?? asset.originalName} width={300} height={200} unoptimized className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <div className="grid aspect-[4/3] w-full place-items-center bg-night text-white">
                    <Film className="h-8 w-8" />
                  </div>
                )}
                <div className="p-2">
                  <p className="truncate text-xs font-semibold">{asset.originalName}</p>
                  <p className="text-[10px] text-muted">
                    {asset.width && asset.height ? `${asset.width}×${asset.height} · ` : ""}
                    {formatBytes(asset.size)} · {formatRelative(asset.createdAt)}
                  </p>
                </div>
              </button>
            ))}
            {lib.loading && (
              <div className="col-span-full grid place-items-center py-10">
                <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
              </div>
            )}
          </div>
        )}

        {lib.hasMore && (
          <div className="mt-6 text-center">
            <Button variant="outline" onClick={() => lib.load(lib.query, kindFilter === "ALL" ? undefined : kindFilter, false, lib.cursor)}>
              Load more
            </Button>
          </div>
        )}
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-4">
          <button className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={() => setSelected(null)} aria-label="Close" />
          <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h3 className="truncate font-heavy">{selected.originalName}</h3>
              <button onClick={() => setSelected(null)} className="rounded-full p-1.5 hover:bg-surface-2" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
              <div>
                {selected.kind === "IMAGE" ? (
                  <Image src={selected.url} alt={selected.alt ?? ""} width={600} height={400} unoptimized className="w-full rounded-xl object-cover" />
                ) : (
                  <video src={selected.url} controls className="w-full rounded-xl" />
                )}
                <dl className="mt-3 space-y-1 text-xs text-muted">
                  <div className="flex justify-between"><dt>Type</dt><dd>{selected.mimeType}</dd></div>
                  <div className="flex justify-between"><dt>Size</dt><dd>{formatBytes(selected.size)}</dd></div>
                  {selected.width && selected.height && (
                    <div className="flex justify-between"><dt>Dimensions</dt><dd>{selected.width}×{selected.height}</dd></div>
                  )}
                  <div className="flex justify-between"><dt>Uploaded</dt><dd>{formatRelative(selected.createdAt)}</dd></div>
                </dl>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(`${window.location.origin}${selected.url}`);
                        showToast("URL copied", "success");
                      } catch {
                        showToast(selected.url, "success");
                      }
                    }}
                  >
                    <Copy className="h-4 w-4" /> Copy URL
                  </Button>
                  {canDelete && (
                    <Button variant="danger" onClick={() => doDelete(selected)}>
                      <Trash2 className="h-4 w-4" /> Delete
                    </Button>
                  )}
                </div>
              </div>
              <div className="space-y-4">
                {editing && canManage ? (
                  <>
                    <Field label="Alt text" hint="Describe the image for screen readers">
                      <Input value={editing.alt} onChange={(e) => setEditing({ ...editing, alt: e.target.value })} />
                    </Field>
                    <Field label="Caption">
                      <Input value={editing.caption} onChange={(e) => setEditing({ ...editing, caption: e.target.value })} />
                    </Field>
                    <Field label="Folder">
                      <select
                        value={editing.folderId}
                        onChange={(e) => setEditing({ ...editing, folderId: e.target.value })}
                        className="h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-accent"
                      >
                        <option value="">No folder</option>
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>{f.name}</option>
                        ))}
                      </select>
                    </Field>
                    <div className="flex gap-2">
                      <Button onClick={saveMeta}><Check className="h-4 w-4" /> Save</Button>
                      <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-muted">
                    <p>{selected.alt || "No alt text set."}</p>
                    <p className="mt-2">{selected.caption || "No caption set."}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
