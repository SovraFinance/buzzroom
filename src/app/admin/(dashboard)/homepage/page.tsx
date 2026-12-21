import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { getHomepageConfig } from "@/lib/settings";
import { HomepageManager } from "@/components/admin/homepage-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function HomepageAdminPage() {
  const user = await requirePermission("dashboard:view");
  const [config, published, categories] = await Promise.all([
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
  ]);

  return (
    <>
      <SectionTitle
        title="Homepage configuration"
        subtitle="Editorial control of the public homepage — changes go live after saving."
      />
      <HomepageManager
        config={config}
        published={published}
        categories={categories}
        canManage={hasPermission(user.role, "homepage:manage")}
      />
    </>
  );
}
