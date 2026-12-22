"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Eye,
  Send,
  Rocket,
  Archive,
  Copy,
  Trash2,
  CheckCircle2,
  MessageSquareWarning,
  PenLine,
  ExternalLink,
  MoreHorizontal,
} from "lucide-react";
import { Button, StatusBadge, Toast } from "./ui";
import { cn, formatRelative, formatDateTime } from "@/lib/utils";
import {
  submitForReview,
  approveArticle,
  requestRevisions,
  publishArticle,
  unpublishArticle,
  archiveArticle,
  deleteArticle,
  duplicateArticle,
  type ActionResult,
} from "@/lib/actions/articles";
import { useRouter } from "next/navigation";

export interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  category: { name: string; color: string };
  authorName: string;
  isMine: boolean;
  coverMediaId: string | null;
  viewCount: number;
  publishedAt: string | null;
  scheduledAt: string | null;
  updatedAt: string;
  reviewNote: string | null;
}

export interface TablePermissions {
  canEditAny: boolean;
  canSubmit: boolean;
  canReview: boolean;
  canPublish: boolean;
  canArchive: boolean;
  canUnpublish: boolean;
  canDelete: boolean;
}

export function ArticlesTable({
  rows,
  permissions,
}: {
  rows: ArticleRow[];
  permissions: TablePermissions;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState("");
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [menuId, setMenuId] = useState<string | null>(null);
  const [revisionFor, setRevisionFor] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState("");

  const showToast = (message: string, tone: "success" | "error") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone }), 3500);
  };

  async function act(id: string, fn: () => Promise<ActionResult<unknown>>, refresh = true) {
    setBusyId(id);
    let res: ActionResult<unknown>;
    try {
      res = await fn();
    } catch {
      // the action response can be lost when the serverless function is recycled —
      // the change may still have been committed, so refresh to reveal the real state
      setBusyId("");
      showToast("The request didn't complete — refreshing to check whether it went through.", "error");
      if (refresh) startTransition(() => router.refresh());
      return { ok: false, message: "The request didn't complete." };
    }
    setBusyId("");
    showToast(res.message ?? (res.ok ? "Done" : "Failed"), res.ok ? "success" : "error");
    if (res.ok && refresh) startTransition(() => router.refresh());
    return res;
  }

  const canEdit = (row: ArticleRow) =>
    permissions.canEditAny || (row.isMine && (row.status === "DRAFT" || (row.status === "PENDING_REVIEW" && permissions.canSubmit)));

  if (rows.length === 0) {
    return <p className="rounded-2xl border border-dashed border-line bg-surface p-12 text-center text-sm text-muted">No articles match these filters.</p>;
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-bold">Article</th>
              <th className="hidden px-4 py-3 font-bold md:table-cell">Category</th>
              <th className="hidden px-4 py-3 font-bold lg:table-cell">Author</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="hidden px-4 py-3 font-bold sm:table-cell">Updated</th>
              <th className="px-4 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.id} className={cn("transition-colors hover:bg-surface-2/50", busyId === row.id && "opacity-60")}>
                <td className="max-w-[340px] px-4 py-3">
                  <div className="flex items-center gap-3">
                    {row.coverMediaId ? (
                      <div className="relative hidden h-10 w-14 shrink-0 overflow-hidden rounded-lg sm:block">
                        <Image src={`/api/media/${row.coverMediaId}`} alt="" fill sizes="56px" className="object-cover" unoptimized />
                      </div>
                    ) : (
                      <div className="hidden h-10 w-14 shrink-0 rounded-lg bg-surface-2 sm:block" />
                    )}
                    <div className="min-w-0">
                      <Link href={`/admin/articles/${row.id}`} className="block truncate font-semibold hover:text-accent">
                        {row.title}
                      </Link>
                      <p className="text-xs text-muted">
                        {row.viewCount} views
                        {row.scheduledAt ? ` · scheduled ${formatDateTime(row.scheduledAt)}` : row.publishedAt ? ` · published ${formatRelative(row.publishedAt)}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="hidden px-4 py-3 md:table-cell">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.category.color }} />
                    {row.category.name}
                  </span>
                </td>
                <td className="hidden px-4 py-3 text-muted lg:table-cell">{row.authorName}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="hidden px-4 py-3 text-xs text-muted sm:table-cell">{formatRelative(row.updatedAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {/* Primary contextual action */}
                    {row.status === "DRAFT" && row.isMine && permissions.canSubmit && (
                      <Button variant="ghost" title="Submit for review" onClick={() => act(row.id, () => submitForReview(row.id))}>
                        <Send className="h-4 w-4" />
                      </Button>
                    )}
                    {row.status === "PENDING_REVIEW" && permissions.canReview && (
                      <>
                        <Button variant="ghost" title="Approve" onClick={() => act(row.id, () => approveArticle(row.id))}>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        </Button>
                        <Button variant="ghost" title="Request revisions" onClick={() => setRevisionFor(row.id)}>
                          <MessageSquareWarning className="h-4 w-4 text-amber-600" />
                        </Button>
                      </>
                    )}
                    {(row.status === "APPROVED" || row.status === "DRAFT" || row.status === "SCHEDULED") && permissions.canPublish && (
                      <Button variant="ghost" title="Publish now" onClick={() => act(row.id, () => publishArticle(row.id))}>
                        <Rocket className="h-4 w-4 text-accent" />
                      </Button>
                    )}
                    {row.status === "PUBLISHED" && permissions.canUnpublish && (
                      <Button variant="ghost" title="Unpublish" onClick={() => act(row.id, () => unpublishArticle(row.id))}>
                        <Eye className="h-4 w-4 text-rose-600" />
                      </Button>
                    )}
                    <Link href={`/admin/articles/${row.id}`} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" title="Edit">
                      <PenLine className="h-4 w-4" />
                    </Link>
                    <div className="relative">
                      <button
                        onClick={() => setMenuId(menuId === row.id ? null : row.id)}
                        className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                        title="More"
                        aria-label="More actions"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                      {menuId === row.id && (
                        <>
                          <button className="fixed inset-0 z-40 cursor-default" onClick={() => setMenuId(null)} aria-hidden tabIndex={-1} />
                          <div className="absolute right-0 z-50 mt-1 w-48 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-xl">
                            {row.status === "PUBLISHED" && (
                              <a href={`/article/${row.slug}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-surface-2">
                                <ExternalLink className="h-4 w-4" /> View live
                              </a>
                            )}
                            <button
                              className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-surface-2"
                              onClick={() => {
                                setMenuId(null);
                                act(row.id, () => duplicateArticle(row.id));
                              }}
                            >
                              <Copy className="h-4 w-4" /> Duplicate
                            </button>
                            {permissions.canArchive && row.status !== "ARCHIVED" && (
                              <button
                                className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-surface-2"
                                onClick={() => {
                                  setMenuId(null);
                                  act(row.id, () => archiveArticle(row.id));
                                }}
                              >
                                <Archive className="h-4 w-4" /> Archive
                              </button>
                            )}
                            {permissions.canDelete && canEdit(row) && (
                              <button
                                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-500/10"
                                onClick={() => {
                                  setMenuId(null);
                                  if (window.confirm(`Delete “${row.title}”? The public page will stop showing immediately.`)) {
                                    act(row.id, () => deleteArticle(row.id));
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4" /> Delete
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Revisions modal */}
      {revisionFor && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-4">
          <button className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={() => setRevisionFor(null)} aria-label="Close" />
          <div className="relative w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <h3 className="font-heavy text-lg">Request revisions</h3>
            <p className="mt-1 text-sm text-muted">The article returns to draft with your note visible to the author.</p>
            <textarea
              rows={4}
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              placeholder="Tighten the intro, add a source for the claim in section 2…"
              className="mt-4 w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRevisionFor(null)}>Cancel</Button>
              <Button
                variant="primary"
                loading={pending}
                onClick={async () => {
                  const res = await act(revisionFor, () => requestRevisions(revisionFor, revisionNote), false);
                  if (res.ok) {
                    setRevisionFor(null);
                    setRevisionNote("");
                    startTransition(() => router.refresh());
                  }
                }}
              >
                Send back with note
              </Button>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </>
  );
}
