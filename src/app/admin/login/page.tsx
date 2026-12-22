import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { Zap, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { isMailConfigured } from "@/lib/mail";

export const metadata: Metadata = {
  title: "CMS Login",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  const demo = process.env.NODE_ENV !== "production";
  return (
    <div className="grid grid-cols-1 min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-night text-night-text lg:block">
        <div className="absolute -left-24 -top-24 h-96 w-96 rotate-12 rounded-[3rem] bg-accent" />
        <div className="absolute bottom-10 right-0 h-72 w-72 rounded-full bg-cobalt/80 blur-2xl" />
        <div className="absolute bottom-32 right-32 h-24 w-24 rounded-2xl bg-acid" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link href="/" className="flex items-center gap-2 font-heavy text-xl">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent"><Zap className="h-4 w-4" /></span>
            BUZZROOM <span className="text-accent">CMS</span>
          </Link>
          <div>
            <h1 className="font-heavy text-5xl leading-[1.02] tracking-tight">
              Run the<br />newsroom.
            </h1>
            <p className="mt-4 max-w-sm font-display text-night-text/70">
              The editorial workspace behind Stories That Move The Internet. Write, review, publish — no code required.
            </p>
          </div>
          <p className="text-xs text-night-text/40">© {new Date().getFullYear()} BUZZROOM — internal editorial system</p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-10 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-accent lg:hidden">
            <ArrowLeft className="h-4 w-4" /> BUZZROOM
          </Link>
          <h2 className="font-heavy text-3xl tracking-tight">Log in to the CMS</h2>
          <p className="mt-2 text-sm text-muted">Use your editorial account credentials.</p>
          <Suspense fallback={<div className="mt-8 h-64 rounded-xl bg-surface animate-pulse" />}>
            <LoginForm />
          </Suspense>
          <div className="mt-6 flex items-center justify-between text-sm">
            <Link href="/admin/forgot-password" className="font-semibold text-muted hover:text-accent">
              Forgot password?
            </Link>
            {!isMailConfigured() && (
              <span className="text-xs text-muted" title="SMTP not configured — reset links are surfaced directly in the app">
                No mail provider configured
              </span>
            )}
          </div>
          {demo && (
            <div className="mt-8 rounded-xl border border-dashed border-line bg-surface p-4 text-xs text-muted">
              <p className="font-bold uppercase tracking-wider">Demo accounts (seeded)</p>
              <p className="mt-2">superadmin@buzzroom.test · Admin!2026</p>
              <p>editor@buzzroom.test · Editor!2026</p>
              <p>author@buzzroom.test · Author!2026</p>
              <p className="mt-2 italic">Shown in development only. Change passwords before production.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
