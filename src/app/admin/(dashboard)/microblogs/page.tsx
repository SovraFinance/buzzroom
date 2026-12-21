import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { MicroblogManager } from "@/components/admin/microblog-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function MicroblogsPage() {
  await requirePermission("articles:create");
  const [rows, categories, authors] = await Promise.all([
    prisma.microblog.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      include: { category: true, slides: { orderBy: { order: "asc" } } },
    }),
    prisma.category.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
    prisma.author.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <SectionTitle title="Quick Reads" subtitle="Microblogs — swipeable, multi-slide stories for fast consumption." />
      <MicroblogManager
        microblogs={rows.map((m) => ({
          id: m.id,
          title: m.title,
          slug: m.slug,
          status: m.status,
          coverMediaId: m.coverMediaId,
          slideCount: m.slides.length,
          isFeatured: m.isFeatured,
          categoryName: m.category?.name ?? null,
          description: m.description,
          categoryId: m.categoryId,
          authorId: m.authorId,
          slides: m.slides.map((s) => ({ title: s.title, body: s.body, mediaId: s.mediaId })),
        }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        authors={authors.map((a) => ({ id: a.id, name: a.name }))}
      />
    </>
  );
}
