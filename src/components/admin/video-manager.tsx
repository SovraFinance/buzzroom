"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, X, Send, Eye } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Toast, StatusBadge, Select } from "./ui";
import { MediaSelectField, type MediaAssetDTO } from "./media-picker";
import { runAdminAction } from "./action-client";
import { slugify } from "@/lib/utils";
import { createVideo, updateVideo, publishVideo, unpublishVideo, deleteVideo } from "@/lib/actions/experiences";

export interface VideoRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  thumbnailMediaId: string | null;
  isFeatured: boolean;
  youtubeId: string | null;
  externalUrl: string | null;
  categoryId: string | null;
  categoryName: string | null;
  description: string | null;
}

interface EditorData {
  id: string | null;
  title: string;
  slug: string;
  description: string;
  youtubeUrl: string;
  externalUrl: string;
  thumbnailMediaId: string | null;
  categoryId: string;
  isFeatured: boolean;
}

const EMPTY: EditorData = { id: null, title: "", slug: "", description: "", youtubeUrl: "", externalUrl: "", thumbnailMediaId: null, categoryId: "", isFeatured: false };

export function VideoManager({ videos, categories }: { videos: VideoRow[]; categories: Array<{ id: string; name: string }> }) {
  const [editing, setEditing] = useState<EditorData | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [actionId, setActionId] = useState("");

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone }), 3500);
  };

  const reveal = () => setTimeout(() => window.location.reload(), 700);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || busy) return; // duplicate-submission guard
    setBusy(true);
    const payload = {
      ...editing,
      slug: editing.slug || undefined,
      youtubeUrl: editing.youtubeUrl || undefined,
      externalUrl: editing.externalUrl || undefined,
      categoryId: editing.categoryId || null,
      description: editing.description || null,
    };
    const res = await runAdminAction(
      () => (editing.id ? updateVideo(editing.id, payload) : createVideo(payload)),
      { setBusy, toast: showToast, onLost: reveal },
    );
    if (!res) return; // response lost — a reload reveals the committed state
    if (res.ok) {
      showToast(res.message ?? "Saved");
      setEditing(null);
      setTimeout(() => window.location.reload(), 800);
    } else {
      showToast(res.message ?? "Failed", "error");
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing({ ...EMPTY })}><Plus className="h-4 w-4" /> New video</Button>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-bold">Video</th>
              <th className="px-4 py-3 font-bold">Source</th>
              <th className="px-4 py-3 font-bold">Category</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {videos.map((v) => (
              <tr key={v.id} className={actionId === v.id ? "opacity-60" : "hover:bg-surface-2/50"}>
                <td className="max-w-[320px] px-4 py-3">
                  <div className="flex items-center gap-3">
                    {v.thumbnailMediaId ? (
                      <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded-lg">
                        <Image src={`/api/media/${v.thumbnailMediaId}`} alt="" fill sizes="64px" unoptimized className="object-cover" />
                      </div>
                    ) : (
                      <div className="h-10 w-16 shrink-0 rounded-lg bg-surface-2" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{v.title}</p>
                      <p className="text-xs text-muted">{v.isFeatured ? "featured · " : ""}{v.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${v.youtubeId ? "bg-cobalt/15 text-cobalt" : "bg-pink/15 text-pink"}`}>
                    {v.youtubeId ? "YouTube" : "Social"}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted">{v.categoryName ?? "—"}</td>
                <td className="px-4 py-3"><StatusBadge status={v.status} /></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {v.status !== "PUBLISHED" ? (
                      <Button variant="ghost" title="Publish" loading={actionId === v.id} onClick={async () => {
                        if (actionId) return; // duplicate-submission guard
                        setActionId(v.id);
                        const res = await runAdminAction(() => publishVideo(v.id), {
                          setBusy: (b) => setActionId(b ? v.id : ""),
                          toast: showToast,
                          onLost: reveal,
                        });
                        if (!res) return;
                        showToast(res.message ?? (res.ok ? "Published" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}>
                        <Send className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button variant="ghost" title="Unpublish" loading={actionId === v.id} onClick={async () => {
                        if (actionId) return; // duplicate-submission guard
                        setActionId(v.id);
                        const res = await runAdminAction(() => unpublishVideo(v.id), {
                          setBusy: (b) => setActionId(b ? v.id : ""),
                          toast: showToast,
                          onLost: reveal,
                        });
                        if (!res) return;
                        showToast(res.message ?? (res.ok ? "Unpublished" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    <button
                      onClick={() => setEditing({
                        id: v.id, title: v.title, slug: v.slug, description: v.description ?? "",
                        youtubeUrl: v.youtubeId ? `https://www.youtube.com/watch?v=${v.youtubeId}` : "",
                        externalUrl: v.externalUrl ?? "", thumbnailMediaId: v.thumbnailMediaId,
                        categoryId: v.categoryId ?? "", isFeatured: v.isFeatured,
                      })}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                      aria-label={`Edit ${v.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete “${v.title}”?`)) return;
                        if (actionId) return; // duplicate-submission guard
                        setActionId(v.id);
                        const res = await runAdminAction(() => deleteVideo(v.id), {
                          setBusy: (b) => setActionId(b ? v.id : ""),
                          toast: showToast,
                          onLost: reveal,
                        });
                        if (!res) return;
                        showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}
                      disabled={actionId === v.id}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                      aria-label={`Delete ${v.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {videos.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">No videos yet.</td></tr>
            )}
          </tbody>
        </table>
      </Card>

      {editing && (
        <div className="fixed inset-0 z-[80] overflow-y-auto p-4 sm:p-8">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setEditing(null)} aria-label="Close" />
          <form onSubmit={save} className="relative mx-auto max-w-xl rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heavy text-xl">{editing.id ? "Edit video" : "New video"}</h2>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <Field label="Title"><Input value={editing.title} onChange={(e) => setEditing((f) => ({ ...f!, title: e.target.value }))} required /></Field>
              <Field label="Slug" hint="Auto from title"><Input value={editing.slug} onChange={(e) => setEditing((f) => ({ ...f!, slug: e.target.value }))} placeholder={slugify(editing.title)} /></Field>
              <Field label="Description"><Textarea rows={3} value={editing.description} onChange={(e) => setEditing((f) => ({ ...f!, description: e.target.value }))} /></Field>
              <Field label="YouTube URL" hint="Embeds on the video page">
                <Input value={editing.youtubeUrl} onChange={(e) => setEditing((f) => ({ ...f!, youtubeUrl: e.target.value }))} placeholder="https://www.youtube.com/watch?v=…" />
              </Field>
              <Field label="External social link (TikTok / Instagram)" hint="Used instead of an embed when no YouTube URL">
                <Input value={editing.externalUrl} onChange={(e) => setEditing((f) => ({ ...f!, externalUrl: e.target.value }))} placeholder="https://www.tiktok.com/@buzzroom" />
              </Field>
              <Field label="Category">
                <Select value={editing.categoryId} onChange={(e) => setEditing((f) => ({ ...f!, categoryId: e.target.value }))}>
                  <option value="">None</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <MediaSelectField label="Thumbnail" value={editing.thumbnailMediaId} onChange={(asset: MediaAssetDTO | null) => setEditing((f) => ({ ...f!, thumbnailMediaId: asset?.id ?? null }))} hint="Auto thumbnail from YouTube is not fetched — pick a frame" />
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing((f) => ({ ...f!, isFeatured: e.target.checked }))} className="h-4 w-4 accent-[#7657FF]" />
                Feature on homepage Watch This
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" loading={busy}>{editing.id ? "Save changes" : "Create draft"}</Button>
            </div>
          </form>
        </div>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
