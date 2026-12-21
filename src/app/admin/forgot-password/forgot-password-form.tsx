"use client";

import { useState } from "react";
import { Field, Input, Button, Alert } from "@/components/admin/ui";

export function ForgotPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/password-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email") }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    setLoading(false);
    setDone(true);
    setMessage(data.message ?? "Request received.");
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      {done && message && (
        <Alert tone={message.includes("reset link is shown here") ? "warn" : "success"}>
          {message.includes("reset link is shown here") ? (
            <>
              No SMTP provider configured. Reset link:{" "}
              <a href={message.split("reset link is shown here: ")[1]} className="break-all underline">
                {message.split("reset link is shown here: ")[1]}
              </a>
            </>
          ) : (
            message
          )}
        </Alert>
      )}
      <Field label="Email">
        <Input name="email" type="email" required placeholder="you@buzzroom.test" />
      </Field>
      <Button type="submit" loading={loading} className="h-11 w-full">
        Request reset link
      </Button>
    </form>
  );
}
