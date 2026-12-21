import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { CategoryManager } from "@/components/admin/category-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  await requirePermission("categories:manage");
  const categories = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { articles: { where: { deletedAt: null } } } } },
  });

  return (
    <>
      <SectionTitle title="Categories" subtitle="Sections of the publication — colors, order and SEO." />
      <CategoryManager
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          color: c.color,
          displayOrder: c.displayOrder,
          isActive: c.isActive,
          showOnHomepage: c.showOnHomepage,
          imageMediaId: c.imageMediaId,
          seoTitle: c.seoTitle,
          seoDescription: c.seoDescription,
          articleCount: c._count.articles,
        }))}
      />
    </>
  );
}
