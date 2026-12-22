"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, X, Send, Eye } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Toast, StatusBadge, Select } from "./ui";
import { MediaSelectField, type MediaAssetDTO } from "./media-picker";
import { slugify } from "@/lib/utils";
import { createEvent, updateEvent, publishEvent, unpublishEvent, deleteEvent } from "@/lib/actions/experiences";
import { EVENT_KIND_META } from "@/lib/constants";

export interface EventRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  kind: string;
  coverMediaId: string | null;
  isFeatured: boolean;
  startsAt: string;
  venue: string | null;
  location: string | null;
  ticketUrl: string | null;
  description: string | null;
}

interface EditorData {
  id: string | null;
  title: string;
  slug: string;
  description: string;
  coverMediaId: string | null;
  kind: string;
  startsAt: string;
  endsAt: string;
  venue: string;
  location: string;
  ticketUrl: string;
  isFeatured: boolean;
}

function toLocalInput(date: Date | string | null): string {
  if (!date) return "";
  const d = new Date(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const EMPTY: EditorData = {
  id: null, title: "", slug: "", description: "", coverMediaId: null,
  kind: "CONCERT", startsAt: "", endsAt: "", venue: "", location: "", ticketUrl: "", isFeatured: false,
};

export function EventManager({ events }: { events: EventRow[] }) {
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
      startsAt: new Date(editing.startsAt).toISOString(),
      endsAt: editing.endsAt ? new Date(editing.endsAt).toISOString() : null,
      ticketUrl: editing.ticketUrl || null,
      description: editing.description || null,
    };
    let res: { ok: boolean; message?: string };
    try {
      res = editing.id ? await updateEvent(editing.id, payload) : await createEvent(payload);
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
      <Button onClick={() => setEditing({ ...EMPTY, startsAt: toLocalInput(new Date(Date.now() + 14 * 86400_000)) })}>
        <Plus className="h-4 w-4" /> New event
      </Button>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-bold">Event</th>
              <th className="px-4 py-3 font-bold">Kind</th>
              <th className="px-4 py-3 font-bold">When</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {events.map((ev) => (
              <tr key={ev.id} className={publishingId === ev.id ? "opacity-60" : "hover:bg-surface-2/50"}>
                <td className="max-w-[320px] px-4 py-3">
                  <div className="flex items-center gap-3">
                    {ev.coverMediaId ? (
                      <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg">
                        <Image src={`/api/media/${ev.coverMediaId}`} alt="" fill sizes="56px" unoptimized className="object-cover" />
                      </div>
                    ) : (
                      <div className="h-10 w-14 shrink-0 rounded-lg bg-surface-2" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{ev.title}</p>
                      <p className="text-xs text-muted">{ev.venue ?? "TBA"} · {ev.location ?? "TBA"}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-bold uppercase text-white" style={{ backgroundColor: (EVENT_KIND_META[ev.kind] ?? EVENT_KIND_META.OTHER).color }}>
                    {(EVENT_KIND_META[ev.kind] ?? EVENT_KIND_META.OTHER).label}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-muted">{new Date(ev.startsAt).toLocaleString()}</td>
                <td className="px-4 py-3"><StatusBadge status={ev.status} /></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {ev.status !== "PUBLISHED" ? (
                      <Button variant="ghost" title="Publish" loading={publishingId === ev.id} onClick={async () => {
                        setPublishingId(ev.id);
                        let res: Awaited<ReturnType<typeof publishEvent>>;
                        try {
                          res = await publishEvent(ev.id);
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
                        let res: Awaited<ReturnType<typeof unpublishEvent>>;
                        try {
                          res = await unpublishEvent(ev.id);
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
                        id: ev.id, title: ev.title, slug: ev.slug, description: ev.description ?? "",
                        coverMediaId: ev.coverMediaId, kind: ev.kind, startsAt: toLocalInput(ev.startsAt),
                        endsAt: "", venue: ev.venue ?? "", location: ev.location ?? "",
                        ticketUrl: ev.ticketUrl ?? "", isFeatured: ev.isFeatured,
                      })}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                      aria-label={`Edit ${ev.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete “${ev.title}”?`)) return;
                        let res: Awaited<ReturnType<typeof deleteEvent>>;
                        try {
                          res = await deleteEvent(ev.id);
                        } catch {
                          showToast("The request didn't complete — reloading to check whether it went through.", "error");
                          setTimeout(() => window.location.reload(), 1200);
                          return;
                        }
                        showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                        if (res.ok) setTimeout(() => window.location.reload(), 700);
                      }}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600"
                      aria-label={`Delete ${ev.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">No events yet.</td></tr>
            )}
          </tbody>
        </table>
      </Card>

      {editing && (
        <div className="fixed inset-0 z-[80] overflow-y-auto p-4 sm:p-8">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setEditing(null)} aria-label="Close" />
          <form onSubmit={save} className="relative mx-auto max-w-xl rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heavy text-xl">{editing.id ? "Edit event" : "New event"}</h2>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <Field label="Title"><Input value={editing.title} onChange={(e) => setEditing((f) => ({ ...f!, title: e.target.value }))} required /></Field>
              <Field label="Slug" hint="Auto from title"><Input value={editing.slug} onChange={(e) => setEditing((f) => ({ ...f!, slug: e.target.value }))} placeholder={slugify(editing.title)} /></Field>
              <Field label="Description"><Textarea rows={4} value={editing.description} onChange={(e) => setEditing((f) => ({ ...f!, description: e.target.value }))} /></Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Starts at">
                  <Input type="datetime-local" value={editing.startsAt} onChange={(e) => setEditing((f) => ({ ...f!, startsAt: e.target.value }))} required />
                </Field>
                <Field label="Ends at (optional)">
                  <Input type="datetime-local" value={editing.endsAt} onChange={(e) => setEditing((f) => ({ ...f!, endsAt: e.target.value }))} />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Venue"><Input value={editing.venue} onChange={(e) => setEditing((f) => ({ ...f!, venue: e.target.value }))} placeholder="Meadowlands Park" /></Field>
                <Field label="Location"><Input value={editing.location} onChange={(e) => setEditing((f) => ({ ...f!, location: e.target.value }))} placeholder="Jersey City, NJ" /></Field>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Type">
                  <Select value={editing.kind} onChange={(e) => setEditing((f) => ({ ...f!, kind: e.target.value }))}>
                    {Object.entries(EVENT_KIND_META).map(([key, meta]) => (
                      <option key={key} value={key}>{meta.label}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Ticket URL" hint="External ticketing link">
                  <Input type="url" value={editing.ticketUrl} onChange={(e) => setEditing((f) => ({ ...f!, ticketUrl: e.target.value }))} placeholder="https://…" />
                </Field>
              </div>
              <MediaSelectField label="Cover image" value={editing.coverMediaId} onChange={(asset: MediaAssetDTO | null) => setEditing((f) => ({ ...f!, coverMediaId: asset?.id ?? null }))} />
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing((f) => ({ ...f!, isFeatured: e.target.checked }))} className="h-4 w-4 accent-[#7657FF]" />
                Feature on homepage What&apos;s On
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
