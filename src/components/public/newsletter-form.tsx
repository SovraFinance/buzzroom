"use client";

import { useState } from "react";
import { ArrowRight, LoaderCircle, PartyPopper, CircleAlert } from "lucide-react";

type State = "idle" | "loading" | "success" | "error";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "loading") return;
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: name || undefined }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (res.ok) {
        setState("success");
        setMessage(data.message ?? "You're in. Check your inbox for a hello from BUZZROOM.");
      } else {
        setState("error");
        setMessage(data.message ?? "Something went wrong. Try again.");
      }
    } catch {
      setState("error");
      setMessage("Network error — try again.");
    }
  }

  if (state === "success") {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-acid/90 p-5 text-night" role="status">
        <PartyPopper className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-display font-bold">You&apos;re on the list.</p>
          <p className="mt-1 text-sm">{message}</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="w-full">
      <div className={compact ? "flex flex-col gap-2" : "flex flex-col gap-2 sm:flex-row"}>
        {!compact && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="First name (optional)"
            autoComplete="given-name"
            className="h-12 flex-1 rounded-full border border-line bg-surface px-5 text-sm outline-none transition-colors placeholder:text-muted focus:border-accent"
          />
        )}
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@inbox.com"
          autoComplete="email"
          className="h-12 flex-1 rounded-full border border-line bg-surface px-5 text-sm outline-none transition-colors placeholder:text-muted focus:border-accent"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 font-display text-sm font-bold text-white transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60"
        >
          {state === "loading" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Subscribe"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      {state === "error" && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-accent" role="alert">
          <CircleAlert className="h-4 w-4" /> {message}
        </p>
      )}
      <p className="mt-3 text-xs text-muted">
        One email a week, zero spam, unsubscribe anytime.
      </p>
    </form>
  );
}
