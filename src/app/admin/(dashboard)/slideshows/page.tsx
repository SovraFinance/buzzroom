import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { getSlideshowForAdmin } from "@/lib/slideshows";
import { SlideshowManager, type AdminSlideshow, type PickerArticle } from "@/components/admin/slideshow-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

interface AdminSlideRowData {
  id: string;
  articleId: string;
  article: { title: string; status: string; coverMediaId: string | null; category: { name: string; color: string } };
  customTitle: string | null;
  customSubtitle: string | null;
  eyebrow: string | null;
  displayImageMediaId: string | null;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  displayOrder: number;
}

interface AdminSlideshowRowData {
  id: string;
  placement: string;
  categoryId: string | null;
  autoplayEnabled: boolean;
  autoplayInterval: number;
  transitionType: string;
  isActive: boolean;
  slides: AdminSlideRowData[];
}

export default async function SlideshowsAdminPage() {
  await requirePermission("homepage:manage");

  const [homepageSlideshow, categorySlideshows, articles, categories] = await Promise.all([
    getSlideshowForAdmin({ placement: "HOMEPAGE" }),
    prisma.slideshow.findMany({
      where: { placement: "CATEGORY" },
      include: {
        category: true,
        slides: {
          where: { deletedAt: null },
          orderBy: { displayOrder: "asc" },
          include: { article: { include: { category: true } }, displayImage: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.article.findMany({
      where: { deletedAt: null },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 500,
      select: { id: true, title: true, status: true, categoryId: true, coverMediaId: true },
    }),
    prisma.category.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { displayOrder: "asc" },
      select: { id: true, name: true, slug: true, color: true },
    }),
  ]);

  function toAdmin(row: AdminSlideshowRowData, categoryName: string | null): AdminSlideshow {
    return {
      id: row.id,
      placement: row.placement === "CATEGORY" ? "CATEGORY" : "HOMEPAGE",
      categoryId: row.categoryId,
      categoryName,
      autoplayEnabled: row.autoplayEnabled,
      autoplayInterval: row.autoplayInterval,
      transitionType: row.transitionType === "fade" ? "fade" : "slide",
      isActive: row.isActive,
      slides: row.slides.map((s) => ({
        id: s.id,
        articleId: s.articleId,
        articleTitle: s.article.title,
        articleStatus: s.article.status,
        categoryName: s.article.category.name,
        categoryColor: s.article.category.color,
        articleCoverMediaId: s.article.coverMediaId,
        customTitle: s.customTitle,
        customSubtitle: s.customSubtitle,
        eyebrow: s.eyebrow,
        displayImageMediaId: s.displayImageMediaId,
        isActive: s.isActive,
        startsAt: s.startsAt ? s.startsAt.toISOString() : null,
        endsAt: s.endsAt ? s.endsAt.toISOString() : null,
        displayOrder: s.displayOrder,
      })),
    };
  }

  const picker: PickerArticle[] = articles.map((a) => ({
    id: a.id,
    title: a.title,
    status: a.status,
    categoryId: a.categoryId,
    coverMediaId: a.coverMediaId,
  }));

  const homepage = homepageSlideshow ? toAdmin(homepageSlideshow as unknown as AdminSlideshowRowData, null) : null;
  const categoryMap: Record<string, AdminSlideshow> = {};
  for (const row of categorySlideshows as unknown as Array<AdminSlideshowRowData & { category: { name: string } | null }>) {
    if (row.categoryId) categoryMap[row.categoryId] = toAdmin(row, row.category?.name ?? null);
  }

  return (
    <>
      <SectionTitle
        title="Slideshow Manager"
        subtitle="The automatic editorial hero on the homepage and each category page — every slide links to its article."
      />
      <SlideshowManager
        homepage={homepage}
        categoryMap={categoryMap}
        categories={categories}
        articles={picker}
      />
    </>
  );
}
