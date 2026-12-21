import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { SectionTitle, Card } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PER_PAGE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requirePermission("audit:view");
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam ?? 1) || 1);

  const [entries, total] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { user: { select: { name: true } } },
    }),
    prisma.auditLog.count(),
  ]);

  return (
    <>
      <SectionTitle title="Audit log" subtitle={`${total} recorded events — every sensitive operation is traceable.`} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-bold">When</th>
              <th className="px-4 py-3 font-bold">User</th>
              <th className="px-4 py-3 font-bold">Action</th>
              <th className="px-4 py-3 font-bold">Entity</th>
              <th className="hidden px-4 py-3 font-bold md:table-cell">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {entries.map((e) => (
              <tr key={e.id} className="hover:bg-surface-2/50">
                <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">{formatDateTime(e.createdAt)}</td>
                <td className="px-4 py-2.5 font-semibold">{e.user?.name ?? "system"}</td>
                <td className="px-4 py-2.5"><code className="rounded bg-surface-2 px-1.5 py-0.5 text-xs">{e.action}</code></td>
                <td className="px-4 py-2.5 text-muted">{e.entityType}{e.entityId ? ` · ${e.entityId.slice(0, 10)}…` : ""}</td>
                <td className="hidden max-w-[280px] truncate px-4 py-2.5 text-xs text-muted md:table-cell">
                  {e.metadata ? JSON.stringify(e.metadata) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
