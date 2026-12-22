"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, X, Send, Eye, Filter } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Toast, StatusBadge, Select } from "./ui";
import {
  createSocialPost,
  updateSocialPost,
  publishSocialPost,
  unpublishSocialPost,
  deleteSocialPost,
} from "@/lib/actions/social";

export interface SocialRow {
  id: string;
  platform: "YOUTUBE" | "TIKTOK" | "INSTAGRAM";
  title: string;
  creatorName: string;
  creatorHandle: string;
  profileUrl: string;
  contentUrl: string;
  caption: string | null;
  contentType: "VIDEO" | "REEL" | "CAROUSEL" | "IMAGE";
  durationLabel: string | null;
  categoryId: string | null;
  categoryName: string | null;
  isFeatured: boolean;
  displayOrder: number;
  status: string;
}

interface EditorData {
  id: string | null;
  platform: "YOUTUBE" | "TIKTOK" | "INSTAGRAM";
  title: string;
  creatorName: string;
  creatorHandle: string;
  profileUrl: string;
  contentUrl: string;
  caption: string;
  contentType: "VIDEO" | "REEL" | "CAROUSEL" | "IMAGE";
  durationLabel: string;
  categoryId: string;
  isFeatured: boolean;
  displayOrder: number;
}

const PLATFORMS = ["YOUTUBE", "TIKTOK", "INSTAGRAM"] as const;
const CONTENT_TYPES = ["VIDEO", "REEL", "CAROUSEL", "IMAGE"] as const;

function emptyEditor(platform: "YOUTUBE" | "TIKTOK" | "INSTAGRAM"): EditorData {
  return {
    id: null,
    platform,
    title: "",
    creatorName: "",
    creatorHandle: "",
    profileUrl: "",
    contentUrl: "",
    caption: "",
    contentType: platform === "INSTAGRAM" ? "IMAGE" : "VIDEO",
    durationLabel: "",
    categoryId: "",
    isFeatured: false,
    displayOrder: 0,
  };
}

const HANDLE_HINTS: Record<string, string> = {
  YOUTUBE: "https://www.youtube.com/@channel",
  TIKTOK: "https://www.tiktok.com/@creator/video/1234567890",
  INSTAGRAM: "https://www.instagram.com/p/XXXXXXXX/",
};

export function SocialManager({ entries, categories }: { entries: SocialRow[]; categories: Array<{ id: string; name: string }> }) {
  const [editing, setEditing] = useState<EditorData | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "YOUTUBE" | "TIKTOK" | "INSTAGRAM">("ALL");
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [busyId, setBusyId] = useState("");

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message, tone }), 3500);
  };

  const filtered = entries.filter((e) => filter === "ALL" || e.platform === filter);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    const payload = {
      ...editing,
      caption: editing.caption || null,
      durationLabel: editing.durationLabel || null,
      categoryId: editing.categoryId || null,
    };
    let res: { ok: boolean; message?: string };
    try {
      res = editing.id ? await updateSocialPost(editing.id, payload) : await createSocialPost(payload);
    } catch {
      // the action response can be lost when the serverless function is recycled —
      // the change may still have been committed, so reload to reveal the real state
      setBusy(false);
      showToast("The request didn't complete — reloading to check whether it was saved.", "error");
      setTimeout(() => window.location.reload(), 1200);
      return;
    }
    setBusy(false);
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
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setEditing(emptyEditor("YOUTUBE"))}><Plus className="h-4 w-4" /> Add entry</Button>
        <span className="ml-auto flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Filter className="h-3.5 w-3.5" /> Filter
        </span>
        {(["ALL", "YOUTUBE", "TIKTOK", "INSTAGRAM"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${filter === f ? "bg-night text-white dark:bg-white dark:text-night" : "text-muted hover:bg-surface-2"}`}
          >
            {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-bold">Entry</th>
              <th className="px-4 py-3 font-bold">Platform</th>
              <th className="px-4 py-3 font-bold">Type</th>
              <th className="px-4 py-3 font-bold">Order</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((entry) => (
              <tr key={entry.id} className={busyId === entry.id ? "opacity-60" : "hover:bg-surface-2/50"}>
                <td className="max-w-[300px] px-4 py-3">
                  <p className="truncate font-semibold">{entry.title}</p>
                  <p className="truncate text-xs text-muted">{entry.creatorName} · {entry.creatorHandle}</p>
                  <p className="truncate text-[11px] text-muted/70">{entry.contentUrl}</p>
                </td>
                <td className="px-4 py-3 font-bold">{entry.platform.charAt(0) + entry.platform.slice(1).toLowerCase()}</td>
                <td className="px-4 py-3 text-muted">{entry.contentType.toLowerCase()}</td>
                <td className="px-4 py-3">{entry.displayOrder}</td>
                <td className="px-4 py-3"><StatusBadge status={entry.status} /></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {entry.status !== "PUBLISHED" ? (
                      <Button variant="ghost" title="Publish" loading={busyId === entry.id} onClick={async () => {
                        setBusyId(entry.id);
                        let res: Awaited<ReturnType<typeof publishSocialPost>>;
                        try {
                          res = await publishSocialPost(entry.id);
                        } catch {
                          setBusyId("");
                          showToast("The request didn't complete — reloading to check whether it went through.", "error");
                          setTimeout(() => window.location.reload(), 1200);
                          return;
                        }
                        setBusyId("");
                        showToast(res.message ?? (res.ok ? "Published" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}>
                        <Send className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button variant="ghost" title="Unpublish" onClick={async () => {
                        let res: Awaited<ReturnType<typeof unpublishSocialPost>>;
                        try {
                          res = await unpublishSocialPost(entry.id);
                        } catch {
                          showToast("The request didn't complete — reloading to check whether it went through.", "error");
                          setTimeout(() => window.location.reload(), 1200);
                          return;
                        }
                        showToast(res.message ?? (res.ok ? "Unpublished" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    <button
                      onClick={() => setEditing({
                        id: entry.id, platform: entry.platform, title: entry.title,
                        creatorName: entry.creatorName, creatorHandle: entry.creatorHandle,
                        profileUrl: entry.profileUrl, contentUrl: entry.contentUrl,
                        caption: entry.caption ?? "", contentType: entry.contentType,
                        durationLabel: entry.durationLabel ?? "", categoryId: entry.categoryId ?? "",
                        isFeatured: entry.isFeatured, displayOrder: entry.displayOrder,
                      })}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                      aria-label={`Edit ${entry.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete “${entry.title}” from the social feed?`)) return;
                        let res: Awaited<ReturnType<typeof deleteSocialPost>>;
                        try {
                          res = await deleteSocialPost(entry.id);
                        } catch {
                          showToast("The request didn't complete — reloading to check whether it went through.", "error");
                          setTimeout(() => window.location.reload(), 1200);
                          return;
                        }
                        showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600"
                      aria-label={`Delete ${entry.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No social entries yet.</td></tr>
            )}
          </tbody>
        </table>
      </Card>

      {editing && (
        <div className="fixed inset-0 z-[80] overflow-y-auto p-4 sm:p-8">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setEditing(null)} aria-label="Close" />
          <form onSubmit={save} className="relative mx-auto max-w-xl rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heavy text-xl">{editing.id ? "Edit social entry" : "New social entry"}</h2>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Platform">
                  <Select value={editing.platform} onChange={(e) => setEditing((f) => ({ ...f!, platform: e.target.value as EditorData["platform"] }))}>
                    {PLATFORMS.map((p) => <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>)}
                  </Select>
                </Field>
                <Field label="Content type">
                  <Select value={editing.contentType} onChange={(e) => setEditing((f) => ({ ...f!, contentType: e.target.value as EditorData["contentType"] }))}>
                    {CONTENT_TYPES.map((t) => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label="Title"><Input value={editing.title} onChange={(e) => setEditing((f) => ({ ...f!, title: e.target.value }))} required /></Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Creator name"><Input value={editing.creatorName} onChange={(e) => setEditing((f) => ({ ...f!, creatorName: e.target.value }))} required /></Field>
                <Field label="Creator handle"><Input value={editing.creatorHandle} onChange={(e) => setEditing((f) => ({ ...f!, creatorHandle: e.target.value }))} placeholder="@creator" required /></Field>
              </div>
              <Field label="Content URL" errorHint={HANDLE_HINTS[editing.platform]}>
                <Input value={editing.contentUrl} onChange={(e) => setEditing((f) => ({ ...f!, contentUrl: e.target.value }))} placeholder={HANDLE_HINTS[editing.platform]} required />
              </Field>
              <Field label="Creator profile URL">
                <Input value={editing.profileUrl} onChange={(e) => setEditing((f) => ({ ...f!, profileUrl: e.target.value }))} required />
              </Field>
              <Field label="Caption"><Textarea rows={3} value={editing.caption} onChange={(e) => setEditing((f) => ({ ...f!, caption: e.target.value }))} maxLength={600} /></Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Duration label" hint="YouTube only, e.g. 3:33">
                  <Input value={editing.durationLabel} onChange={(e) => setEditing((f) => ({ ...f!, durationLabel: e.target.value }))} maxLength={12} />
                </Field>
                <Field label="Category">
                  <Select value={editing.categoryId} onChange={(e) => setEditing((f) => ({ ...f!, categoryId: e.target.value }))}>
                    <option value="">None</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </Field>
                <Field label="Display order">
                  <Input type="number" min={0} max={999} value={editing.displayOrder} onChange={(e) => setEditing((f) => ({ ...f!, displayOrder: Number(e.target.value) }))} />
                </Field>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing((f) => ({ ...f!, isFeatured: e.target.checked }))} className="h-4 w-4 accent-[#7657FF]" />
                Featured (first in its platform group)
              </label>
              <p className="text-xs text-muted">
                Only official platform embed URLs are generated automatically (YouTube nocookie, TikTok embed/v2,
                Instagram embed). Arbitrary embed HTML is never accepted.
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" loading={busy}>{editing.id ? "Save changes" : "Add to feed"}</Button>
            </div>
          </form>
        </div>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
