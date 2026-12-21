import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { VideoManager } from "@/components/admin/video-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function VideosPage() {
  await requirePermission("articles:create");
  const [videos, categories] = await Promise.all([
    prisma.video.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      include: { category: true },
    }),
    prisma.category.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <SectionTitle title="Watch This" subtitle="YouTube embeds and social video links with thumbnails." />
      <VideoManager
        videos={videos.map((v) => ({
          id: v.id,
          title: v.title,
          slug: v.slug,
          status: v.status,
          thumbnailMediaId: v.thumbnailMediaId,
          isFeatured: v.isFeatured,
          youtubeId: v.youtubeId,
          externalUrl: v.externalUrl,
          categoryId: v.categoryId,
          categoryName: v.category?.name ?? null,
          description: v.description,
        }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
    </>
  );
}
