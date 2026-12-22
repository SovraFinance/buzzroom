"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, X, ShieldCheck } from "lucide-react";
import { Button, Card, Field, Input, Select, Toast } from "./ui";
import { runAdminAction } from "./action-client";
import { cn } from "@/lib/utils";
import { createUser, updateUser, deleteUser } from "@/lib/actions/admin";
import { USER_ROLES } from "@/lib/constants";
import { ROLE_LABELS, permissionsForRole, PERMISSIONS, type PermissionKey } from "@/lib/permissions";
import type { UserRole } from "@prisma/client";

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  hasAuthorProfile: boolean;
  lastLoginAt: string | null;
  isSelf: boolean;
}

const EMPTY = {
  id: null as string | null,
  name: "",
  email: "",
  role: "AUTHOR" as UserRole,
  password: "",
  isActive: true,
  createAuthorProfile: true,
  position: "",
};

export function UserManager({ users }: { users: UserRow[] }) {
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

  const reveal = () => setTimeout(() => window.location.reload(), 700);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return; // duplicate-submission guard
    const payload: Record<string, unknown> = {
      name: form.name,
      email: form.email,
      role: form.role,
      isActive: form.isActive,
    };
    if (form.password) payload.password = form.password;
    if (!form.id) {
      payload.createAuthorProfile = form.createAuthorProfile;
      payload.position = form.position || null;
    }
    const res = await runAdminAction(
      () => (form.id ? updateUser(form.id, payload) : createUser(payload)),
      { setBusy, toast: showToast, onLost: reveal },
    );
    if (!res) return; // response lost — a reload reveals the committed state
    if (res.ok) {
      setOpen(false);
      showToast(res.message ?? "Saved");
      setTimeout(() => window.location.reload(), 700);
    } else {
      setErrors(res.fieldErrors ?? {});
      showToast(res.message ?? "Failed", "error");
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={() => { setForm(EMPTY); setErrors({}); setOpen(true); }}><Plus className="h-4 w-4" /> New user</Button>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-bold">User</th>
              <th className="px-4 py-3 font-bold">Role</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="hidden px-4 py-3 font-bold sm:table-cell">Last login</th>
              <th className="px-4 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-surface-2/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-night font-heavy text-sm text-white dark:bg-white dark:text-night">
                      {u.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold">
                        {u.name} {u.isSelf && <span className="ml-1 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase text-accent">you</span>}
                      </p>
                      <p className="text-xs text-muted">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-bold">
                    <ShieldCheck className="h-3.5 w-3.5 text-accent" /> {ROLE_LABELS[u.role as UserRole] ?? u.role}
                  </span>
                  {u.hasAuthorProfile && <span className="ml-1.5 text-[10px] uppercase tracking-wide text-muted">author profile</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold uppercase", u.isActive ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-rose-500/10 text-rose-700 dark:text-rose-300")}>
                    {u.isActive ? "active" : "disabled"}
                  </span>
                </td>
                <td className="hidden px-4 py-3 text-xs text-muted sm:table-cell">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "never"}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setForm({ id: u.id, name: u.name, email: u.email, role: u.role as UserRole, password: "", isActive: u.isActive, createAuthorProfile: u.hasAuthorProfile, position: "" });
                        setErrors({});
                        setOpen(true);
                      }}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                      aria-label={`Edit ${u.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {!u.isSelf && (
                      <button
                        onClick={async () => {
                          if (!window.confirm(`Delete user “${u.name}”?`)) return;
                          if (deletingId) return; // duplicate-submission guard
                          setDeletingId(u.id);
                          const res = await runAdminAction(() => deleteUser(u.id), {
                            setBusy: (b) => setDeletingId(b ? u.id : ""),
                            toast: showToast,
                            onLost: reveal,
                          });
                          if (!res) return;
                          showToast(res.message ?? (res.ok ? "Deleted" : "Failed"), res.ok ? "success" : "error");
                          if (res.ok) setTimeout(() => window.location.reload(), 700);
                        }}
                        disabled={deletingId === u.id}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label={`Delete ${u.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {open && (
        <div className="fixed inset-0 z-[80] overflow-y-auto p-4 sm:p-8">
          <button className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close" />
          <form onSubmit={submit} className="relative mx-auto max-w-lg rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heavy text-xl">{form.id ? "Edit user" : "New user"}</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Name" error={errors.name}><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required /></Field>
                <Field label="Email" error={errors.email}><Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required /></Field>
              </div>
              <Field label="Role" error={errors.role}>
                <Select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as UserRole }))}>
                  {USER_ROLES.map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </Select>
              </Field>
              <Field label={form.id ? "New password (leave empty to keep)" : "Password"} error={errors.password} hint="Minimum 10 characters">
                <Input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} minLength={form.id ? 0 : 10} required={!form.id} autoComplete="new-password" />
              </Field>
              {!form.id && (
                <>
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" checked={form.createAuthorProfile} onChange={(e) => setForm((f) => ({ ...f, createAuthorProfile: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
                    Also create a public author profile
                  </label>
                  {form.createAuthorProfile && (
                    <Field label="Position (public)"><Input value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} placeholder="Staff Writer" /></Field>
                  )}
                </>
              )}
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
                Account active (can log in)
              </label>

              {/* Role permissions preview */}
              <details className="rounded-xl border border-line p-3">
                <summary className="cursor-pointer text-sm font-semibold text-muted">Permissions granted to {ROLE_LABELS[form.role]}</summary>
                <ul className="mt-3 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
                  {permissionsForRole(form.role).map((key: PermissionKey) => (
                    <li key={key} className="rounded-lg bg-surface-2 px-2.5 py-1.5 font-mono">{key}<span className="block text-[10px] text-muted">{PERMISSIONS[key]}</span></li>
                  ))}
                </ul>
              </details>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" loading={busy}>{form.id ? "Save changes" : "Create user"}</Button>
            </div>
          </form>
        </div>
      )}

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
