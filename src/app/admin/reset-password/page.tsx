import type { Metadata } from "next";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Set a new password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="font-heavy text-3xl tracking-tight">Set a new password</h1>
      <p className="mt-2 text-sm text-muted">Choose a strong password of at least 10 characters.</p>
      <ResetPasswordForm token={token ?? ""} />
    </div>
  );
}
