import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false },
};

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  let done = false;

  if (token) {
    try {
      const sub = await prisma.newsletterSubscriber.findUnique({ where: { id: token } });
      if (sub && sub.status !== "UNSUBSCRIBED") {
        await prisma.newsletterSubscriber.update({
          where: { id: sub.id },
          data: { status: "UNSUBSCRIBED", unsubscribedAt: new Date() },
        });
        done = true;
      } else if (sub) {
        done = true;
      }
    } catch {
      done = false;
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-24 pt-20 text-center sm:px-6">
      <h1 className="font-heavy text-4xl tracking-tight">{done ? "You're unsubscribed" : "Invalid link"}</h1>
      <p className="mt-4 text-muted">
        {done
          ? "Sorry to see you go — you won't receive any more BUZZROOM emails."
          : "This unsubscribe link is not valid or has expired."}
      </p>
      <Link href="/" className="mt-8 inline-flex rounded-full bg-accent px-6 py-3 font-display font-bold text-white">
        Back to BUZZROOM
      </Link>
    </div>
  );
}
