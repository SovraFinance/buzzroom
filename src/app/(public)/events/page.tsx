import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { listEvents, type EventCard } from "@/lib/queries";
import { SectionHeading } from "@/components/public/section-heading";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { EVENT_KIND_META } from "@/lib/constants";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "What's On",
  description: "Concerts, festivals, premieres and cultural events coming up — curated by BUZZROOM.",
  alternates: { canonical: "/events" },
};

export default async function EventsPage() {
  const [upcoming, past] = await Promise.all([
    listEvents({ limit: 12, upcoming: true }),
    listEvents({ limit: 8 }).then((rows) => (rows as EventCard[]).filter((e) => e.startsAt < new Date())),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-12">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-tangerine px-3 py-1 text-xs font-bold uppercase tracking-[0.25em] text-white">
          <CalendarDays className="h-3.5 w-3.5" /> Upcoming
        </p>
        <h1 className="font-heavy text-5xl tracking-tight sm:text-6xl">
          What&apos;s <span className="text-tangerine">On</span>
        </h1>
        <p className="mt-4 max-w-2xl font-display text-lg text-muted">
          Concerts, festivals, premieres and the cultural moments worth leaving the house for.
        </p>
      </header>

      <SectionHeading kicker="Next up" title="Upcoming events" accent="#FF713D" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {upcoming.map((ev, i) => (
          <ScrollReveal key={ev.id} delay={i * 0.05}>
            <EventCardView event={ev as EventCard} />
          </ScrollReveal>
        ))}
      </div>

      {past.length > 0 && (
        <section className="mt-16" aria-label="Past events">
          <SectionHeading kicker="Archive" title="Recently past" accent="#4263FF" />
          <div className="grid gap-4 md:grid-cols-2">
            {past.map((ev) => (
              <Link
                key={ev.id}
                href={`/events/${ev.slug}`}
                className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-cobalt"
              >
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                  {ev.coverMediaId && (
                    <Image src={`/api/media/${ev.coverMediaId}`} alt="" fill sizes="96px" className="object-cover opacity-70 transition-transform group-hover:scale-105" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display font-bold group-hover:text-cobalt">{ev.title}</p>
                  <p className="text-xs text-muted">{new Date(ev.startsAt).toLocaleDateString()} · {ev.venue ?? "TBA"}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function EventCardView({ event }: { event: EventCard }) {
  const kind = EVENT_KIND_META[event.kind] ?? EVENT_KIND_META.OTHER;
  const date = new Date(event.startsAt);
  const upcoming = event.startsAt >= new Date();

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group block overflow-hidden rounded-3xl border border-line bg-surface transition-all hover:-translate-y-1 hover:border-tangerine"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
        {event.coverMediaId && (
          <Image
            src={`/api/media/${event.coverMediaId}`}
            alt={event.title}
            fill
            sizes="(max-width: 640px) 100vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
        <span
          className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: kind.color }}
        >
          {kind.label}
        </span>
        {!upcoming && (
          <span className="absolute right-3 top-3 rounded-full bg-night/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cream backdrop-blur">
            Past
          </span>
        )}
        <div className="absolute bottom-3 left-3 rounded-2xl bg-night/90 px-3 py-2 text-center text-cream backdrop-blur">
          <p className="font-heavy text-xl leading-none">{date.getDate()}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-lime">
            {date.toLocaleString("en-US", { month: "short" })}
          </p>
        </div>
      </div>
      <div className="p-5">
        <h3 className="font-display text-lg font-bold leading-snug group-hover:text-tangerine">{event.title}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0" /> {event.venue ?? "TBA"} · {event.location ?? "TBA"}
        </p>
        <p className="mt-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-purple">
          <span className="flex items-center gap-1.5">
            <Ticket className="h-4 w-4" /> {event.ticketUrl ? "Tickets" : "Details"}
          </span>
        </p>
      </div>
    </Link>
  );
}
