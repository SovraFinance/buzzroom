"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, Input, Button, Alert } from "@/components/admin/ui";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/password-reset/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password: form.get("password") }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    setLoading(false);
    if (data.ok) {
      setDone(true);
      setTimeout(() => router.push("/admin/login"), 1200);
    } else {
      setError(data.message ?? "Reset failed.");
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      {!token && <Alert tone="error">This link is missing its token. Request a new reset link.</Alert>}
      {done && <Alert tone="success">Password updated. Redirecting to login…</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="New password">
        <Input name="password" type="password" required minLength={10} autoComplete="new-password" disabled={!token || done} />
      </Field>
      <Button type="submit" loading={loading} className="h-11 w-full" disabled={!token || done}>
        Update password
      </Button>
    </form>
  );
}
