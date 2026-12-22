"use client";

import { useState } from "react";
import { Trash2, Mail, MailOpen, Archive, Reply } from "lucide-react";
import { Button, Card, Toast, EmptyState } from "./ui";
import { runAdminAction } from "./action-client";
import { formatRelative, cn } from "@/lib/utils";
import { updateInboxStatus, deleteContactSubmission } from "@/lib/actions/admin";

export interface InboxRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

const FILTERS = ["ALL", "NEW", "READ", "REPLIED", "ARCHIVED"] as const;

export function InboxManager({ submissions }: { submissions: InboxRow[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const [selected, setSelected] = useState<InboxRow | null>(null);
  const [busyId, setBusyId] = useState("");
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message, tone }), 3500);
  };

  const reveal = () => setTimeout(() => window.location.reload(), 700);

  const filtered = submissions.filter((s) => filter === "ALL" || s.status === filter);

  async function set(id: string, status: "NEW" | "READ" | "REPLIED" | "ARCHIVED") {
    if (busyId) return; // duplicate-submission guard
    setBusyId(id);
    const res = await runAdminAction(() => updateInboxStatus(id, status), {
      setBusy: (b) => setBusyId(b ? id : ""),
      toast: showToast,
      onLost: reveal,
    });
    if (!res) return; // response lost — a reload reveals the committed state
    showToast(res.message ?? (res.ok ? "Updated" : "Failed"), res.ok ? "success" : "error");
    if (res.ok) setTimeout(() => window.location.reload(), 700);
  }

  const statusDot = (status: string) =>
    status === "NEW" ? "bg-accent" : status === "READ" ? "bg-cobalt" : status === "REPLIED" ? "bg-emerald-500" : "bg-zinc-400";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
              filter === f ? "bg-night text-white dark:bg-white dark:text-night" : "text-muted hover:bg-surface-2",
            )}
          >
            {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="divide-y divide-line p-0">
          {filtered.length === 0 ? (
            <div className="p-8"><EmptyState title="No messages" message="Contact form submissions land here." /></div>
          ) : (
            filtered.map((s) => (
              <button
                key={s.id}
                onClick={async () => {
                  setSelected(s);
                  if (s.status === "NEW") void set(s.id, "READ");
                }}
                className={cn("flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-surface-2/50", selected?.id === s.id && "bg-surface-2")}
              >
                <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", statusDot(s.status))} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate font-display font-bold">{s.subject}</p>
                    <span className="shrink-0 text-xs text-muted">{formatRelative(s.createdAt)}</span>
                  </div>
                  <p className="truncate text-xs text-muted">{s.name} · {s.email}</p>
                  <p className="mt-1 line-clamp-1 text-sm text-muted">{s.message}</p>
                </div>
              </button>
            ))
          )}
        </Card>

        <div>
          {selected ? (
            <Card className="sticky top-24">
              <h3 className="font-heavy text-lg leading-snug">{selected.subject}</h3>
              <p className="mt-1 text-xs text-muted">
                {selected.name} · <a href={`mailto:${selected.email}`} className="text-accent underline">{selected.email}</a> ·{" "}
                {new Date(selected.createdAt).toLocaleString()}
              </p>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted">{selected.message}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject)}`} className="contents">
                  <Button variant="outline"><Reply className="h-4 w-4" /> Reply by email</Button>
                </a>
                <Button variant="success" onClick={() => set(selected.id, "REPLIED")}><MailOpen className="h-4 w-4" /> Mark replied</Button>
                <Button variant="ghost" onClick={() => set(selected.id, "ARCHIVED")}><Archive className="h-4 w-4" /> Archive</Button>
                <Button
                  variant="danger"
                  loading={busyId === selected.id}
                  onClick={async () => {
                    if (!window.confirm("Delete this message permanently?")) return;
                    if (busyId) return; // duplicate-submission guard
                    setBusyId(selected.id);
                    const res = await runAdminAction(() => deleteContactSubmission(selected.id), {
                      setBusy: (b) => setBusyId(b ? selected.id : ""),
                      toast: showToast,
                      onLost: reveal,
                    });
                    if (!res) return;
                    showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                    if (res.ok) { setSelected(null); setTimeout(() => window.location.reload(), 700); }
                  }}
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="grid place-items-center py-16 text-center text-muted">
              <Mail className="mb-3 h-8 w-8 opacity-40" />
              <p className="text-sm">Select a message to read it.</p>
            </Card>
          )}
        </div>
      </div>

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
