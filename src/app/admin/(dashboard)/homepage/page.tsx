import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { getHomepageConfig } from "@/lib/settings";
import { HomepageManager } from "@/components/admin/homepage-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function HomepageAdminPage() {
  const user = await requirePermission("dashboard:view");
  const [config, published, categories, microblogs, quizzes, events, videos] = await Promise.all([
    getHomepageConfig(),
    prisma.article.findMany({
      where: { status: "PUBLISHED", deletedAt: null },
      orderBy: { publishedAt: "desc" },
      select: { id: true, title: true, status: true },
    }),
    prisma.category.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { displayOrder: "asc" },
      select: { name: true, slug: true, color: true },
    }),
    prisma.microblog.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true } }),
    prisma.quiz.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true } }),
    prisma.event.findMany({ where: { deletedAt: null }, orderBy: { startsAt: "asc" }, select: { id: true, title: true } }),
    prisma.video.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true } }),
  ]);

  const toPicker = (rows: Array<{ id: string; title: string }>) => rows.map((r) => ({ id: r.id, title: r.title, status: "" }));

  return (
    <>
      <SectionTitle
        title="Homepage configuration"
        subtitle="Editorial control of the public homepage — changes go live after saving."
      />
      <HomepageManager
        config={config}
        published={toPicker(published)}
        categories={categories}
        microblogs={toPicker(microblogs)}
        quizzes={toPicker(quizzes)}
        events={toPicker(events)}
        videos={toPicker(videos)}
        canManage={hasPermission(user.role, "homepage:manage")}
      />
    </>
  );
}
