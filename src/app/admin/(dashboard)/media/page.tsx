import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { MediaLibrary } from "@/components/admin/media-library";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const user = await requirePermission("dashboard:view");
  const folders = await prisma.mediaFolder.findMany({ orderBy: { name: "asc" } });

  return (
    <>
      <SectionTitle title="Media library" subtitle="Upload, organize and reuse images and videos across stories." />
      <MediaLibrary
        canManage={hasPermission(user.role, "media:manage")}
        canDelete={hasPermission(user.role, "media:delete")}
        folders={folders.map((f) => ({ id: f.id, name: f.name }))}
      />
    </>
  );
}
