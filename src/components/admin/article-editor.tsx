"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import ImageExtension from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Youtube from "@tiptap/extension-youtube";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "next/image";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  Quote,
  Minus,
  Link2,
  ImagePlus,
  Video as VideoEmbedIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Undo2,
  Redo2,
  Save,
  Eye,
  Rocket,
  CalendarClock,
  Archive,
  Send,
  CheckCircle2,
  MessageSquareWarning,
  X,
  LoaderCircle,
  ExternalLink,
} from "lucide-react";
import { Button, Field, Input, Select, Textarea, StatusBadge, Toast, Card } from "./ui";
import { MediaPicker, MediaSelectField, type MediaAssetDTO } from "./media-picker";
import { cn, slugify, htmlToPlainText, countWords, readingTimeMinutes } from "@/lib/utils";
import type { ActionResult } from "@/lib/actions/articles";
import {
  createArticle,
  updateArticle,
  submitForReview,
  approveArticle,
  requestRevisions,
  publishArticle,
  scheduleArticle,
  unpublishArticle,
  archiveArticle,
} from "@/lib/actions/articles";

export interface EditorCategory {
  id: string;
  name: string;
  color: string;
}
export interface EditorAuthor {
  id: string;
  name: string;
  position: string | null;
}
export interface EditorTag {
  id: string;
  name: string;
}
export interface EditorArticle {
  id: string | null;
  title: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  content: string;
  coverMediaId: string | null;
  coverCaption: string;
  socialMediaId: string | null;
  seoTitle: string;
  seoDescription: string;
  categoryId: string;
  authorId: string;
  tagIds: string[];
  isFeatured: boolean;
  isBreaking: boolean;
  status: string;
  reviewNote: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
}

export interface EditorPermissions {
  canEditAny: boolean;
  canSubmit: boolean;
  canReview: boolean;
  canPublish: boolean;
  canArchive: boolean;
  canUnpublish: boolean;
}

type SaveState = "saved" | "dirty" | "saving" | "error";

export function ArticleEditor({
  article,
  categories,
  authors,
  tags,
  permissions,
  canPickAuthor,
}: {
  article: EditorArticle;
  categories: EditorCategory[];
  authors: EditorAuthor[];
  tags: EditorTag[];
  permissions: EditorPermissions;
  canPickAuthor: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState(article);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [tagQuery, setTagQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date(Date.now() + 3600_000);
    d.setMinutes(0, 0, 0);
    return article.scheduledAt ? new Date(article.scheduledAt).toISOString().slice(0, 16) : d.toISOString().slice(0, 16);
  });
  const [revisionNote, setRevisionNote] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const isFirstRender = useRef(true);
  const createdIdRef = useRef<string | null>(null);
  const currentId = article.id ?? createdIdRef.current;
  // single-flight guard: never run two createArticle calls concurrently
  // (autosave + manual Save can otherwise both race past createdIdRef)
  const inFlightCreate = useRef<Promise<{ ok: boolean; id?: string }> | null>(null);

  const showToast = useCallback((message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone }), 3500);
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] } }),
      Underline,
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } }),
      ImageExtension.configure({ allowBase64: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Youtube.configure({ controls: true, nocookie: true }),
      Placeholder.configure({ placeholder: "Write the story of the day…" }),
    ],
    content: article.content || "<p></p>",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "editorial-body tiptap min-h-[420px] w-full max-w-[760px] mx-auto px-6 py-10 outline-none",
      },
    },
    onUpdate: () => {
      setSaveState("dirty");
    },
  });

  const currentHtml = editor?.getHTML() ?? form.content;
  const plain = useMemo(() => htmlToPlainText(currentHtml), [currentHtml]);
  const words = countWords(plain);
  const readMins = readingTimeMinutes(plain);

  const buildPayload = useCallback(
    () => ({
      title: form.title,
      slug: form.slug || slugify(form.title),
      subtitle: form.subtitle || null,
      excerpt: form.excerpt || null,
      content: editor?.getHTML() ?? form.content,
      coverMediaId: form.coverMediaId,
      coverCaption: form.coverCaption || null,
      socialMediaId: form.socialMediaId,
      seoTitle: form.seoTitle || null,
      seoDescription: form.seoDescription || null,
      categoryId: form.categoryId,
      authorId: form.authorId,
      tagIds: form.tagIds,
      isFeatured: form.isFeatured,
      isBreaking: form.isBreaking,
    }),
    [form, editor],
  );

  const persist = useCallback(
    async (silent = false): Promise<{ ok: boolean; id?: string }> => {
      if (!form.title.trim()) {
        if (!silent) showToast("Give the story a title first", "error");
        return { ok: false };
      }
      // if an initial creation is already in flight, join it instead of duplicating
      if (!article.id && !createdIdRef.current && inFlightCreate.current) {
        const result = await inFlightCreate.current;
        setSaveState("saved");
        if (!silent) showToast("Saved");
        return { ok: result.ok, id: createdIdRef.current ?? undefined };
      }
      setSaveState("saving");
      let result: ActionResult<{ id: string; slug: string }>;
      const payload = buildPayload();
      const id = article.id ?? createdIdRef.current;
      if (id) {
        try {
          result = await updateArticle(id, payload);
        } catch {
          // lost response — the editor session must survive; autosave and manual
          // save will retry, and the save state shows the failure honestly
          setFieldErrors({});
          setSaveState("error");
          showToast("The request didn't complete — the draft may still have been saved. Try again.", "error");
          return { ok: false };
        }
      } else {
        const creation = createArticle(payload)
          .then((r) => {
            if (r.ok && r.data?.id) createdIdRef.current = r.data.id;
            return r;
          })
          .catch(() => ({ ok: false, message: "Create failed" }) as ActionResult<{ id: string; slug: string }>);
        inFlightCreate.current = creation;
        result = await creation;
        inFlightCreate.current = null;
      }
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setSaveState("error");
        showToast(result.message ?? "Save failed", "error");
        return { ok: false };
      }
      setFieldErrors({});
      setSaveState("saved");
      if (!silent) showToast(result.message ?? "Saved");
      if (!article.id && result.data?.id) {
        // replace state so autosave targets the created article
        window.history.replaceState(null, "", `/admin/articles/${result.data.id}`);
        router.refresh();
        return { ok: true, id: result.data.id };
      }
      return { ok: true, id: article.id ?? createdIdRef.current ?? undefined };
    },
    [article.id, buildPayload, form.title, router, showToast],
  );

  // Mark dirty when any form field changes (title, meta, flags…) — enables autosave
  const formMounted = useRef(false);
  useEffect(() => {
    if (!formMounted.current) {
      formMounted.current = true;
      return;
    }
    setSaveState((s) => (s === "saving" ? s : "dirty"));
  }, [form]);

  // Autosave (debounced)
  useEffect(() => {
    if (saveState !== "dirty" || !form.title.trim()) return;
    const t = setTimeout(() => void persist(true), 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveState, form]);

  // Unsaved changes warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (saveState === "dirty" || saveState === "saving") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [saveState]);

  // Warn on internal navigation
  useEffect(() => {
    isFirstRender.current = false;
    const handler = () => {
      if (saveState === "dirty") {
        const confirmLeave = window.confirm("You have unsaved changes. Leave anyway?");
        if (!confirmLeave) {
          history.pushState(null, "", location.href);
        }
      }
    };
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, [saveState]);

  if (!editor) {
    return <div className="p-10 text-center text-muted">Loading editor…</div>;
  }

  // ------------------------------------------------------------------ toolbar
  const btn = (active: boolean) =>
    cn(
      "grid h-8 w-8 place-items-center rounded-lg transition-colors",
      active ? "bg-accent text-white" : "text-muted hover:bg-surface-2 hover:text-fg",
    );

  const addImageFromPicker = (asset: MediaAssetDTO) => {    editor.chain().focus().setImage({ src: asset.url, alt: asset.alt ?? asset.originalName, title: asset.caption ?? undefined }).run();
  };

  const addVideoEmbed = () => {
    const url = window.prompt("Paste a YouTube URL:");
    if (url) {
      editor.commands.setYoutubeVideo({ src: url });
    }
  };

  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL (leave empty to remove):", prev ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  async function runAction(name: string, fn: () => Promise<ActionResult>) {
    setActionLoading(name);
    const res = await fn();
    setActionLoading("");
    showToast(res.message ?? (res.ok ? "Done" : "Action failed"), res.ok ? "success" : "error");
    if (res.ok) {
      setSaveState("saved");
      router.refresh();
    }
  }

  const statusActions = () => {
    const s = form.status;
    const isMine = true; // server enforces ownership
    return (
      <div className="flex flex-col gap-2">
        {/* Workflow row 1 */}
        {(s === "DRAFT" && permissions.canSubmit && isMine) || s === "PENDING_REVIEW" ? (
          s === "DRAFT" && permissions.canSubmit ? (
            <Button variant="secondary" className="justify-center" loading={actionLoading === "submit"} onClick={() => void persist().then(async (r) => { if (r.ok) await runAction("submit", () => submitForReview(r.id!)); })}>
              <Send className="h-4 w-4" /> Submit for review
            </Button>
          ) : null
        ) : null}
        {s === "PENDING_REVIEW" && permissions.canReview && (
          <>
            <Button variant="success" className="justify-center" loading={actionLoading === "approve"} onClick={() => runAction("approve", () => approveArticle(currentId!))}>
              <CheckCircle2 className="h-4 w-4" /> Approve
            </Button>
            <details className="rounded-xl border border-line p-3">
              <summary className="cursor-pointer text-sm font-semibold text-muted">Request revisions…</summary>
              <Textarea
                className="mt-2"
                rows={3}
                placeholder="What should the author change?"
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
              />
              <Button
                variant="outline"
                className="mt-2 w-full justify-center"
                loading={actionLoading === "revise"}
                onClick={() => runAction("revise", () => requestRevisions(currentId!, revisionNote))}
              >
                <MessageSquareWarning className="h-4 w-4" /> Send back with note
              </Button>
            </details>
          </>
        )}
        {(s === "APPROVED" || s === "DRAFT" || s === "PENDING_REVIEW" || s === "SCHEDULED" || s === "ARCHIVED" || s === "PUBLISHED") && permissions.canPublish && (
          <>
            <Button className="justify-center" loading={actionLoading === "publish"} onClick={() => void persist().then(async (r) => { if (r.ok) await runAction("publish", () => publishArticle(r.id!)); })}>
              <Rocket className="h-4 w-4" /> {s === "PUBLISHED" ? "Republish live" : "Publish now"}
            </Button>
            <details className="rounded-xl border border-line p-3">
              <summary className="cursor-pointer text-sm font-semibold text-muted">
                <CalendarClock className="mr-1 inline h-4 w-4" /> Schedule publication…
              </summary>
              <Input type="datetime-local" className="mt-2" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
              <Button
                variant="secondary"
                className="mt-2 w-full justify-center"
                loading={actionLoading === "schedule"}
                onClick={() => void persist().then(async (r) => { if (r.ok) await runAction("schedule", () => scheduleArticle(r.id!, new Date(scheduledAt).toISOString())); })}
              >
                Schedule
              </Button>
            </details>
          </>
        )}
        {s === "PUBLISHED" && permissions.canUnpublish && (
          <Button variant="outline" className="justify-center" loading={actionLoading === "unpublish"} onClick={() => runAction("unpublish", () => unpublishArticle(currentId!))}>
            <X className="h-4 w-4" /> Unpublish (back to draft)
          </Button>
        )}
        {permissions.canArchive && s !== "ARCHIVED" && (
          <Button variant="ghost" className="justify-center" loading={actionLoading === "archive"} onClick={() => runAction("archive", () => archiveArticle(currentId!))}>
            <Archive className="h-4 w-4" /> Archive
          </Button>
        )}
      </div>
    );
  };

  const availableTags = tags.filter((t) => !form.tagIds.includes(t.id) && (tagQuery ? t.name.toLowerCase().includes(tagQuery.toLowerCase()) : true));

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
      {/* ------------------------------------------------------------ main */}
      <div>
        {/* Top bar */}
        <div className="sticky top-20 z-30 mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface/95 px-4 py-3 backdrop-blur">
          <StatusBadge status={form.status} />
          <span className="text-xs text-muted">
            {saveState === "saved" && "All changes saved"}
            {saveState === "dirty" && "Unsaved changes…"}
            {saveState === "saving" && <span className="inline-flex items-center gap-1"><LoaderCircle className="h-3 w-3 animate-spin" /> Saving…</span>}
            {saveState === "error" && "Save failed — check errors"}
          </span>
          <span className="ml-auto text-xs text-muted">
            {words} words · {readMins} min read
          </span>
          <Button variant="outline" onClick={() => setPreviewOpen(true)}>
            <Eye className="h-4 w-4" /> Preview
          </Button>
          <Button loading={saveState === "saving"} onClick={() => void persist()}>
            <Save className="h-4 w-4" /> Save
          </Button>
        </div>

        {form.reviewNote && (
          <div className="mb-4 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            <strong>Editor note:</strong> {form.reviewNote}
          </div>
        )}

        {/* Title area */}
        <div className="rounded-2xl border border-line bg-surface px-6 py-8">
          <input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Headline that stops the scroll…"
            className="w-full bg-transparent font-heavy text-3xl leading-tight tracking-tight outline-none placeholder:text-muted/50 sm:text-4xl"
          />
          <input
            value={form.subtitle}
            onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
            placeholder="Subtitle / deck (optional)"
            className="mt-4 w-full bg-transparent font-display text-lg text-muted outline-none placeholder:text-muted/50"
          />

          {/* Toolbar */}
          <div className="mt-6 flex flex-wrap items-center gap-1 rounded-xl border border-line bg-bg px-2 py-1.5" role="toolbar" aria-label="Formatting">
            <button type="button" onClick={() => editor.chain().focus().undo().run()} className={btn(false)} aria-label="Undo"><Undo2 className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().redo().run()} className={btn(false)} aria-label="Redo"><Redo2 className="h-4 w-4" /></button>
            <span className="mx-1 h-5 w-px bg-line" />
            <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={btn(editor.isActive("heading", { level: 2 }))} aria-label="Heading 2"><Heading2 className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={btn(editor.isActive("heading", { level: 3 }))} aria-label="Heading 3"><Heading3 className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()} className={btn(editor.isActive("heading", { level: 4 }))} aria-label="Heading 4"><Heading4 className="h-4 w-4" /></button>
            <span className="mx-1 h-5 w-px bg-line" />
            <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={btn(editor.isActive("bold"))} aria-label="Bold"><Bold className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={btn(editor.isActive("italic"))} aria-label="Italic"><Italic className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} className={btn(editor.isActive("underline"))} aria-label="Underline"><UnderlineIcon className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} className={btn(editor.isActive("strike"))} aria-label="Strikethrough"><Strikethrough className="h-4 w-4" /></button>
            <span className="mx-1 h-5 w-px bg-line" />
            <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={btn(editor.isActive("bulletList"))} aria-label="Bullet list"><List className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={btn(editor.isActive("orderedList"))} aria-label="Numbered list"><ListOrdered className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={btn(editor.isActive("blockquote"))} aria-label="Quote"><Quote className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().setHorizontalRule().run()} className={btn(false)} aria-label="Divider"><Minus className="h-4 w-4" /></button>
            <span className="mx-1 h-5 w-px bg-line" />
            <button type="button" onClick={setLink} className={btn(editor.isActive("link"))} aria-label="Link"><Link2 className="h-4 w-4" /></button>
            <button type="button" onClick={() => setPickerOpen(true)} className={btn(false)} aria-label="Insert image"><ImagePlus className="h-4 w-4" /></button>
            <button type="button" onClick={addVideoEmbed} className={btn(editor.isActive("youtube"))} aria-label="Embed video"><VideoEmbedIcon className="h-4 w-4" /></button>
            <span className="mx-1 h-5 w-px bg-line" />
            <button type="button" onClick={() => editor.chain().focus().setTextAlign("left").run()} className={btn(editor.isActive({ textAlign: "left" }))} aria-label="Align left"><AlignLeft className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().setTextAlign("center").run()} className={btn(editor.isActive({ textAlign: "center" }))} aria-label="Align center"><AlignCenter className="h-4 w-4" /></button>
            <button type="button" onClick={() => editor.chain().focus().setTextAlign("right").run()} className={btn(editor.isActive({ textAlign: "right" }))} aria-label="Align right"><AlignRight className="h-4 w-4" /></button>
          </div>

          <div className="mt-2 border-t border-line pt-2">
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>

      {/* ---------------------------------------------------------- sidebar */}
      <aside className="space-y-4">
        <Card>
          <h3 className="mb-4 font-heavy text-base tracking-tight">Workflow</h3>
          {statusActions()}
          {form.publishedAt && (
            <p className="mt-3 text-xs text-muted">Published {new Date(form.publishedAt).toLocaleString()}</p>
          )}
        </Card>

        <Card>
          <h3 className="mb-4 font-heavy text-base tracking-tight">Meta</h3>
          <div className="space-y-4">
            <Field label="Slug" error={fieldErrors.slug} hint="Auto-generated from the title — edit freely">
              <div className="flex items-center gap-2">
                <Input
                  data-testid="slug-input"
                  value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                  placeholder={slugify(form.title || "url-slug")}
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setForm((f) => ({ ...f, slug: slugify(f.title) }))}
                  title="Regenerate from title"
                >
                  ↻
                </Button>
              </div>
            </Field>
            <Field label="Category" error={fieldErrors.categoryId}>
              <Select value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}>
                <option value="">Select category…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Author">
              <Select value={form.authorId} disabled={!canPickAuthor} onChange={(e) => setForm((f) => ({ ...f, authorId: e.target.value }))}>
                {!canPickAuthor ? (
                  <option value={form.authorId}>{authors.find((a) => a.id === form.authorId)?.name ?? "— own profile —"}</option>
                ) : (
                  <>
                    <option value="">Select author…</option>
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}{a.position ? ` — ${a.position}` : ""}</option>
                    ))}
                  </>
                )}
              </Select>
            </Field>
            <Field label="Tags" hint="Type to filter, click to add">
              <Input value={tagQuery} onChange={(e) => setTagQuery(e.target.value)} placeholder="Filter tags…" />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {form.tagIds.map((id) => {
                  const tag = tags.find((t) => t.id === id);
                  return (
                    <span key={id} className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">
                      #{tag?.name ?? id}
                      <button type="button" onClick={() => setForm((f) => ({ ...f, tagIds: f.tagIds.filter((x) => x !== id) }))} aria-label={`Remove ${tag?.name}`}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
              {availableTags.length > 0 && (
                <div className="mt-2 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto scroll-slim">
                  {availableTags.slice(0, 20).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, tagIds: [...f.tagIds, t.id] }))}
                      className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold hover:border-accent hover:text-accent"
                    >
                      +#{t.name}
                    </button>
                  ))}
                </div>
              )}
            </Field>
            <Field label="Excerpt" error={fieldErrors.excerpt} hint="Used on cards & previews (max 500 chars)">
              <Textarea rows={3} value={form.excerpt} onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))} />
            </Field>
          </div>
        </Card>

        <Card>
          <h3 className="mb-4 font-heavy text-base tracking-tight">Cover image</h3>
          <MediaSelectField
            label="Cover"
            value={form.coverMediaId}
            onChange={(asset) => setForm((f) => ({ ...f, coverMediaId: asset?.id ?? null }))}
            hint="Recommended: 1600×900 or larger"
          />
          <Field label="Image caption" className="mt-4">
            <Input value={form.coverCaption} onChange={(e) => setForm((f) => ({ ...f, coverCaption: e.target.value }))} placeholder="Photo: …" />
          </Field>
        </Card>

        <Card>
          <h3 className="mb-4 font-heavy text-base tracking-tight">Editorial flags</h3>
          <label className="flex cursor-pointer items-center justify-between py-2">
            <span className="text-sm font-semibold">Featured story</span>
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
          </label>
          <label className="flex cursor-pointer items-center justify-between py-2">
            <span className="text-sm font-semibold">Breaking news</span>
            <input type="checkbox" checked={form.isBreaking} onChange={(e) => setForm((f) => ({ ...f, isBreaking: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
          </label>
        </Card>

        <Card>
          <h3 className="mb-4 font-heavy text-base tracking-tight">SEO</h3>
          <div className="space-y-4">
            <Field label="SEO title" hint={`${form.seoTitle.length}/70`}>
              <Input value={form.seoTitle} maxLength={70} onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))} />
            </Field>
            <Field label="SEO description" hint={`${form.seoDescription.length}/200`}>
              <Textarea rows={3} maxLength={200} value={form.seoDescription} onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))} />
            </Field>
            <MediaSelectField
              label="Social sharing image"
              value={form.socialMediaId}
              onChange={(asset) => setForm((f) => ({ ...f, socialMediaId: asset?.id ?? null }))}
            />
          </div>
        </Card>

        {form.status === "PUBLISHED" && article.id && form.slug && (
          <a href={`/article/${form.slug}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold hover:border-accent hover:text-accent">
            View live article <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </aside>

      {/* Media picker for inline images */}
      <MediaPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={addImageFromPicker} kind="IMAGE" title="Insert image" />

      {/* Preview modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-[85] overflow-y-auto p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Article preview">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setPreviewOpen(false)} aria-label="Close preview" />
          <div className="relative mx-auto max-w-3xl rounded-3xl bg-bg p-8 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">Preview</span>
              <button onClick={() => setPreviewOpen(false)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">{categories.find((c) => c.id === form.categoryId)?.name ?? "Uncategorized"}</p>
            <h1 className="mt-3 font-heavy text-4xl leading-tight tracking-tight">{form.title}</h1>
            {form.subtitle && <p className="mt-4 font-display text-xl text-muted">{form.subtitle}</p>}
            {form.coverMediaId && (
              <div className="relative mt-6 aspect-video overflow-hidden rounded-2xl">
                <Image src={`/api/media/${form.coverMediaId}`} alt={form.coverCaption} fill sizes="768px" unoptimized className="object-cover" />
              </div>
            )}
            <div className="editorial-body mt-8" dangerouslySetInnerHTML={{ __html: editor.getHTML() }} />
          </div>
        </div>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
