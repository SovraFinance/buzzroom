"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  GripVertical,
  Image as ImageIcon,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Button, Card, Field, Input, Select, Toast } from "./ui";
import { MediaSelectField } from "./media-picker";
import { EditorialSlideshow } from "@/components/public/editorial-slideshow";
import {
  addSlideshowSlide,
  getOrCreateCategorySlideshow,
  getOrCreateHomepageSlideshow,
  removeSlideshowSlide,
  reorderSlideshowSlides,
  updateSlideshowSettings,
  updateSlideshowSlide,
} from "@/lib/actions/slideshows";
import type { SlideshowData } from "@/lib/slideshows";
import { cn } from "@/lib/utils";

export interface AdminSlideRow {
  id: string;
  articleId: string;
  articleTitle: string;
  articleStatus: string;
  categoryName: string;
  categoryColor: string;
  articleCoverMediaId: string | null;
  customTitle: string | null;
  customSubtitle: string | null;
  eyebrow: string | null;
  displayImageMediaId: string | null;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  displayOrder: number;
}

export interface AdminSlideshow {
  id: string;
  placement: "HOMEPAGE" | "CATEGORY";
  categoryId: string | null;
  categoryName: string | null;
  autoplayEnabled: boolean;
  autoplayInterval: number;
  transitionType: "slide" | "fade";
  isActive: boolean;
  slides: AdminSlideRow[];
}

export interface PickerArticle {
  id: string;
  title: string;
  status: string;
  categoryId: string | null;
  coverMediaId: string | null;
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString();
  return local.slice(0, 16);
}

function buildPreview(slideshow: AdminSlideshow, fallbackColor: string): SlideshowData {
  const now = Date.now();
  const slides = slideshow.slides
    .filter((s) => s.isActive)
    .filter((s) => !s.startsAt || new Date(s.startsAt).getTime() <= now)
    .filter((s) => !s.endsAt || new Date(s.endsAt).getTime() > now)
    .map((s) => ({
      slideId: s.id,
      articleId: s.articleId,
      href: `/article/${s.articleId}`,
      title: s.customTitle?.trim() || s.articleTitle,
      subtitle: s.customSubtitle?.trim() || null,
      eyebrow: s.eyebrow?.trim() || null,
      category: { name: s.categoryName, color: s.categoryColor || fallbackColor },
      imageMediaId: s.displayImageMediaId ?? s.articleCoverMediaId,
      imageAlt: s.customTitle?.trim() || s.articleTitle,
      author: { name: "Preview", slug: "" },
      publishedLabel: new Date().toISOString(),
      readingTime: 4,
    }));
  return {
    slideshowId: slideshow.id,
    placement: slideshow.placement,
    categoryId: slideshow.categoryId,
    autoplayEnabled: slideshow.autoplayEnabled,
    autoplayInterval: slideshow.autoplayInterval,
    transitionType: slideshow.transitionType,
    slides,
  };
}

function SlideCard({
  slide,
  index,
  total,
  draggable,
  onDragStart,
  onDragEnter,
  onDragEnd,
  onMove,
  onChanged,
  onRemoved,
}: {
  slide: AdminSlideRow;
  index: number;
  total: number;
  draggable: boolean;
  onDragStart: () => void;
  onDragEnter: () => void;
  onDragEnd: () => void;
  onMove: (dir: -1 | 1) => void;
  onChanged: (patch: Partial<AdminSlideRow>, save: boolean) => Promise<void>;
  onRemoved: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [title, setTitle] = useState(slide.customTitle ?? "");
  const [subtitle, setSubtitle] = useState(slide.customSubtitle ?? "");
  const [eyebrow, setEyebrow] = useState(slide.eyebrow ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(slide.startsAt));
  const [endsAt, setEndsAt] = useState(toLocalInput(slide.endsAt));

  async function save() {
    setBusy(true);
    await onChanged(
      {
        customTitle: title,
        customSubtitle: subtitle,
        eyebrow,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      },
      true,
    );
    setBusy(false);
  }

  return (
    <li
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnter={onDragEnter}
      onDragEnd={onDragEnd}
      className={cn("rounded-2xl border bg-surface", slide.isActive ? "border-line" : "border-dashed border-line opacity-80")}
      data-testid="slideshow-slide-row"
      data-slide-title={slide.customTitle?.trim() || slide.articleTitle}
    >
      <div className="flex items-start gap-3 p-4">
        <span className="mt-1 cursor-grab text-muted" aria-hidden>
          <GripVertical className="h-4 w-4" />
        </span>
        <span className="mt-1 font-heavy text-lg leading-none text-muted">{String(index + 1).padStart(2, "0")}</span>
        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-surface-2">
          {(slide.displayImageMediaId ?? slide.articleCoverMediaId) ? (
            <Image
              src={`/api/media/${slide.displayImageMediaId ?? slide.articleCoverMediaId}`}
              alt=""
              fill
              sizes="96px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <span className="grid h-full place-items-center text-muted" aria-hidden>
              <ImageIcon className="h-4 w-4" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold">
            {slide.customTitle?.trim() || slide.articleTitle}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            <span style={{ color: slide.categoryColor }}>{slide.categoryName}</span>
            {" · "}
            <span className={slide.articleStatus === "PUBLISHED" ? "" : "text-rose-600"}>{slide.articleStatus.toLowerCase()}</span>
            {slide.startsAt && <> · starts {toLocalInput(slide.startsAt).replace("T", " ")}</>}
            {slide.endsAt && <> · ends {toLocalInput(slide.endsAt).replace("T", " ")}</>}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => void onChanged({ isActive: !slide.isActive }, true)}
            title={slide.isActive ? "Active — click to disable" : "Disabled — click to enable"}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide transition-colors",
              slide.isActive ? "bg-emerald-500/15 text-emerald-600" : "bg-surface-2 text-muted",
            )}
          >
            {slide.isActive ? "Active" : "Off"}
          </button>
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move ${slide.customTitle?.trim() || slide.articleTitle} up`}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-30"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label={`Move ${slide.customTitle?.trim() || slide.articleTitle} down`}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-30"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
          <Button variant="ghost" onClick={() => setOpen((o) => !o)} className="text-xs">
            {open ? "Close" : "Edit"}
          </Button>
          {confirming ? (
            <span className="flex items-center gap-1">
              <Button
                variant="ghost"
                className="text-rose-600"
                loading={busy}
                onClick={async () => {
                  setBusy(true);
                  await onRemoved();
                  setBusy(false);
                }}
              >
                Confirm
              </Button>
              <button type="button" onClick={() => setConfirming(false)} className="rounded-lg p-2 text-muted hover:bg-surface-2" aria-label="Cancel removal">
                <X className="h-4 w-4" />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label={`Remove ${slide.customTitle?.trim() || slide.articleTitle} from the slideshow`}
              className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="border-t border-line p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Field label="Custom headline" hint="Leave empty to use the article title">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder={slide.articleTitle} />
            </Field>
            <Field label="Eyebrow" hint="Optional kicker above the headline">
              <Input value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} maxLength={60} placeholder="Big read" />
            </Field>
            <Field label="Custom subtitle" hint="Leave empty to use the article excerpt">
              <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={300} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts at" hint="Optional schedule">
                <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
              </Field>
              <Field label="Ends at" hint="Slide hides after this moment">
                <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
              </Field>
            </div>
          </div>
          <div className="mt-3">
            <MediaSelectField
              label="Custom display image"
              hint="Optional — falls back to the article cover"
              value={slide.displayImageMediaId}
              kind="IMAGE"
              onChange={(asset) => void onChanged({ displayImageMediaId: asset?.id ?? null }, true)}
            />
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={save} loading={busy}>
              <Save className="h-4 w-4" /> Save slide
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

export function SlideshowManager({
  homepage,
  categoryMap,
  categories,
  articles,
}: {
  homepage: AdminSlideshow | null;
  categoryMap: Record<string, AdminSlideshow>;
  categories: Array<{ id: string; name: string; slug: string; color: string }>;
  articles: PickerArticle[];
}) {
  // the selected tab survives the post-save reload via ?tab= — read it after mount
  // (a render-time window read would cause a server/client hydration mismatch)
  const [tab, setTabState] = useState<string>("homepage");
  const [toast, setToastState] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [busy, setBusy] = useState(false);
  const [addId, setAddId] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // local editable copies
  const [homepageState, setHomepageState] = useState<AdminSlideshow | null>(homepage);
  const [categoryState, setCategoryState] = useState<Record<string, AdminSlideshow>>(categoryMap);
  const [creating, setCreating] = useState(false);

  const tabRestored = useRef(false);
  useEffect(() => {
    if (tabRestored.current) return;
    tabRestored.current = true;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && (t === "homepage" || categoryMap[t])) setTabState(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setTab(next: string) {
    setTabState(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url.toString());
  }

  function showToast(message: string, tone: "success" | "error" = "success") {
    setToastState({ message, tone });
    setTimeout(() => setToastState({ message: "", tone }), 3500);
  }

  /** Server data changed — reload so the manager is rebuilt from fresh props. */
  function refreshAfterChange() {
    setTimeout(() => window.location.reload(), 600);
  }

  const current: AdminSlideshow | null = tab === "homepage" ? homepageState : categoryState[tab] ?? null;
  const accentColor = tab === "homepage" ? "#7657FF" : categories.find((c) => c.id === tab)?.color ?? "#7657FF";

  const eligibleArticles = useMemo(() => {
    if (tab === "homepage") return articles.filter((a) => a.status === "PUBLISHED");
    return articles.filter((a) => a.status === "PUBLISHED" && a.categoryId === tab);
  }, [articles, tab]);
  const usedIds = new Set(current?.slides.map((s) => s.articleId) ?? []);
  const remainingArticles = eligibleArticles.filter((a) => !usedIds.has(a.id));

  async function ensureSlideshowForTab(): Promise<string | null> {
    const res = tab === "homepage"
      ? await getOrCreateHomepageSlideshow()
      : await getOrCreateCategorySlideshow(tab);
    if (!res.ok || !res.data) {
      showToast(res.message ?? "Could not open the slideshow", "error");
      return null;
    }
    refreshAfterChange();
    return res.data.id;
  }

  async function addSlide() {
    if (!addId) return;
    const article = eligibleArticles.find((a) => a.id === addId);
    if (!article) return;
    setBusy(true);
    const slideshowId = current?.id ?? (await ensureSlideshowForTab());
    if (!slideshowId) {
      setBusy(false);
      return;
    }
    const res = await addSlideshowSlide(slideshowId, { articleId: addId });
    setBusy(false);
    if (!res.ok || !res.data) {
      showToast(res.message ?? "Could not add the slide", "error");
      return;
    }
    // append from the action response — no reload, no toast races
    const row: AdminSlideRow = {
      id: res.data.id,
      articleId: article.id,
      articleTitle: article.title,
      articleStatus: article.status,
      categoryName: categories.find((c) => c.id === article.categoryId)?.name ?? "",
      categoryColor: categories.find((c) => c.id === article.categoryId)?.color ?? accentColor,
      articleCoverMediaId: article.coverMediaId,
      customTitle: null,
      customSubtitle: null,
      eyebrow: null,
      displayImageMediaId: null,
      isActive: true,
      startsAt: null,
      endsAt: null,
      displayOrder: current?.slides.length ?? 0,
    };
    if (current) {
      const next = { ...current, slides: [...current.slides, row] };
      if (tab === "homepage") setHomepageState(next);
      else setCategoryState({ ...categoryState, [tab]: next });
    }
    setAddId("");
    showToast("Slide added");
  }

  async function changeSlide(slideId: string, patch: Partial<AdminSlideRow>, persist: boolean) {
    if (!current) return;
    const next = { ...current, slides: current.slides.map((s) => (s.id === slideId ? { ...s, ...patch } : s)) };
    if (tab === "homepage") setHomepageState(next);
    else setCategoryState({ ...categoryState, [tab]: next });
    if (!persist) return;
    const res = await updateSlideshowSlide(slideId, {
      ...(patch.customTitle !== undefined ? { customTitle: patch.customTitle } : {}),
      ...(patch.customSubtitle !== undefined ? { customSubtitle: patch.customSubtitle } : {}),
      ...(patch.eyebrow !== undefined ? { eyebrow: patch.eyebrow } : {}),
      ...(patch.displayImageMediaId !== undefined ? { displayImageMediaId: patch.displayImageMediaId } : {}),
      ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
      ...(patch.startsAt !== undefined ? { startsAt: patch.startsAt } : {}),
      ...(patch.endsAt !== undefined ? { endsAt: patch.endsAt } : {}),
    });
    if (!res.ok) showToast(res.message ?? "Could not save the slide", "error");
    else showToast("Slide saved");
  }

  async function removeSlide(slideId: string) {
    const res = await removeSlideshowSlide(slideId);
    if (!res.ok) {
      showToast(res.message ?? "Could not remove the slide", "error");
      return;
    }
    showToast("Slide removed");
    if (current) {
      const next = { ...current, slides: current.slides.filter((s) => s.id !== slideId) };
      if (tab === "homepage") setHomepageState(next);
      else setCategoryState({ ...categoryState, [tab]: next });
    }
  }

  function moveSlide(from: number, dir: -1 | 1) {
    if (!current) return;
    const to = from + dir;
    if (to < 0 || to >= current.slides.length) return;
    const slides = [...current.slides];
    const [row] = slides.splice(from, 1);
    slides.splice(to, 0, row);
    const next = { ...current, slides };
    if (tab === "homepage") setHomepageState(next);
    else setCategoryState({ ...categoryState, [tab]: next });
  }

  async function saveOrder() {
    if (!current) return;
    setBusy(true);
    const res = await reorderSlideshowSlides({ slideshowId: current.id, slideIds: current.slides.map((s) => s.id) });
    setBusy(false);
    if (!res.ok) showToast(res.message ?? "Could not save the order", "error");
    else showToast("Slideshow order saved");
  }

  async function saveSettings(patch: Partial<Pick<AdminSlideshow, "autoplayEnabled" | "autoplayInterval" | "transitionType" | "isActive">>) {
    if (!current) return;
    setBusy(true);
    const merged = {
      autoplayEnabled: patch.autoplayEnabled ?? current.autoplayEnabled,
      autoplayInterval: patch.autoplayInterval ?? current.autoplayInterval,
      transitionType: patch.transitionType ?? current.transitionType,
      isActive: patch.isActive ?? current.isActive,
    };
    const res = await updateSlideshowSettings(current.id, merged);
    setBusy(false);
    if (!res.ok) showToast(res.message ?? "Could not save the settings", "error");
    else showToast(res.message ?? "Slideshow settings saved");
  }

  const previewData = current ? buildPreview(current, accentColor) : null;

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Slideshow placements">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "homepage"}
          onClick={() => setTab("homepage")}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-bold transition-colors",
            tab === "homepage" ? "bg-purple text-white" : "border border-line hover:border-purple hover:text-purple",
          )}
        >
          Homepage
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={tab === c.id}
            onClick={() => setTab(c.id)}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors",
              tab === c.id ? "text-white" : "border border-line hover:text-fg",
            )}
            style={tab === c.id ? { backgroundColor: c.color } : undefined}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tab === c.id ? "rgba(255,255,255,.8)" : c.color }} />
            {c.name}
          </button>
        ))}
      </div>

      {!current ? (
        <Card className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="font-display text-lg font-bold">
            {tab === "homepage" ? "The homepage has no slideshow yet." : `No slideshow for ${categories.find((c) => c.id === tab)?.name} yet.`}
          </p>
          <p className="max-w-md text-sm text-muted">
            Create one to feature stories in an automatic editorial hero. You can add published articles, reorder them, and schedule slides.
          </p>
          <Button
            loading={creating}
            onClick={async () => {
              setCreating(true);
              const id = await ensureSlideshowForTab();
              setCreating(false);
              if (id) showToast("Slideshow created — add your first slide.");
            }}
          >
            <Plus className="h-4 w-4" /> Create {tab === "homepage" ? "homepage" : "category"} slideshow
          </Button>
        </Card>
      ) : (
        <>
          {/* Settings */}
          <Card>
            <div className="flex flex-wrap items-end gap-4">
              <Field label="Visible on the site">
                <Select value={current.isActive ? "on" : "off"} onChange={(e) => void saveSettings({ isActive: e.target.value === "on" })}>
                  <option value="on">Shown publicly</option>
                  <option value="off">Hidden</option>
                </Select>
              </Field>
              <Field label="Autoplay">
                <Select
                  value={current.autoplayEnabled ? "on" : "off"}
                  onChange={(e) => void saveSettings({ autoplayEnabled: e.target.value === "on" })}
                >
                  <option value="on">Automatic (5s default)</option>
                  <option value="off">Manual only</option>
                </Select>
              </Field>
              <Field label="Interval (seconds)">
                <Input
                  type="number"
                  min={3}
                  max={15}
                  defaultValue={current.autoplayInterval}
                  onBlur={(e) => {
                    const v = Number(e.target.value);
                    if (v !== current.autoplayInterval) void saveSettings({ autoplayInterval: v });
                  }}
                  className="w-24"
                />
              </Field>
              <Field label="Transition">
                <Select value={current.transitionType} onChange={(e) => void saveSettings({ transitionType: e.target.value as "slide" | "fade" })}>
                  <option value="slide">Slide</option>
                  <option value="fade">Fade</option>
                </Select>
              </Field>
              <div className="ml-auto flex gap-2">
                <Button variant="ghost" onClick={() => setShowPreview((p) => !p)}>
                  <Eye className="h-4 w-4" /> {showPreview ? "Hide preview" : "Preview"}
                </Button>
                <Button variant="ghost" onClick={() => void saveOrder()} loading={busy}>
                  <Save className="h-4 w-4" /> Save order
                </Button>
              </div>
            </div>
          </Card>

          {/* Unpublished-config preview using the public component */}
          {showPreview && previewData && (
            <Card className="overflow-x-auto">
              {previewData.slides.length > 0 ? (
                <EditorialSlideshow
                  data={previewData}
                  className="min-h-[380px]"
                  sizes="(max-width: 768px) 100vw, 70vw"
                />
              ) : (
                <p className="py-10 text-center text-sm text-muted">No eligible slides to preview.</p>
              )}
              <p className="mt-3 text-xs text-muted">
                Live preview with the current draft settings — the public page shows it once saved.{" "}
                <Link href={tab === "homepage" ? "/" : `/category/${categories.find((c) => c.id === tab)?.slug}`} target="_blank" className="font-semibold text-purple">
                  Open the public page <span aria-hidden>↗</span>
                </Link>
              </p>
            </Card>
          )}

          {/* Slides list */}
          <Card className="overflow-visible p-0">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-heavy text-lg">
                Slides <span className="text-muted">({current.slides.length})</span>
              </p>
              <p className="text-xs text-muted">Drag the grip handle or use the arrows to reorder.</p>
            </div>
            {current.slides.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted">No slides yet — add the first story below.</p>
            ) : (
              <ul className="divide-y divide-line" onDragEnd={() => setDragIndex(null)}>
                {current.slides.map((slide, i) => (
                  <SlideCard
                    key={slide.id}
                    slide={slide}
                    index={i}
                    total={current.slides.length}
                    draggable
                    onDragStart={() => setDragIndex(i)}
                    onDragEnter={() => {
                      if (dragIndex !== null && dragIndex !== i) {
                        // live reorder while dragging
                        moveSlide(dragIndex, i > dragIndex ? 1 : -1);
                        setDragIndex(i);
                      }
                    }}
                    onDragEnd={() => setDragIndex(null)}
                    onMove={(dir) => moveSlide(i, dir)}
                    onChanged={(patch, save) => changeSlide(slide.id, patch, save)}
                    onRemoved={() => removeSlide(slide.id)}
                  />
                ))}
              </ul>
            )}
          </Card>

          {/* Add slide */}
          <Card>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1">
                <Field label={tab === "homepage" ? "Add a published story" : `Add a published ${categories.find((c) => c.id === tab)?.name} story`} hint="Only published articles from this category can be added.">
                  <Select value={addId} onChange={(e) => setAddId(e.target.value)}>
                    <option value="">Choose an article…</option>
                    {remainingArticles.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Button onClick={addSlide} loading={busy} disabled={!addId}>
                <Plus className="h-4 w-4" /> Add slide
              </Button>
            </div>
          </Card>
        </>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
