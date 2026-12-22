"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button, Card, Field, Input, Toast } from "./ui";
import { runAdminAction } from "./action-client";
import { slugify } from "@/lib/utils";
import { createTag, updateTag, deleteTag } from "@/lib/actions/taxonomy";

export interface TagRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  articleCount: number;
}

export function TagManager({ tags }: { tags: TagRow[] }) {
  const [editing, setEditing] = useState<TagRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone }), 3500);
  };

  const reveal = () => setTimeout(() => window.location.reload(), 700);

  function startEdit(tag: TagRow) {
    setEditing(tag);
    setName(tag.name);
    setSlug(tag.slug);
    setDescription(tag.description ?? "");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return; // duplicate-submission guard
    const payload = { name, slug: slug || undefined, description: description || null };
    const res = await runAdminAction(
      () => (editing ? updateTag(editing.id, payload) : createTag(payload)),
      { setBusy, toast: showToast, onLost: reveal },
    );
    if (!res) return; // response lost — a reload reveals the committed state
    if (res.ok) {
      showToast(res.message ?? "Saved");
      setCreating(false);
      setEditing(null);
      setTimeout(() => window.location.reload(), 700);
    } else {
      showToast(res.message ?? "Failed", "error");
    }
  }

  const showForm = creating || editing;

  return (
    <div className="space-y-4">
      <Button onClick={() => { setEditing(null); setName(""); setSlug(""); setDescription(""); setCreating(true); }}>
        <Plus className="h-4 w-4" /> New tag
      </Button>

      {showForm && (
        <Card>
          <h3 className="mb-4 font-heavy">{editing ? `Edit “${editing.name}”` : "New tag"}</h3>
          <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
            <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} required /></Field>
            <Field label="Slug" hint="auto"><Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={slugify(name)} /></Field>
            <Field label="Description"><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
            <div className="flex gap-2">
              <Button type="submit" loading={busy}>{editing ? "Save" : "Create"}</Button>
              <Button type="button" variant="ghost" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-3 py-3 font-bold">Tag</th>
              <th className="px-3 py-3 font-bold">Slug</th>
              <th className="px-3 py-3 font-bold">Articles</th>
              <th className="px-3 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {tags.map((t) => (
              <tr key={t.id} className={deletingId === t.id ? "opacity-60" : "hover:bg-surface-2/50"}>
                <td className="px-3 py-2.5 font-semibold">#{t.name}</td>
                <td className="px-3 py-2.5 text-muted">/tag/{t.slug}</td>
                <td className="px-3 py-2.5">{t.articleCount}</td>
                <td className="px-3 py-2.5">
                  <div className="flex gap-1">
                    <button onClick={() => startEdit(t)} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" aria-label={`Edit ${t.name}`}>
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete tag “${t.name}”? Links from articles are removed too.`)) return;
                        if (deletingId) return; // duplicate-submission guard
                        setDeletingId(t.id);
                        const res = await runAdminAction(() => deleteTag(t.id), {
                          setBusy: (b) => setDeletingId(b ? t.id : ""),
                          toast: showToast,
                          onLost: reveal,
                        });
                        if (!res) return;
                        showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}
                      disabled={deletingId === t.id}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                      aria-label={`Delete ${t.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {tags.length === 0 && (
              <tr><td colSpan={4} className="px-3 py-8 text-center text-muted">No tags yet — create the first one above.</td></tr>
            )}
          </tbody>
        </table>
      </Card>

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
