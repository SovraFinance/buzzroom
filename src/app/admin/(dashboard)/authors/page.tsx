import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { AuthorManager } from "@/components/admin/author-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AuthorsPage() {
  await requirePermission("authors:manage");
  const authors = await prisma.author.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
    include: { _count: { select: { articles: { where: { deletedAt: null } } } } },
  });

  return (
    <>
      <SectionTitle title="Authors" subtitle="Public profiles: name, bio, avatar, position and socials." />
      <AuthorManager
        authors={authors.map((a) => ({
          id: a.id,
          name: a.name,
          slug: a.slug,
          bio: a.bio,
          email: a.email,
          position: a.position,
          avatarMediaId: a.avatarMediaId,
          socials: (a.socials as Record<string, string> | null) ?? null,
          isActive: a.isActive,
          articleCount: a._count.articles,
        }))}
      />
    </>
  );
}
