import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { NewsletterManager } from "@/components/admin/newsletter-manager";
import { SectionTitle, Card, Stat } from "@/components/admin/ui";
import { Mail, UserCheck, UserMinus } from "lucide-react";
import { isMailConfigured } from "@/lib/mail";

export const dynamic = "force-dynamic";

export default async function NewsletterPage() {
  await requirePermission("newsletter:manage");
  const [subscribers, subscribed, unsubscribed] = await Promise.all([
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 500 }),
    prisma.newsletterSubscriber.count({ where: { status: "SUBSCRIBED" } }),
    prisma.newsletterSubscriber.count({ where: { status: "UNSUBSCRIBED" } }),
  ]);

  return (
    <>
      <SectionTitle title="Newsletter" subtitle="Audience management and CSV export." />
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Stat label="Total" value={subscribers.length} icon={<Mail className="h-4 w-4" />} accent="#3457FF" />
        <Stat label="Subscribed" value={subscribed} icon={<UserCheck className="h-4 w-4" />} accent="#22A06B" />
        <Stat label="Unsubscribed" value={unsubscribed} icon={<UserMinus className="h-4 w-4" />} accent="#E5484D" />
      </div>
      {!isMailConfigured() && (
        <Card className="mb-6 border-amber-500/40 bg-amber-500/5">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
            <strong>Email delivery is not configured.</strong> Subscriptions are stored in the database, but welcome emails
            cannot be sent until SMTP is configured in the environment (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD).
          </p>
        </Card>
      )}
      <NewsletterManager
        subscribers={subscribers.map((s) => ({
          id: s.id,
          email: s.email,
          name: s.name,
          status: s.status,
          source: s.source,
          createdAt: s.createdAt.toISOString(),
        }))}
      />
    </>
  );
}
