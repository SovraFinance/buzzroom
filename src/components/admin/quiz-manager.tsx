"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, X, Send, Eye, GripVertical, ArrowUp, ArrowDown, HelpCircle } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Toast, StatusBadge, Select } from "./ui";
import { MediaSelectField, type MediaAssetDTO } from "./media-picker";
import { slugify } from "@/lib/utils";
import { createQuiz, updateQuiz, publishQuiz, unpublishQuiz, deleteQuiz } from "@/lib/actions/experiences";

export interface QuizRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  kind: "PERSONALITY" | "KNOWLEDGE";
  coverMediaId: string | null;
  isFeatured: boolean;
  questionCount: number;
  attemptCount: number;
}

interface EditorQuestion {
  prompt: string;
  answers: Array<{ text: string; isCorrect: boolean; resultKey: string }>;
}
interface EditorResult {
  key: string;
  title: string;
  description: string;
  imageMediaId: string | null;
  minScore: number | null;
}
interface EditorData {
  id: string | null;
  title: string;
  slug: string;
  description: string;
  kind: "PERSONALITY" | "KNOWLEDGE";
  coverMediaId: string | null;
  isFeatured: boolean;
  questions: EditorQuestion[];
  results: EditorResult[];
}

const EMPTY: EditorData = {
  id: null,
  title: "",
  slug: "",
  description: "",
  kind: "PERSONALITY",
  coverMediaId: null,
  isFeatured: false,
  questions: [{ prompt: "", answers: [
    { text: "", isCorrect: false, resultKey: "" },
    { text: "", isCorrect: false, resultKey: "" },
  ] }],
  results: [{ key: "a", title: "", description: "", imageMediaId: null, minScore: null }],
};

export function QuizManager({ quizzes }: { quizzes: QuizRow[] }) {
  const [editing, setEditing] = useState<EditorData | null>(null);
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
      coverMediaId: editing.coverMediaId,
      questions: editing.questions.map((q) => ({
        prompt: q.prompt,
        answers: q.answers.map((a) => ({
          text: a.text,
          isCorrect: editing.kind === "KNOWLEDGE" ? a.isCorrect : false,
          resultKey: editing.kind === "PERSONALITY" ? a.resultKey || null : null,
        })),
      })),
      results: editing.results.map((r) => ({
        key: r.key,
        title: r.title,
        description: r.description,
        imageMediaId: r.imageMediaId,
        minScore: editing.kind === "KNOWLEDGE" ? (r.minScore ?? 0) : null,
      })),
    };
    let res: { ok: boolean; message?: string };
    try {
      res = editing.id ? await updateQuiz(editing.id, payload) : await createQuiz(payload);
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

  function moveQuestion(index: number, dir: -1 | 1) {
    if (!editing) return;
    const next = [...editing.questions];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setEditing({ ...editing, questions: next });
  }

  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing({ ...EMPTY })}><Plus className="h-4 w-4" /> New quiz</Button>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-bold">Quiz</th>
              <th className="px-4 py-3 font-bold">Type</th>
              <th className="px-4 py-3 font-bold">Qs</th>
              <th className="px-4 py-3 font-bold">Plays</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {quizzes.map((q) => (
              <tr key={q.id} className={publishingId === q.id ? "opacity-60" : "hover:bg-surface-2/50"}>
                <td className="max-w-[300px] px-4 py-3">
                  <div className="flex items-center gap-3">
                    {q.coverMediaId ? (
                      <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg">
                        <Image src={`/api/media/${q.coverMediaId}`} alt="" fill sizes="56px" unoptimized className="object-cover" />
                      </div>
                    ) : (
                      <div className="h-10 w-14 shrink-0 rounded-lg bg-surface-2" />
                    )}
                    <p className="truncate font-semibold">{q.title}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${q.kind === "PERSONALITY" ? "bg-pink/15 text-pink" : "bg-cobalt/15 text-cobalt"}`}>
                    {q.kind === "PERSONALITY" ? "Personality" : "Knowledge"}
                  </span>
                </td>
                <td className="px-4 py-3">{q.questionCount}</td>
                <td className="px-4 py-3">{q.attemptCount.toLocaleString()}</td>
                <td className="px-4 py-3"><StatusBadge status={q.status} /></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {q.status !== "PUBLISHED" ? (
                      <Button variant="ghost" title="Publish" loading={publishingId === q.id} onClick={async () => {
                        setPublishingId(q.id);
                        let res: Awaited<ReturnType<typeof publishQuiz>>;
                        try {
                          res = await publishQuiz(q.id);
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
                        let res: Awaited<ReturnType<typeof unpublishQuiz>>;
                        try {
                          res = await unpublishQuiz(q.id);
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
                        id: q.id, title: q.title, slug: q.slug, description: "", kind: q.kind,
                        coverMediaId: q.coverMediaId, isFeatured: q.isFeatured,
                        questions: [{ prompt: "", answers: [{ text: "", isCorrect: false, resultKey: "" }, { text: "", isCorrect: false, resultKey: "" }] }],
                        results: [{ key: "a", title: "", description: "", imageMediaId: null, minScore: null }],
                      })}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                      aria-label={`Edit ${q.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete "${q.title}"? Attempts are removed too.`)) return;
                        let res: Awaited<ReturnType<typeof deleteQuiz>>;
                        try {
                          res = await deleteQuiz(q.id);
                        } catch {
                          showToast("The request didn't complete — reloading to check whether it went through.", "error");
                          setTimeout(() => window.location.reload(), 1200);
                          return;
                        }
                        showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600"
                      aria-label={`Delete ${q.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {quizzes.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No quizzes yet.</td></tr>
            )}
          </tbody>
        </table>
      </Card>

      {/* Builder */}
      {editing && (
        <div className="fixed inset-0 z-[80] overflow-y-auto p-4 sm:p-8">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setEditing(null)} aria-label="Close" />
          <form onSubmit={save} className="relative mx-auto max-w-3xl rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heavy text-xl">{editing.id ? "Edit quiz" : "New quiz"}</h2>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-5">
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
                <Field label="Quiz type">
                  <Select value={editing.kind} onChange={(e) => setEditing((f) => ({ ...f!, kind: e.target.value as "PERSONALITY" | "KNOWLEDGE" }))}>
                    <option value="PERSONALITY">Personality (answers map to results)</option>
                    <option value="KNOWLEDGE">Knowledge (correct answers + score)</option>
                  </Select>
                </Field>
                <MediaSelectField label="Cover image" value={editing.coverMediaId} onChange={(asset: MediaAssetDTO | null) => setEditing((f) => ({ ...f!, coverMediaId: asset?.id ?? null }))} />
              </div>

              {/* Results */}
              <Card className="bg-surface-2/50">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-heavy text-base">Results ({editing.results.length})</h3>
                  <Button type="button" variant="outline" onClick={() => setEditing((f) => ({ ...f!, results: [...f!.results, { key: `r${f!.results.length + 1}`, title: "", description: "", imageMediaId: null, minScore: null }] }))}>
                    <Plus className="h-3.5 w-3.5" /> Add result
                  </Button>
                </div>
                <p className="mb-3 text-xs text-muted">
                  {editing.kind === "PERSONALITY"
                    ? "Each result needs a KEY. Answers then reference that key to tally the winner."
                    : "Set the minimum score (0–999) at which each result applies. Highest matching threshold wins."}
                </p>
                <div className="space-y-3">
                  {editing.results.map((r, i) => (
                    <div key={i} className="rounded-xl border border-line bg-surface p-3">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[100px_1fr_auto]">
                        <Input
                          value={r.key}
                          onChange={(e) => setEditing((f) => ({ ...f!, results: f!.results.map((x, xi) => (xi === i ? { ...x, key: slugify(e.target.value) } : x)) }))}
                          placeholder="key"
                          required
                        />
                        <Input value={r.title} onChange={(e) => setEditing((f) => ({ ...f!, results: f!.results.map((x, xi) => (xi === i ? { ...x, title: e.target.value } : x)) }))} placeholder="Result title" required />
                        {editing.kind === "KNOWLEDGE" && (
                          <Input
                            type="number"
                            min={0}
                            value={r.minScore ?? 0}
                            onChange={(e) => setEditing((f) => ({ ...f!, results: f!.results.map((x, xi) => (xi === i ? { ...x, minScore: Number(e.target.value) } : x)) }))}
                            placeholder="min"
                            className="w-24"
                            title="Minimum score"
                          />
                        )}
                      </div>
                      <Textarea rows={2} className="mt-2" value={r.description} onChange={(e) => setEditing((f) => ({ ...f!, results: f!.results.map((x, xi) => (xi === i ? { ...x, description: e.target.value } : x)) }))} placeholder="Result description shown to the player…" />
                      <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                        <MediaSelectField label="Result image (optional)" value={r.imageMediaId} onChange={(asset: MediaAssetDTO | null) => setEditing((f) => ({ ...f!, results: f!.results.map((x, xi) => (xi === i ? { ...x, imageMediaId: asset?.id ?? null } : x)) }))} />
                        {editing.results.length > 1 && (
                          <Button type="button" variant="ghost" onClick={() => setEditing((f) => ({ ...f!, results: f!.results.filter((_, xi) => xi !== i) }))} className="text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Questions */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-heavy text-base"><HelpCircle className="h-4 w-4 text-purple" /> Questions ({editing.questions.length})</h3>
                  <Button type="button" variant="outline" onClick={() => setEditing((f) => ({
                    ...f!,
                    questions: [...f!.questions, {
                      prompt: "",
                      answers: f!.kind === "PERSONALITY"
                        ? f!.results.map((r) => ({ text: "", isCorrect: false, resultKey: r.key }))
                        : [{ text: "", isCorrect: true, resultKey: "" }, { text: "", isCorrect: false, resultKey: "" }, { text: "", isCorrect: false, resultKey: "" }, { text: "", isCorrect: false, resultKey: "" }],
                    }],
                  }))}>
                    <Plus className="h-3.5 w-3.5" /> Add question
                  </Button>
                </div>
                <div className="space-y-3">
                  {editing.questions.map((q, i) => (
                    <Card key={i} className="p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
                          <GripVertical className="h-3.5 w-3.5" /> Question {i + 1}
                        </span>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => moveQuestion(i, -1)} className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => moveQuestion(i, 1)} className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => setEditing((f) => ({ ...f!, questions: f!.questions.filter((_, x) => x !== i) }))} className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600" aria-label="Remove question"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                      <Input value={q.prompt} onChange={(e) => setEditing((f) => ({ ...f!, questions: f!.questions.map((qq, x) => (x === i ? { ...qq, prompt: e.target.value } : qq)) }))} placeholder="Question prompt…" required />
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {q.answers.map((a, ai) => (
                          <div key={ai} className="flex min-w-0 flex-1 items-center gap-2 sm:flex-nowrap">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 font-heavy text-xs">{String.fromCharCode(65 + ai)}</span>
                            <Input
                              value={a.text}
                              onChange={(e) => setEditing((f) => ({ ...f!, questions: f!.questions.map((qq, x) => (x === i ? { ...qq, answers: qq.answers.map((aa, ax) => (ax === ai ? { ...aa, text: e.target.value } : aa)) } : qq)) }))}
                              placeholder={`Answer ${ai + 1}`}
                              required
                              className="min-w-0 flex-1"
                            />
                            {editing.kind === "KNOWLEDGE" && (
                              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold" title="Mark as the correct answer">
                                <input
                                  type="radio"
                                  name={`correct-${i}`}
                                  checked={a.isCorrect}
                                  onChange={() => setEditing((f) => ({ ...f!, questions: f!.questions.map((qq, x) => (x === i ? { ...qq, answers: qq.answers.map((aa, ax) => ({ ...aa, isCorrect: ax === ai })) } : qq)) }))}
                                  className="h-4 w-4 accent-[#22A06B]"
                                />
                                <span className="hidden sm:inline">Correct</span>
                              </label>
                            )}
                            {editing.kind === "PERSONALITY" && (
                              <Select
                                className="w-36 shrink-0 sm:w-40"
                                value={a.resultKey}
                                onChange={(e) => setEditing((f) => ({ ...f!, questions: f!.questions.map((qq, x) => (x === i ? { ...qq, answers: qq.answers.map((aa, ax) => (ax === ai ? { ...aa, resultKey: e.target.value } : aa)) } : qq)) }))}
                                title="Maps this answer to a result"
                              >
                                <option value="">→ result…</option>
                                {editing.results.map((r) => (
                                  <option key={r.key} value={r.key}>{r.key} · {r.title || "untitled"}</option>
                                ))}
                              </Select>
                            )}
                            {q.answers.length > 2 && (
                              <button type="button" onClick={() => setEditing((f) => ({ ...f!, questions: f!.questions.map((qq, x) => (x === i ? { ...qq, answers: qq.answers.filter((_, ax) => ax !== ai) } : qq)) }))} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600" aria-label="Remove answer"><X className="h-4 w-4" /></button>
                            )}
                          </div>
                        ))}
                        <Button type="button" variant="ghost" onClick={() => setEditing((f) => ({ ...f!, questions: f!.questions.map((qq, x) => (x === i ? { ...qq, answers: [...qq.answers, { text: "", isCorrect: false, resultKey: "" }] } : qq)) }))} className="text-purple">
                          <Plus className="h-3.5 w-3.5" /> Add answer
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing((f) => ({ ...f!, isFeatured: e.target.checked }))} className="h-4 w-4 accent-[#7657FF]" />
                Feature on homepage playground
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
