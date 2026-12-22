"use client";

import { useState } from "react";
import { Save, X } from "lucide-react";
import { Button, Card, Field, Input, Toast, Select } from "./ui";
import { runAdminAction } from "./action-client";
import { saveHomepageConfig } from "@/lib/actions/admin";
import type { HomepageConfig } from "@/lib/settings";

export interface PickerArticle {
  id: string;
  title: string;
  status: string;
}

function ArticleMultiPicker({
  label,
  hint,
  articles,
  selected,
  onChange,
  max,
}: {
  label: string;
  hint?: string;
  articles: PickerArticle[];
  selected: string[];
  onChange: (ids: string[]) => void;
  max: number;
}) {
  const remaining = articles.filter((a) => !selected.includes(a.id));
  return (
    <Field label={label} hint={hint}>
      <div className="flex flex-wrap gap-1.5">
        {selected.map((id) => {
          const article = articles.find((a) => a.id === id);
          return (
            <span key={id} className="inline-flex max-w-full items-center gap-1 rounded-full bg-cobalt/10 px-3 py-1 text-xs font-semibold text-cobalt">
              <span className="truncate">{article?.title ?? id}</span>
              <button type="button" onClick={() => onChange(selected.filter((x) => x !== id))} aria-label="Remove">
                <X className="h-3 w-3" />
              </button>
            </span>
          );
        })}
        {selected.length === 0 && <span className="text-xs text-muted">Nothing selected — automatic fallbacks apply.</span>}
      </div>
      {selected.length < max && remaining.length > 0 && (
        <Select
          className="mt-2"
          value=""
          onChange={(e) => {
            if (e.target.value) onChange([...selected, e.target.value]);
          }}
        >
          <option value="">+ Add story…</option>
          {remaining.map((a) => (
            <option key={a.id} value={a.id}>{a.title}</option>
          ))}
        </Select>
      )}
    </Field>
  );
}

export function HomepageManager({
  config,
  published,
  categories,
  microblogs,
  quizzes,
  events,
  videos,
  canManage,
}: {
  config: HomepageConfig;
  published: PickerArticle[];
  categories: Array<{ name: string; slug: string; color: string }>;
  microblogs: PickerArticle[];
  quizzes: PickerArticle[];
  events: PickerArticle[];
  videos: PickerArticle[];
  canManage: boolean;
}) {
  const [form, setForm] = useState(config);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message, tone }), 3500);
  };

  async function save() {
    if (busy) return; // duplicate-submission guard
    const res = await runAdminAction(() => saveHomepageConfig(form), { setBusy, toast: showToast });
    if (!res) return; // response lost — a reload reveals the committed state
    showToast(res.message ?? (res.ok ? "Saved" : "Failed"), res.ok ? "success" : "error");
  }

  const orderedCategories = [...categories].sort((a, b) => {
    const ia = form.categorySlugs.indexOf(a.slug);
    const ib = form.categorySlugs.indexOf(b.slug);
    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <h3 className="mb-1 font-heavy text-lg tracking-tight">Hero</h3>
          <p className="mb-4 text-sm text-muted">The big story at the top of the homepage. Falls back to the latest featured article when empty.</p>
          <Field label="Main featured story">
            <Select value={form.heroArticleId ?? ""} onChange={(e) => setForm((f) => ({ ...f, heroArticleId: e.target.value || null }))}>
              <option value="">Automatic (latest featured / latest story)</option>
              {published.map((a) => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </Select>
          </Field>
          <div className="mt-4">
            <ArticleMultiPicker
              label="Secondary featured stories"
              hint="Shown to the right of the hero (up to 3)."
              articles={published}
              selected={form.secondaryArticleIds}
              onChange={(ids) => setForm((f) => ({ ...f, secondaryArticleIds: ids }))}
              max={4}
            />
          </div>
        </Card>

        <Card>
          <h3 className="mb-1 font-heavy text-lg tracking-tight">Breaking news ticker</h3>
          <p className="mb-4 text-sm text-muted">Pinned stories in the top banner and homepage strip. Falls back to articles flagged Breaking.</p>
          <ArticleMultiPicker
            label="Breaking stories"
            articles={published}
            selected={form.breakingArticleIds}
            onChange={(ids) => setForm((f) => ({ ...f, breakingArticleIds: ids }))}
            max={6}
          />
        </Card>

        <Card>
          <h3 className="mb-1 font-heavy text-lg tracking-tight">Trending ticker</h3>
          <p className="mb-4 text-sm text-muted">Order defines the scroll order. Empty = automatic from engagement data.</p>
          <ArticleMultiPicker
            label="Trending stories"
            articles={published}
            selected={form.trendingArticleIds}
            onChange={(ids) => setForm((f) => ({ ...f, trendingArticleIds: ids }))}
            max={10}
          />
        </Card>

        <Card>
          <h3 className="mb-1 font-heavy text-lg tracking-tight">Popular this week</h3>
          <p className="mb-4 text-sm text-muted">Curate the numbered list. Empty = automatic by views in the last 7 days.</p>
          <ArticleMultiPicker
            label="Pinned popular stories"
            articles={published}
            selected={form.popularOverrideIds}
            onChange={(ids) => setForm((f) => ({ ...f, popularOverrideIds: ids }))}
            max={6}
          />
        </Card>
      </div>

      <Card>
        <h3 className="mb-1 font-heavy text-lg tracking-tight">Category sections</h3>
        <p className="mb-4 text-sm text-muted">Drag-order the homepage category blocks by re-picking in sequence. Empty = CMS display order.</p>
        <ArticleMultiPicker
          label="Section order"
          hint="Pick in the order they should appear."
          articles={categories.map((c) => ({ id: c.slug, title: c.name, status: "" }))}
          selected={form.categorySlugs}
          onChange={(ids) => setForm((f) => ({ ...f, categorySlugs: ids }))}
          max={8}
        />
        <p className="mt-2 text-xs text-muted">Current order: {orderedCategories.map((c) => c.name).join(" → ") || "CMS default order"}</p>
      </Card>

      <Card>
        <h3 className="mb-1 font-heavy text-lg tracking-tight">Quick Reads carousel</h3>
        <p className="mb-4 text-sm text-muted">Order defines the carousel. Empty = newest published microblogs.</p>
        <ArticleMultiPicker
          label="Microblogs"
          articles={microblogs}
          selected={form.microblogIds}
          onChange={(ids) => setForm((f) => ({ ...f, microblogIds: ids }))}
          max={8}
        />
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <h3 className="mb-1 font-heavy text-lg tracking-tight">Playground picks</h3>
          <p className="mb-4 text-sm text-muted">Quizzes shown on the homepage. Empty = newest quizzes.</p>
          <ArticleMultiPicker
            label="Quizzes"
            articles={quizzes}
            selected={form.quizIds}
            onChange={(ids) => setForm((f) => ({ ...f, quizIds: ids }))}
            max={4}
          />
        </Card>

        <Card>
          <h3 className="mb-1 font-heavy text-lg tracking-tight">What&apos;s On picks</h3>
          <p className="mb-4 text-sm text-muted">Events shown on the homepage rail. Empty = next upcoming events.</p>
          <ArticleMultiPicker
            label="Events"
            articles={events}
            selected={form.eventIds}
            onChange={(ids) => setForm((f) => ({ ...f, eventIds: ids }))}
            max={6}
          />
        </Card>

        <Card>
          <h3 className="mb-1 font-heavy text-lg tracking-tight">Watch This picks</h3>
          <p className="mb-4 text-sm text-muted">Videos shown on the homepage rail. Empty = newest videos.</p>
          <ArticleMultiPicker
            label="Videos"
            articles={videos}
            selected={form.videoIds}
            onChange={(ids) => setForm((f) => ({ ...f, videoIds: ids }))}
            max={6}
          />
        </Card>

        <Card>
          <h3 className="mb-1 font-heavy text-lg tracking-tight">Latest feed size</h3>
          <Field label="Articles in The Feed">
            <Input
              type="number"
              min={6}
              max={30}
              value={form.latestLimit}
              onChange={(e) => setForm((f) => ({ ...f, latestLimit: Number(e.target.value) }))}
            />
          </Field>
        </Card>
      </div>

      {canManage ? (
        <div className="sticky bottom-4 z-20">
          <Button onClick={save} loading={busy} className="h-11 px-6 shadow-lg">
            <Save className="h-4 w-4" /> Save homepage configuration
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted">Read-only: editors manage homepage selections.</p>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
