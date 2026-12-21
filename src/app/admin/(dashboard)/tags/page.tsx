import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { TagManager } from "@/components/admin/tag-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function TagsPage() {
  await requirePermission("tags:manage");
  const tags = await prisma.tag.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { articles: true } } },
  });

  return (
    <>
      <SectionTitle title="Tags" subtitle="Topic labels attached to articles." />
      <TagManager
        tags={tags.map((t) => ({
          id: t.id,
          name: t.name,
          slug: t.slug,
          description: t.description,
          articleCount: t._count.articles,
        }))}
      />
    </>
  );
}
