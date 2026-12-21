import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { EventManager } from "@/components/admin/event-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  await requirePermission("articles:create");
  const events = await prisma.event.findMany({
    where: { deletedAt: null },
    orderBy: { startsAt: "asc" },
  });

  return (
    <>
      <SectionTitle title="What's On" subtitle="Concerts, festivals, premieres and cultural events with ticket links." />
      <EventManager
        events={events.map((e) => ({
          id: e.id,
          title: e.title,
          slug: e.slug,
          status: e.status,
          kind: e.kind,
          coverMediaId: e.coverMediaId,
          isFeatured: e.isFeatured,
          startsAt: e.startsAt.toISOString(),
          venue: e.venue,
          location: e.location,
          ticketUrl: e.ticketUrl,
          description: e.description,
        }))}
      />
    </>
  );
}
