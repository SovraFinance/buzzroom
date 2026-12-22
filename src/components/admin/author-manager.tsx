"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Toast } from "./ui";
import { MediaSelectField, type MediaAssetDTO } from "./media-picker";
import { runAdminAction } from "./action-client";
import { slugify } from "@/lib/utils";
import { createAuthor, updateAuthor, deleteAuthor } from "@/lib/actions/taxonomy";

export interface AuthorRow {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  email: string;
  position: string | null;
  avatarMediaId: string | null;
  socials: Record<string, string> | null;
  isActive: boolean;
  articleCount: number;
}

const EMPTY = {
  id: null as string | null,
  name: "",
  slug: "",
  bio: "",
  email: "",
  position: "",
  avatarMediaId: null as string | null,
  twitter: "",
  instagram: "",
  tiktok: "",
  youtube: "",
  linkedin: "",
  website: "",
  isActive: true,
};

export function AuthorManager({ authors }: { authors: AuthorRow[] }) {
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone }), 3500);
  };

  const reveal = () => setTimeout(() => window.location.reload(), 800);

  function startEdit(a: AuthorRow) {
    setForm({
      id: a.id,
      name: a.name,
      slug: a.slug,
      bio: a.bio ?? "",
      email: a.email,
      position: a.position ?? "",
      avatarMediaId: a.avatarMediaId,
      twitter: a.socials?.twitter ?? "",
      instagram: a.socials?.instagram ?? "",
      tiktok: a.socials?.tiktok ?? "",
      youtube: a.socials?.youtube ?? "",
      linkedin: a.socials?.linkedin ?? "",
      website: a.socials?.website ?? "",
      isActive: a.isActive,
    });
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return; // duplicate-submission guard
    const payload = {
      name: form.name,
      slug: form.slug || undefined,
      bio: form.bio || null,
      email: form.email,
      position: form.position || null,
      avatarMediaId: form.avatarMediaId,
      socials: {
        twitter: form.twitter || undefined,
        instagram: form.instagram || undefined,
        tiktok: form.tiktok || undefined,
        youtube: form.youtube || undefined,
        linkedin: form.linkedin || undefined,
        website: form.website || undefined,
      },
      isActive: form.isActive,
    };
    const res = await runAdminAction(
      () => (form.id ? updateAuthor(form.id, payload) : createAuthor(payload)),
      { setBusy, toast: showToast, onLost: reveal },
    );
    if (!res) return; // response lost — a reload reveals the committed state
    if (res.ok) {
      setOpen(false);
      showToast(res.message ?? "Saved");
      setTimeout(() => window.location.reload(), 800);
    } else {
      setErrors(res.fieldErrors ?? {});
      showToast(res.message ?? "Failed", "error");
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={() => { setForm(EMPTY); setOpen(true); }}><Plus className="h-4 w-4" /> New author</Button>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {authors.map((a) => (
          <Card key={a.id} className="flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 overflow-hidden rounded-xl bg-surface-2">
                  {a.avatarMediaId ? (
                    <Image src={`/api/media/${a.avatarMediaId}`} alt={a.name} fill sizes="48px" className="object-cover" unoptimized />
                  ) : (
                    <div className="grid h-full place-items-center font-heavy text-accent">{a.name.slice(0, 1)}</div>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-display font-bold">{a.name}</h3>
                  <p className="truncate text-xs text-muted">{a.position ?? "—"} · {a.articleCount} articles</p>
                </div>
              </div>
              <div className="flex gap-1">
                <button onClick={() => startEdit(a)} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" aria-label={`Edit ${a.name}`}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={async () => {
                    if (!window.confirm(`Delete author “${a.name}”?`)) return;
                    if (deletingId) return; // duplicate-submission guard
                    setDeletingId(a.id);
                    const res = await runAdminAction(() => deleteAuthor(a.id), {
                      setBusy: (b) => setDeletingId(b ? a.id : ""),
                      toast: showToast,
                      onLost: reveal,
                    });
                    if (!res) return;
                    showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                    if (res.ok) setTimeout(() => window.location.reload(), 800);
                  }}
                  disabled={deletingId === a.id}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                  aria-label={`Delete ${a.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            {a.bio && <p className="mt-3 line-clamp-2 text-sm text-muted">{a.bio}</p>}
            <p className="mt-3 text-xs text-muted">{a.email}</p>
          </Card>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-[80] overflow-y-auto p-4 sm:p-8">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close" />
          <form onSubmit={submit} className="relative mx-auto max-w-xl rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heavy text-xl">{form.id ? "Edit author" : "New author"}</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Name" error={errors.name}><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required /></Field>
                <Field label="Slug" error={errors.slug} hint="Auto from name"><Input value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder={slugify(form.name)} /></Field>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Email" error={errors.email}><Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required /></Field>
                <Field label="Position"><Input value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} placeholder="Senior Culture Editor" /></Field>
              </div>
              <Field label="Bio"><Textarea rows={3} value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} /></Field>
              <MediaSelectField label="Profile picture" value={form.avatarMediaId} onChange={(asset: MediaAssetDTO | null) => setForm((f) => ({ ...f, avatarMediaId: asset?.id ?? null }))} />
              <details className="rounded-xl border border-line p-3">
                <summary className="cursor-pointer text-sm font-semibold text-muted">Social links</summary>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(["twitter", "instagram", "tiktok", "youtube", "linkedin", "website"] as const).map((key) => (
                    <Field key={key} label={key}>
                      <Input value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} placeholder={`https://${key === "website" ? "" : key + ".com/"}…`} />
                    </Field>
                  ))}
                </div>
              </details>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
                Active (visible on the public site)
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" loading={busy}>{form.id ? "Save changes" : "Create author"}</Button>
            </div>
          </form>
        </div>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
