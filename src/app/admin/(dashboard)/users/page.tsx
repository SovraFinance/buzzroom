import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { UserManager } from "@/components/admin/user-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const user = await requirePermission("users:manage");
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    include: { authorProfile: { select: { id: true } } },
  });

  return (
    <>
      <SectionTitle title="Users" subtitle="CMS accounts and roles. Every sensitive operation checks permissions server-side." />
      <UserManager
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
          hasAuthorProfile: Boolean(u.authorProfile),
          lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
          isSelf: u.id === user.id,
        }))}
      />
    </>
  );
}
