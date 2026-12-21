"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle, CircleAlert } from "lucide-react";
import { Field, Input, Button } from "@/components/admin/ui";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/admin";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      email: String(form.get("email")),
      password: String(form.get("password")),
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("Wrong email or password — or the account is temporarily locked after failed attempts.");
      return;
    }
    router.push(callbackUrl.startsWith("/admin") ? callbackUrl : "/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      {error && (
        <p className="flex items-start gap-2 rounded-xl bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-600" role="alert">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      <Field label="Email">
        <Input name="email" type="email" required autoComplete="email" placeholder="you@buzzroom.test" />
      </Field>
      <Field label="Password">
        <Input name="password" type="password" required autoComplete="current-password" placeholder="••••••••••" />
      </Field>
      <Button type="submit" loading={loading} className="h-11 w-full text-base">
        {loading ? "Checking…" : "Log in"}
        {!loading && <LoaderCircle className="hidden" />}
      </Button>
    </form>
  );
}
