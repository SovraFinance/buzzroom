"use client";

import { cn } from "@/lib/utils";
import { LoaderCircle } from "lucide-react";
import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";
import { EDITOR_STATUS_TONES, STATUS_META } from "@/lib/constants";

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "success" | "outline";

export function Button({
  variant = "primary",
  loading,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  const styles: Record<ButtonVariant, string> = {
    primary: "bg-accent text-white hover:bg-accent-dark shadow-sm",
    secondary: "bg-night text-white hover:bg-night-surface dark:bg-white dark:text-night dark:hover:bg-white/90",
    ghost: "text-fg hover:bg-surface-2",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    success: "bg-emerald-600 text-white hover:bg-emerald-700",
    outline: "border border-line text-fg hover:border-accent hover:text-accent",
  };
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        styles[variant],
        className,
      )}
    >
      {loading && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------

export function Field({
  label,
  error,
  hint,
  errorHint,
  children,
  className,
}: {
  label?: string;
  error?: string;
  hint?: string;
  errorHint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      {label && <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-medium text-rose-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-muted">{hint}</span>
      ) : null}
      {errorHint && <span className="mt-1 block text-[11px] font-mono text-muted/80">{errorHint}</span>}
    </label>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm outline-none transition-colors focus:border-accent",
        className,
      )}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none transition-colors focus:border-accent",
        className,
      )}
    />
  );
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        "h-10 w-full appearance-none rounded-lg border border-line bg-bg px-3 text-sm outline-none transition-colors focus:border-accent",
        className,
      )}
    >
      {children}
    </select>
  );
}

// ---------------------------------------------------------------------------
// Status & misc
// ---------------------------------------------------------------------------

export function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status, tone: "neutral" };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide", EDITOR_STATUS_TONES[status] ?? "")}>
      {meta.label}
    </span>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-line bg-surface p-5", className)}>{children}</div>;
}

export function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-heavy text-2xl tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
      <h3 className="font-heavy text-lg">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Alert({ tone = "info", children }: { tone?: "info" | "success" | "error" | "warn"; children: ReactNode }) {
  const tones = {
    info: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    error: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    warn: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  };
  return <div className={cn("rounded-xl px-4 py-3 text-sm font-medium", tones[tone])}>{children}</div>;
}

export function Stat({
  label,
  value,
  icon,
  accent = "#FF5A36",
  sub,
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
  accent?: string;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <span className="grid h-9 w-9 place-items-center rounded-xl text-white" style={{ backgroundColor: accent }}>
          {icon}
        </span>
        <span className="font-heavy text-3xl tracking-tight">{value}</span>
      </div>
      <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function Toast({ message, tone }: { message: string; tone: "success" | "error" }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className={cn(
        "fixed bottom-5 right-5 z-[90] rounded-xl px-4 py-3 text-sm font-semibold shadow-lg",
        tone === "success" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white",
      )}
    >
      {message}
    </div>
  );
}
