import Image from "next/image";
import Link from "next/link";
import { MapPin, Ticket } from "lucide-react";
import type { EventCard } from "@/lib/queries";
import { EVENT_KIND_META } from "@/lib/constants";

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