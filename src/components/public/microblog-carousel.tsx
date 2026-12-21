"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Zap } from "lucide-react";
import { formatRelative, cn } from "@/lib/utils";

export interface MicroblogItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  coverMediaId: string | null;
  authorName: string | null;
  publishedAt: string | null;
  slideCount: number;
  categoryColor: string;
  categoryName: string | null;
}

export function MicroblogCarousel({ items }: { items: MicroblogItem[] }) {
  const scroller = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: 1 | -1) => {
    scroller.current?.scrollBy({ left: dir * (scroller.current.clientWidth * 0.7), behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div className="absolute -top-14 right-0 hidden gap-2 sm:flex">
        <button
          onClick={() => scrollBy(-1)}
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface transition-colors hover:border-purple hover:text-purple"
          aria-label="Scroll carousel left"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => scrollBy(1)}
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface transition-colors hover:border-purple hover:text-purple"
          aria-label="Scroll carousel right"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={scroller}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 scroll-slim"
        style={{ scrollbarWidth: "none" }}
      >
        {items.map((m, i) => (
          <Link
            key={m.id}
            href={`/microblog/${m.slug}`}
            className={cn(
              "group relative w-[78vw] shrink-0 snap-start overflow-hidden rounded-3xl sm:w-[46vw] lg:w-[31%]",
              i % 3 === 0 ? "bg-purple" : i % 3 === 1 ? "bg-cobalt" : "bg-pink",
              "text-white transition-transform hover:-translate-y-1",
            )}
          >
            <div className="relative aspect-[4/5] sm:aspect-[3/4]">
              {m.coverMediaId ? (
                <Image
                  src={`/api/media/${m.coverMediaId}`}
                  alt={m.title}
                  fill
                  sizes="(max-width: 640px) 78vw, 33vw"
                  className="object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="grid h-full place-items-center font-heavy text-4xl opacity-30">{m.title.slice(0, 1)}</div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[rgba(21,21,42,0.92)] via-transparent to-transparent" />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-night">
                <Zap className="h-3 w-3" /> Quick read
              </span>
              <span className="absolute right-4 top-4 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur">
                {m.slideCount} slides
              </span>
              <div className="absolute inset-x-0 bottom-0 p-5">
                {m.categoryName && (
                  <span className="text-[10px] font-bold uppercase tracking-widest text-lime">{m.categoryName}</span>
                )}
                <h3 className="mt-1 font-heavy text-xl leading-tight">{m.title}</h3>
                {m.authorName && (
                  <p className="mt-2 text-xs text-white/70">
                    {m.authorName} · {m.publishedAt ? formatRelative(m.publishedAt) : ""}
                  </p>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
