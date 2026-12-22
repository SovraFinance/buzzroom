"use client";

import { useState } from "react";
import { LoaderCircle, Send, CircleCheck, CircleAlert } from "lucide-react";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "loading") return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setState("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string };
      if (res.ok) {
        setState("success");
        setMessage(json.message ?? "Message received — the editors will get back to you.");
        form.reset();
      } else {
        setState("error");
        setMessage(json.message ?? "Something went wrong. Try again.");
      }
    } catch {
      setState("error");
      setMessage("Network error — try again.");
    }
  }

  if (state === "success") {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center" role="status">
        <CircleCheck className="mx-auto h-10 w-10 text-accent" />
        <h3 className="mt-4 font-heavy text-xl">Message sent</h3>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <button
          onClick={() => setState("idle")}
          className="mt-6 rounded-full border border-line px-5 py-2 font-display text-sm font-bold hover:border-accent hover:text-accent"
        >
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
      {state === "error" && (
        <p className="mb-4 flex items-center gap-2 rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent" role="alert">
          <CircleAlert className="h-4 w-4" /> {message}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Name</span>
          <input
            name="name"
            required
            minLength={2}
            maxLength={80}
            className="h-11 w-full rounded-xl border border-line bg-bg px-4 text-sm outline-none transition-colors focus:border-accent"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Email</span>
          <input
            name="email"
            type="email"
            required
            className="h-11 w-full rounded-xl border border-line bg-bg px-4 text-sm outline-none transition-colors focus:border-accent"
          />
        </label>
      </div>
      <label className="mt-4 block">
        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Subject</span>
        <input
          name="subject"
          required
          minLength={3}
          maxLength={150}
          className="h-11 w-full rounded-xl border border-line bg-bg px-4 text-sm outline-none transition-colors focus:border-accent"
        />
      </label>
      <label className="mt-4 block">
        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Message</span>
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm outline-none transition-colors focus:border-accent"
        />
      </label>
      {/* honeypot */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <button
        type="submit"
        disabled={state === "loading"}
        className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-night px-7 font-display text-sm font-bold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-60 dark:bg-accent"
      >
        {state === "loading" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        Send message
      </button>
    </form>
  );
}
