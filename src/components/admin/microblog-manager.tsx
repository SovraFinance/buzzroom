"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, X, Send, Eye, GripVertical, ArrowUp, ArrowDown } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Toast, StatusBadge, Select } from "./ui";
import { MediaSelectField, type MediaAssetDTO } from "./media-picker";
import { slugify } from "@/lib/utils";
import {
  createMicroblog,
  updateMicroblog,
  publishMicroblog,
  unpublishMicroblog,
  deleteMicroblog,
} from "@/lib/actions/experiences";

export interface MicroblogRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  coverMediaId: string | null;
  slideCount: number;
  isFeatured: boolean;
  categoryName: string | null;
  description: string | null;
  categoryId: string | null;
  authorId: string | null;
  slides: Array<{ title: string | null; body: string; mediaId: string | null }>;
}

export interface MicroblogEditorData {
  id: string | null;
  title: string;
  slug: string;
  description: string;
  coverMediaId: string | null;
  categoryId: string;
  authorId: string;
  isFeatured: boolean;
  slides: Array<{ title: string; body: string; mediaId: string | null }>;
}

const EMPTY: MicroblogEditorData = {
  id: null,
  title: "",
  slug: "",
  description: "",
  coverMediaId: null,
  categoryId: "",
  authorId: "",
  isFeatured: false,
  slides: [{ title: "", body: "", mediaId: null }],
};

export function MicroblogManager({
  microblogs,
  categories,
  authors,
}: {
  microblogs: MicroblogRow[];
  categories: Array<{ id: string; name: string }>;
  authors: Array<{ id: string; name: string }>;
}) {
  const [editing, setEditing] = useState<MicroblogEditorData | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [publishingId, setPublishingId] = useState("");

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone }), 3500);
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    const payload = {
      ...editing,
      slug: editing.slug || undefined,
      categoryId: editing.categoryId || null,
      authorId: editing.authorId || null,
      coverMediaId: editing.coverMediaId,
      slides: editing.slides.map((s) => ({ title: s.title || null, body: s.body, mediaId: s.mediaId })),
    };
    let res: { ok: boolean; message?: string };
    try {
      res = editing.id ? await updateMicroblog(editing.id, payload) : await createMicroblog(payload);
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

  function moveSlide(index: number, dir: -1 | 1) {
    if (!editing) return;
    const next = [...editing.slides];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setEditing({ ...editing, slides: next });
  }

  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing({ ...EMPTY })}><Plus className="h-4 w-4" /> New Quick Read</Button>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-bold">Microblog</th>
              <th className="px-4 py-3 font-bold">Slides</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {microblogs.map((m) => (
              <tr key={m.id} className={publishingId === m.id ? "opacity-60" : "hover:bg-surface-2/50"}>
                <td className="max-w-[340px] px-4 py-3">
                  <div className="flex items-center gap-3">
                    {m.coverMediaId ? (
                      <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg">
                        <Image src={`/api/media/${m.coverMediaId}`} alt="" fill sizes="56px" unoptimized className="object-cover" />
                      </div>
                    ) : (
                      <div className="h-10 w-14 shrink-0 rounded-lg bg-surface-2" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{m.title}</p>
                      <p className="text-xs text-muted">{m.categoryName ?? "Uncategorized"}{m.isFeatured ? " · featured" : ""}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">{m.slideCount}</td>
                <td className="px-4 py-3"><StatusBadge status={m.status} /></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {m.status !== "PUBLISHED" ? (
                      <Button variant="ghost" title="Publish" loading={publishingId === m.id} onClick={async () => {
                        setPublishingId(m.id);
                        let res: Awaited<ReturnType<typeof publishMicroblog>>;
                        try {
                          res = await publishMicroblog(m.id);
                        } catch {
                          setPublishingId("");
                          showToast("The request didn't complete — reloading to check whether it went through.", "error");
                          setTimeout(() => window.location.reload(), 1200);
                          return;
                        }
                        setPublishingId("");
                        showToast(res.message ?? (res.ok ? "Published" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}>
                        <Send className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button variant="ghost" title="Unpublish" onClick={async () => {
                        let res: Awaited<ReturnType<typeof unpublishMicroblog>>;
                        try {
                          res = await unpublishMicroblog(m.id);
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
                      onClick={() =>
                        setEditing({
                          id: m.id,
                          title: m.title,
                          slug: m.slug,
                          description: m.description ?? "",
                          coverMediaId: m.coverMediaId,
                          categoryId: m.categoryId ?? "",
                          authorId: m.authorId ?? "",
                          isFeatured: m.isFeatured,
                          slides: m.slides.length ? m.slides.map((s) => ({ title: s.title ?? "", body: s.body, mediaId: s.mediaId })) : [{ title: "", body: "", mediaId: null }],
                        })
                      }
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                      aria-label={`Edit ${m.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete “${m.title}”?`)) return;
                        let res: Awaited<ReturnType<typeof deleteMicroblog>>;
                        try {
                          res = await deleteMicroblog(m.id);
                        } catch {
                          showToast("The request didn't complete — reloading to check whether it went through.", "error");
                          setTimeout(() => window.location.reload(), 1200);
                          return;
                        }
                        showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600"
                      aria-label={`Delete ${m.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {microblogs.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-muted">No microblogs yet.</td></tr>
            )}
          </tbody>
        </table>
      </Card>

      {/* Editor */}
      {editing && (
        <div className="fixed inset-0 z-[80] overflow-y-auto p-4 sm:p-8">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setEditing(null)} aria-label="Close" />
          <form onSubmit={save} className="relative mx-auto max-w-3xl rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heavy text-xl">{editing.id ? "Edit Quick Read" : "New Quick Read"}</h2>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Title">
                  <Input value={editing.title} onChange={(e) => setEditing((f) => ({ ...f!, title: e.target.value }))} required />
                </Field>
                <Field label="Slug" hint="Auto from title">
                  <Input value={editing.slug} onChange={(e) => setEditing((f) => ({ ...f!, slug: e.target.value }))} placeholder={slugify(editing.title)} />
                </Field>
              </div>
              <Field label="Description">
                <Textarea rows={2} value={editing.description} onChange={(e) => setEditing((f) => ({ ...f!, description: e.target.value }))} />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Category">
                  <Select value={editing.categoryId} onChange={(e) => setEditing((f) => ({ ...f!, categoryId: e.target.value }))}>
                    <option value="">None</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </Field>
                <Field label="Author">
                  <Select value={editing.authorId} onChange={(e) => setEditing((f) => ({ ...f!, authorId: e.target.value }))}>
                    <option value="">None</option>
                    {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </Select>
                </Field>
              </div>
              <MediaSelectField label="Cover image" value={editing.coverMediaId} onChange={(asset: MediaAssetDTO | null) => setEditing((f) => ({ ...f!, coverMediaId: asset?.id ?? null }))} />

              {/* Slides */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted">Slides ({editing.slides.length})</span>
                  <Button type="button" variant="outline" onClick={() => setEditing((f) => ({ ...f!, slides: [...f!.slides, { title: "", body: "", mediaId: null }] }))}>
                    <Plus className="h-3.5 w-3.5" /> Add slide
                  </Button>
                </div>
                <div className="space-y-3">
                  {editing.slides.map((s, i) => (
                    <Card key={i} className="p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
                          <GripVertical className="h-3.5 w-3.5" /> Slide {i + 1}
                        </span>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => moveSlide(i, -1)} className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => moveSlide(i, 1)} className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => setEditing((f) => ({ ...f!, slides: f!.slides.filter((_, x) => x !== i) }))} className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600" aria-label="Remove slide"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Input value={s.title} onChange={(e) => setEditing((f) => ({ ...f!, slides: f!.slides.map((sl, x) => (x === i ? { ...sl, title: e.target.value } : sl)) }))} placeholder="Slide title (optional)" />
                        <Textarea rows={3} value={s.body} onChange={(e) => setEditing((f) => ({ ...f!, slides: f!.slides.map((sl, x) => (x === i ? { ...sl, body: e.target.value } : sl)) }))} placeholder="Slide text…" required />
                        <MediaSelectField
                          label="Slide image (optional)"
                          value={s.mediaId}
                          onChange={(asset: MediaAssetDTO | null) => setEditing((f) => ({ ...f!, slides: f!.slides.map((sl, x) => (x === i ? { ...sl, mediaId: asset?.id ?? null } : sl)) }))}
                        />
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing((f) => ({ ...f!, isFeatured: e.target.checked }))} className="h-4 w-4 accent-[#7657FF]" />
                Feature on homepage carousel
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
