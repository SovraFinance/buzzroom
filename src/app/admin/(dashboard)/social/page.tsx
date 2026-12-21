import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { SocialManager, type SocialRow } from "@/components/admin/social-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function SocialPage() {
  await requirePermission("articles:create");
  const [entries, categories] = await Promise.all([
    prisma.socialPost.findMany({ where: { deletedAt: null }, orderBy: [{ platform: "asc" }, { displayOrder: "asc" }], include: { category: true } }),
    prisma.category.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <SectionTitle title="Social media" subtitle="Curated YouTube, TikTok and Instagram content for the homepage Social Buzz section." />
      <SocialManager
        entries={entries.map((e) => ({
          id: e.id,
          platform: e.platform,
          title: e.title,
          creatorName: e.creatorName,
          creatorHandle: e.creatorHandle,
          profileUrl: e.profileUrl,
          contentUrl: e.contentUrl,
          caption: e.caption,
          contentType: e.contentType,
          durationLabel: e.durationLabel,
          categoryId: e.categoryId,
          categoryName: e.category?.name ?? null,
          isFeatured: e.isFeatured,
          displayOrder: e.displayOrder,
          status: e.status,
        })) as SocialRow[]}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
    </>
  );
}