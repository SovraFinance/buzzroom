import Link from "next/link";
import {
  Newspaper,
  FileEdit,
  Eye,
  Clock,
  Users,
  Mail,
  Plus,
  Inbox,
  CalendarClock,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { Stat, Card, SectionTitle, Button, EmptyState, StatusBadge } from "@/components/admin/ui";
import { formatRelative } from "@/lib/utils";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await requirePermission("dashboard:view");
  const canSeeAll = hasPermission(user.role, "articles:view:all");
  const canCreate = hasPermission(user.role, "articles:create");
  const canManageNewsletter = hasPermission(user.role, "newsletter:manage");
  const canManageInbox = hasPermission(user.role, "inbox:manage");

  const scope = canSeeAll ? {} : { createdById: user.id };

  const [byStatus, totalAuthors, subscribers, inboxNew, recentActivity, topArticles, scheduled] = await Promise.all([
    prisma.article.groupBy({
      by: ["status"],
      where: { deletedAt: null, ...(canSeeAll ? {} : { createdById: user.id }) },
      _count: { status: true },
    }),
    prisma.author.count({ where: { deletedAt: null } }),
    prisma.newsletterSubscriber.count({ where: { status: "SUBSCRIBED" } }),
    prisma.contactSubmission.count({ where: { status: "NEW" } }),
    prisma.auditLog.findMany({
      where: { action: { contains: "article" } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: { select: { name: true } } },
    }),
    prisma.article.findMany({
      where: { status: "PUBLISHED", deletedAt: null, ...scope },
      orderBy: { viewCount: "desc" },
      take: 5,
      select: { id: true, title: true, slug: true, viewCount: true, status: true },
    }),
    prisma.article.findMany({
      where: { status: "SCHEDULED", deletedAt: null, ...scope },
      orderBy: { scheduledAt: "asc" },
      take: 5,
      select: { id: true, title: true, scheduledAt: true },
    }),
  ]);

  const count = (s: string) => byStatus.find((b) => b.status === s)?._count.status ?? 0;
  const totalArticles = byStatus.reduce((acc, b) => acc + b._count.status, 0);
  const published = count("PUBLISHED");
  const drafts = count("DRAFT");
  const pending = count("PENDING_REVIEW");
  const scheduledCount = count("SCHEDULED");

  return (
    <>
      <SectionTitle
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        subtitle="Here's what's moving in the newsroom."
        action={
          canCreate ? (
            <Link href="/admin/articles/new">
              <Button className="h-10">
                <Plus className="h-4 w-4" /> New article
              </Button>
            </Link>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Total articles" value={totalArticles} icon={<Newspaper className="h-4 w-4" />} accent="#3457FF" />
        <Stat label="Published" value={published} icon={<Eye className="h-4 w-4" />} accent="#22A06B" />
        <Stat label="Drafts" value={drafts} icon={<FileEdit className="h-4 w-4" />} accent="#FF5A36" />
        <Stat label="Pending review" value={pending} icon={<Clock className="h-4 w-4" />} accent="#E8A13C" />
        <Stat label="Scheduled" value={scheduledCount} icon={<CalendarClock className="h-4 w-4" />} accent="#7C5CFF" />
        <Stat label="Authors" value={totalAuthors} icon={<Users className="h-4 w-4" />} accent="#B324C4" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {canManageNewsletter && (
          <Card className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-acid text-night">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display font-bold">{subscribers} subscribers</p>
                <p className="text-xs text-muted">Newsletter audience</p>
              </div>
            </div>
            <Link href="/admin/newsletter">
              <Button variant="outline">Manage</Button>
            </Link>
          </Card>
        )}
        {canManageInbox && (
          <Card className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-cobalt text-white">
                <Inbox className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display font-bold">{inboxNew} new messages</p>
                <p className="text-xs text-muted">Contact inbox</p>
              </div>
            </div>
            <Link href="/admin/inbox">
              <Button variant="outline">Open inbox</Button>
            </Link>
          </Card>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Performance */}
        <Card className="col-span-1 xl:col-span-2">
          <h2 className="mb-4 font-heavy text-lg tracking-tight">Article performance</h2>
          {topArticles.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No published articles yet.</p>
          ) : (
            <div className="space-y-3">
              {topArticles.map((a) => {
                const max = topArticles[0]?.viewCount || 1;
                return (
                  <div key={a.id}>
                    <div className="mb-1 flex items-center justify-between gap-4 text-sm">
                      <Link href={`/admin/articles/${a.id}`} className="truncate font-semibold hover:text-accent">
                        {a.title}
                      </Link>
                      <span className="shrink-0 text-xs font-bold text-muted">{a.viewCount} views</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${Math.max(4, (a.viewCount / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Activity */}
        <Card>
          <h2 className="mb-4 font-heavy text-lg tracking-tight">Recent activity</h2>
          {recentActivity.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No activity yet.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {recentActivity.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate">
                      <span className="font-semibold">{entry.user?.name ?? "System"}</span>{" "}
                      <span className="text-muted">{entry.action.replace("article.", "")}</span>
                    </p>
                    {(entry.metadata as { title?: string } | null)?.title && (
                      <p className="truncate text-xs text-muted">{(entry.metadata as { title?: string }).title}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted">{formatRelative(entry.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Scheduled queue */}
      <div className="mt-8">
        <h2 className="mb-4 font-heavy text-lg tracking-tight">Scheduled publishing queue</h2>
        {scheduled.length === 0 ? (
          <EmptyState
            title="Nothing scheduled"
            message="Scheduled articles publish automatically via the server-side worker — no browser needed."
          />
        ) : (
          <Card className="divide-y divide-line">
            {scheduled.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <StatusBadge status="SCHEDULED" />
                  <Link href={`/admin/articles/${a.id}`} className="font-semibold hover:text-accent">
                    {a.title}
                  </Link>
                </div>
                <span className="text-xs text-muted">
                  goes live {a.scheduledAt ? formatRelative(a.scheduledAt) : "—"}
                </span>
              </div>
            ))}
          </Card>
        )}
      </div>
    </>
  );
}
