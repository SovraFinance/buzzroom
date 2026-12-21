import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <Link href="/admin/login" className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-accent">
        <ArrowLeft className="h-4 w-4" /> Back to login
      </Link>
      <h1 className="font-heavy text-3xl tracking-tight">Reset your password</h1>
      <p className="mt-2 text-sm text-muted">
        Enter your account email. If SMTP email is configured you&apos;ll receive a reset link; otherwise the link is
        generated and surfaced securely for admins.
      </p>
      <ForgotPasswordForm />
    </div>
  );
}
