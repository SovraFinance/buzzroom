import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  kicker,
  title,
  href,
  linkLabel = "See all",
  accent = "accent",
  className,
}: {
  kicker?: string;
  title: string;
  href?: string;
  linkLabel?: string;
  accent?: string; // color
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex items-end justify-between gap-6", className)}>
      <div>
        {kicker && (
          <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-muted">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: accent }} />
            {kicker}
          </p>
        )}
        <h2 className="font-heavy text-2xl tracking-tight sm:text-3xl">{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-4 py-2 font-display text-sm font-bold transition-colors hover:border-accent hover:text-accent"
        >
          {linkLabel}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
