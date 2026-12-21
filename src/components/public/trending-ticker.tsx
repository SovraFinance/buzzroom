"use client";

import Link from "next/link";
import { Flame, Hash, TrendingUp } from "lucide-react";

export interface TickerItem {
  label: string;
  href: string;
  kind: "tag" | "topic" | "article";
}

export function TrendingTicker({ items }: { items: TickerItem[] }) {
  if (!items.length) return null;
  const doubled = [...items, ...items];

  return (
    <section aria-label="Trending now" className="border-y border-line bg-surface">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <span className="hidden shrink-0 items-center gap-2 rounded-full bg-accent px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-widest text-white sm:inline-flex">
          <Flame className="h-3.5 w-3.5" /> Trending now
        </span>
        <div className="ticker-fade min-w-0 flex-1 overflow-hidden">
          <div className="marquee-track flex w-max items-center gap-8">
            {doubled.map((item, i) => (
              <Link
                key={`${item.href}-${i}`}
                href={item.href}
                className="group flex shrink-0 items-center gap-2 font-display text-sm font-semibold text-muted transition-colors hover:text-fg"
              >
                {item.kind === "tag" ? (
                  <Hash className="h-3.5 w-3.5 text-accent" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5 text-cobalt" />
                )}
                <span className="max-w-[320px] truncate">{item.label}</span>
                <span className="text-line">/</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
