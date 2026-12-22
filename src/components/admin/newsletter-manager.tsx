"use client";

import { useState } from "react";
import { Plus, Trash2, Download, Search } from "lucide-react";
import { Button, Card, Field, Input, Toast } from "./ui";
import { runAdminAction } from "./action-client";
import { formatDate, cn } from "@/lib/utils";
import { addSubscriber, removeSubscriber } from "@/lib/actions/admin";

export interface SubscriberRow {
  id: string;
  email: string;
  name: string | null;
  status: string;
  source: string;
  createdAt: string;
}

export function NewsletterManager({ subscribers }: { subscribers: SubscriberRow[] }) {
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState("");

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message, tone }), 3500);
  };

  const filtered = subscribers.filter(
    (s) => !query || s.email.includes(query.toLowerCase()) || (s.name ?? "").toLowerCase().includes(query.toLowerCase()),
  );

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return; // duplicate-submission guard
    const res = await runAdminAction(() => addSubscriber({ email, name: name || undefined }), {
      setBusy,
      toast: showToast,
      onLost: () => setTimeout(() => window.location.reload(), 700),
    });
    if (!res) return; // response lost — a reload reveals the committed state
    showToast(res.message ?? (res.ok ? "Added" : "Failed"), res.ok ? "success" : "error");
    if (res.ok) {
      setEmail("");
      setName("");
      setTimeout(() => window.location.reload(), 700);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => window.open("/api/admin/newsletter/export", "_blank")}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
        <form onSubmit={add} className="flex flex-1 flex-wrap items-end gap-2">
          <Field label="Add subscriber" className="min-w-56 flex-1">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@inbox.com" />
          </Field>
          <Field label="Name (optional)" className="w-40">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Button type="submit" loading={busy}><Plus className="h-4 w-4" /> Add</Button>
        </form>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            className="h-10 w-48 rounded-lg border border-line bg-surface pl-9 pr-3 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-3 py-3 font-bold">Email</th>
              <th className="px-3 py-3 font-bold">Name</th>
              <th className="px-3 py-3 font-bold">Status</th>
              <th className="px-3 py-3 font-bold">Source</th>
              <th className="px-3 py-3 font-bold">Joined</th>
              <th className="px-3 py-3 font-bold"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-surface-2/50">
                <td className="px-3 py-2.5 font-semibold">{s.email}</td>
                <td className="px-3 py-2.5 text-muted">{s.name ?? "—"}</td>
                <td className="px-3 py-2.5">
                  <span className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold uppercase",
                    s.status === "SUBSCRIBED" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : s.status === "UNSUBSCRIBED" ? "bg-rose-500/10 text-rose-700 dark:text-rose-300" : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                  )}>
                    {s.status.toLowerCase()}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-muted">{s.source}</td>
                <td className="px-3 py-2.5 text-muted">{formatDate(s.createdAt)}</td>
                <td className="px-3 py-2.5">
                  <button
                    onClick={async () => {
                      if (!window.confirm(`Remove ${s.email}?`)) return;
                      if (removingId) return; // duplicate-submission guard
                      setRemovingId(s.id);
                      const res = await runAdminAction(() => removeSubscriber(s.id), {
                        setBusy: (b) => setRemovingId(b ? s.id : ""),
                        toast: showToast,
                        onLost: () => setTimeout(() => window.location.reload(), 700),
                      });
                      if (!res) return;
                      showToast(res.message ?? (res.ok ? "Removed" : "Failed"), res.ok ? "success" : "error");
                      if (res.ok) setTimeout(() => window.location.reload(), 700);
                    }}
                    disabled={removingId === s.id}
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                    aria-label={`Remove ${s.email}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-muted">No subscribers match.</td></tr>
            )}
          </tbody>
        </table>
      </Card>

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
