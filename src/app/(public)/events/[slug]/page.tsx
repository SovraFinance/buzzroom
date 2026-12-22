import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { CalendarDays, Clock, MapPin, Ticket } from "lucide-react";
import { getEventBySlug, listEvents, type EventCard } from "@/lib/queries";
import { EventCardView } from "@/components/public/event-card";
import { EVENT_KIND_META } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export const revalidate = 60;

// ISR: published events prerender at build; new ones render on demand and cache
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const rows = await prisma.event.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null },
    select: { slug: true },
  });
  return rows.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEventBySlug(slug);
  if (!ev) return { title: "Event not found" };
  return {
    title: ev.title,
    description: ev.description?.slice(0, 200) ?? undefined,
    alternates: { canonical: `/events/${ev.slug}` },
    openGraph: { title: ev.title, description: ev.description?.slice(0, 200) ?? undefined },
  };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const related = (await listEvents({ limit: 8, upcoming: true })).filter((e) => e.id !== event.id).slice(0, 3);
  const kind = EVENT_KIND_META[event.kind] ?? EVENT_KIND_META.OTHER;
  const start = new Date(event.startsAt);
  const end = event.endsAt ? new Date(event.endsAt) : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description ?? undefined,
    startDate: event.startsAt.toISOString(),
    endDate: event.endsAt?.toISOString(),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: event.venue
      ? { "@type": "Place", name: event.venue, address: event.location ?? undefined }
      : undefined,
    image: event.coverMediaId ? [`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/api/media/${event.coverMediaId}`] : undefined,
    eventStatus: "https://schema.org/EventScheduled",
  };

  return (
    <article className="pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="relative mx-auto mt-8 max-w-6xl px-4 sm:px-6">
        <nav className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-tangerine">Home</Link>
          <span className="mx-1.5 text-line">/</span>
          <Link href="/events" className="hover:text-tangerine">What&apos;s On</Link>
          <span className="mx-1.5 text-line">/</span>
          <span className="inline-block max-w-[55%] truncate align-middle text-fg">{event.title}</span>
        </nav>

        <div className="relative aspect-[16/8] overflow-hidden rounded-3xl bg-night">
          {event.coverMediaId && (
            <Image
              src={`/api/media/${event.coverMediaId}`}
              alt={event.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 1152px"
              className="object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[rgba(21,21,42,0.9)] to-transparent" />
          <span
            className="absolute left-5 top-5 rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white"
            style={{ backgroundColor: kind.color }}
          >
            {kind.label}
          </span>
          {event.isFeatured && (
            <span className="absolute right-5 top-5 rounded-full bg-lime px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-night">
              Hot ticket
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
            <h1 className="max-w-3xl font-heavy text-3xl leading-[1.05] tracking-tight text-white sm:text-5xl">
              {event.title}
            </h1>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="col-span-1 lg:col-span-8">
            <div className="grid grid-cols-1 gap-4 rounded-3xl border border-line bg-surface p-6 sm:grid-cols-3">
              <p className="flex items-start gap-2.5 text-sm">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-tangerine" />
                <span>
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted">When</span>
                  {formatDate(start)}
                  {end && ` → ${formatDate(end)}`}
                  <span className="block text-xs text-muted">
                    {start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    {end && ` – ${end.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`}
                  </span>
                </span>
              </p>
              <p className="flex items-start gap-2.5 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-tangerine" />
                <span>
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted">Venue</span>
                  {event.venue ?? "TBA"}
                  <span className="block text-xs text-muted">{event.location ?? ""}</span>
                </span>
              </p>
              <p className="flex items-start gap-2.5 text-sm">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-tangerine" />
                <span>
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted">Doors</span>
                  {start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  <span className="block text-xs text-muted">{event.ticketUrl ? "Tickets in link" : "Free entry"}</span>
                </span>
              </p>
            </div>

            {event.description && (
              <div className="editorial-body mt-8" dangerouslySetInnerHTML={{ __html: `<p>${event.description}</p>` }} />
            )}
          </div>

          <aside className="col-span-1 lg:col-span-4">
            <div className="sticky top-24 rounded-3xl bg-night p-6 text-cream">
              <p className="font-heavy text-xl">Going?</p>
              <p className="mt-2 text-sm text-cream/70">
                {event.ticketUrl ? "Tickets are live — the good ones go first." : "Entry details announced soon."}
              </p>
              {event.ticketUrl ? (
                <a
                  href={event.ticketUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full bg-lime font-display text-sm font-bold text-night transition-transform hover:scale-105"
                >
                  <Ticket className="h-4 w-4" /> Get tickets
                </a>
              ) : (
                <Link
                  href="/contact"
                  className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 font-display text-sm font-bold transition-colors hover:border-lime hover:text-lime"
                >
                  Ask about entry
                </Link>
              )}
              <p className="mt-4 text-[11px] text-cream/40">
                Demo event — fictional venue, dates and links. Published via BUZZROOM STUDIO.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6" aria-label="More events">
          <h2 className="mb-6 font-heavy text-2xl tracking-tight">More upcoming</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((ev) => (
              <EventCardView key={ev.id} event={ev as EventCard} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
