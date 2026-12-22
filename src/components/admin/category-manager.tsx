"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Select, Toast } from "./ui";
import { MediaSelectField, type MediaAssetDTO } from "./media-picker";
import { runAdminAction } from "./action-client";
import { CATEGORY_COLOR_PRESETS } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { createCategory, updateCategory, deleteCategory } from "@/lib/actions/taxonomy";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string;
  displayOrder: number;
  isActive: boolean;
  showOnHomepage: boolean;
  imageMediaId: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  articleCount: number;
}

const EMPTY = {
  id: null as string | null,
  name: "",
  slug: "",
  description: "",
  color: CATEGORY_COLOR_PRESETS[0],
  displayOrder: 0,
  isActive: true,
  showOnHomepage: true,
  imageMediaId: null as string | null,
  seoTitle: "",
  seoDescription: "",
};

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone }), 3500);
  };

  const reveal = () => setTimeout(() => window.location.reload(), 800);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return; // duplicate-submission guard
    const payload = { ...form, slug: form.slug || undefined, description: form.description || null, seoTitle: form.seoTitle || null, seoDescription: form.seoDescription || null };
    const res = await runAdminAction(
      () => (form.id ? updateCategory(form.id, payload) : createCategory(payload)),
      { setBusy, toast: showToast, onLost: reveal },
    );
    if (!res) return; // response lost — a reload reveals the committed state
    if (res.ok) {
      setOpen(false);
      setForm(EMPTY);
      showToast(res.message ?? "Saved");
      setTimeout(() => window.location.reload(), 800);
    } else {
      setErrors(res.fieldErrors ?? {});
      showToast(res.message ?? "Failed", "error");
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={() => { setForm(EMPTY); setOpen(true); }}><Plus className="h-4 w-4" /> New category</Button>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {categories.map((c) => (
          <Card key={c.id} className={deletingId === c.id ? "flex flex-col opacity-60" : "flex flex-col"}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl font-heavy text-lg text-night" style={{ backgroundColor: c.color }}>
                  {c.name.slice(0, 1)}
                </span>
                <div>
                  <h3 className="font-display font-bold">{c.name}</h3>
                  <p className="text-xs text-muted">/category/{c.slug} · {c.articleCount} articles</p>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => { setForm({ ...c, description: c.description ?? "", seoTitle: c.seoTitle ?? "", seoDescription: c.seoDescription ?? "" }); setOpen(true); }}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                  aria-label={`Edit ${c.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={async () => {
                    if (!window.confirm(`Delete category “${c.name}”?`)) return;
                    if (deletingId) return; // duplicate-submission guard
                    setDeletingId(c.id);
                    const res = await runAdminAction(() => deleteCategory(c.id), {
                      setBusy: (b) => setDeletingId(b ? c.id : ""),
                      toast: showToast,
                      onLost: reveal,
                    });
                    if (!res) return;
                    showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                    if (res.ok) setTimeout(() => window.location.reload(), 800);
                  }}
                  disabled={deletingId === c.id}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            {c.description && <p className="mt-3 line-clamp-2 text-sm text-muted">{c.description}</p>}
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wide">
              {c.isActive ? <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">Active</span> : <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-rose-700 dark:text-rose-300">Hidden</span>}
              {c.showOnHomepage && <span className="rounded-full bg-cobalt/10 px-2 py-0.5 text-cobalt">On homepage</span>}
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-muted">Order {c.displayOrder}</span>
            </div>
          </Card>
        ))}
      </div>

      {/* Form drawer */}
      {open && (
        <div className="fixed inset-0 z-[80] overflow-y-auto p-4 sm:p-8">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close" />
          <form onSubmit={submit} className="relative mx-auto max-w-xl rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heavy text-xl">{form.id ? "Edit category" : "New category"}</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Name" error={errors.name}>
                  <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
                </Field>
                <Field label="Slug" error={errors.slug} hint="Auto from name if empty">
                  <Input value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder={slugify(form.name)} />
                </Field>
              </div>
              <Field label="Description">
                <Textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </Field>
              <Field label="Accent color">
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, color }))}
                      className={`h-8 w-8 rounded-lg transition-transform ${form.color === color ? "scale-110 ring-2 ring-fg ring-offset-2 ring-offset-surface" : ""}`}
                      style={{ backgroundColor: color }}
                      aria-label={`Color ${color}`}
                    />
                  ))}
                  <input type="color" value={form.color} onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))} className="h-8 w-10 cursor-pointer rounded-lg border border-line" aria-label="Custom color" />
                </div>
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Display order">
                  <Input type="number" min={0} max={999} value={form.displayOrder} onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) }))} />
                </Field>
                <Field label="Visibility">
                  <Select value={form.isActive ? "1" : "0"} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.value === "1" }))}>
                    <option value="1">Active</option>
                    <option value="0">Hidden</option>
                  </Select>
                </Field>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={form.showOnHomepage} onChange={(e) => setForm((f) => ({ ...f, showOnHomepage: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
                Show on homepage category discovery
              </label>
              <MediaSelectField
                label="Category image"
                value={form.imageMediaId}
                onChange={(asset: MediaAssetDTO | null) => setForm((f) => ({ ...f, imageMediaId: asset?.id ?? null }))}
              />
              <details className="rounded-xl border border-line p-3">
                <summary className="cursor-pointer text-sm font-semibold text-muted">SEO options</summary>
                <div className="mt-3 space-y-3">
                  <Field label="SEO title"><Input value={form.seoTitle} maxLength={70} onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))} /></Field>
                  <Field label="SEO description"><Textarea rows={2} maxLength={200} value={form.seoDescription} onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))} /></Field>
                </div>
              </details>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" loading={busy}>{form.id ? "Save changes" : "Create category"}</Button>
            </div>
          </form>
        </div>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
