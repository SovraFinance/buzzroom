import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { InboxManager } from "@/components/admin/inbox-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  await requirePermission("inbox:manage");
  const submissions = await prisma.contactSubmission.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <>
      <SectionTitle title="Contact inbox" subtitle="Messages from the public contact form." />
      <InboxManager
        submissions={submissions.map((s) => ({
          id: s.id,
          name: s.name,
          email: s.email,
          subject: s.subject,
          message: s.message,
          status: s.status,
          createdAt: s.createdAt.toISOString(),
        }))}
      />
    </>
  );
}
